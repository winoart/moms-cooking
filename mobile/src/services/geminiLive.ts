import { VoiceSessionState } from '../types/recipe';

/**
 * Gemini 3.8 Live API (WebSocket) 클라이언트
 * - 모델: gemini-3.8-live (초저지연 음성 대화 + 비동기 NON_BLOCKING Tool Calling)
 * - 절전 로직: 사용자가 말한 구간만 전송 후 audioStreamEnd로 턴 종료 (토큰 절약)
 */

export interface LiveToolHandlers {
  onNextStep: () => void;
  onPrevStep: () => void;
  onSetTimer: (seconds: number, label: string) => void;
  onShowSosTip: (issueKey: string, title: string, recoveryGuide: string) => void;
}

export interface GeminiLiveCallbacks {
  onReady: () => void;
  onStateChange: (state: VoiceSessionState) => void;
  onAudioChunk: (base64Pcm24k: string) => void;
  onTurnComplete: () => void;
  onInterrupted: () => void;
  onInputTranscript: (text: string) => void;
  onOutputTranscript: (text: string) => void;
  onError: (message: string) => void;
  tools: LiveToolHandlers;
}

export interface GeminiLiveConnectOptions {
  apiKeyOrToken: string;
  isEphemeralToken?: boolean;
  systemInstruction: string;
}

const GEMINI_LIVE_MODEL = 'models/gemini-3.8-live';

export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private callbacks: GeminiLiveCallbacks;
  private state: VoiceSessionState = 'disconnected';
  private sessionHandle: string | null = null;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  public getState(): VoiceSessionState {
    return this.state;
  }

  private setState(next: VoiceSessionState) {
    this.state = next;
    this.callbacks.onStateChange(next);
  }

  public connect(options: GeminiLiveConnectOptions) {
    this.disconnect();
    this.setState('connecting');

    const baseUrl =
      'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
    const queryParam = options.isEphemeralToken
      ? `access_token=${encodeURIComponent(options.apiKeyOrToken)}`
      : `key=${encodeURIComponent(options.apiKeyOrToken)}`;

    const ws = new WebSocket(`${baseUrl}?${queryParam}`);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.onopen = () => {
      const setupPayload = {
        setup: {
          model: GEMINI_LIVE_MODEL,
          generationConfig: {
            responseModalities: ['AUDIO'],
          },
          systemInstruction: {
            parts: [{ text: options.systemInstruction }],
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          contextWindowCompression: {
            slidingWindow: {},
          },
          sessionResumption: this.sessionHandle
            ? { handle: this.sessionHandle }
            : {},
          tools: [
            {
              functionDeclarations: [
                {
                  name: 'next_step',
                  description: '사용자가 현재 요리 단계를 끝냈다고 말할 때 다음 단계로 이동합니다.',
                  behavior: 'NON_BLOCKING',
                  parameters: { type: 'OBJECT', properties: {} },
                },
                {
                  name: 'prev_step',
                  description: '이전 요리 단계로 돌아갑니다.',
                  behavior: 'NON_BLOCKING',
                  parameters: { type: 'OBJECT', properties: {} },
                },
                {
                  name: 'set_timer',
                  description: '요리 타이머를 설정하고 시작합니다.',
                  behavior: 'NON_BLOCKING',
                  parameters: {
                    type: 'OBJECT',
                    properties: {
                      seconds: { type: 'INTEGER', description: '타이머 시간(초)' },
                      label: { type: 'STRING', description: '타이머 이름 (예: 김치 볶기)' },
                    },
                    required: ['seconds', 'label'],
                  },
                },
                {
                  name: 'show_sos_tip',
                  description: '사용자가 요리 중 실수했을 때 화면에 만회 가이드를 띄웁니다.',
                  behavior: 'NON_BLOCKING',
                  parameters: {
                    type: 'OBJECT',
                    properties: {
                      issueKey: { type: 'STRING', description: '실수 유형 키 (예: too_salty, burned)' },
                      title: { type: 'STRING', description: '상황 제목' },
                      recoveryGuide: { type: 'STRING', description: '간단한 만회 가이드' },
                    },
                    required: ['issueKey', 'title', 'recoveryGuide'],
                  },
                },
              ],
            },
          ],
        },
      };

      ws.send(JSON.stringify(setupPayload));
    };

    ws.onmessage = async (event) => {
      try {
        const rawText = await this.decodeWsData(event.data);
        if (!rawText) return;
        const msg = JSON.parse(rawText);
        this.handleServerMessage(msg);
      } catch (e: any) {
        this.callbacks.onError(
          `서버 응답 파싱 오류: ${e?.message || '알 수 없는 형식'}`
        );
      }
    };

    ws.onerror = () => {
      this.callbacks.onError('Gemini Live 연결에 실패했습니다. API 키와 네트워크를 확인해 주세요.');
      this.setState('disconnected');
    };

    ws.onclose = (ev: any) => {
      if (ev?.code && ev.code !== 1000 && ev.reason) {
        this.callbacks.onError(`연결 종료 (${ev.code}): ${ev.reason}`);
      }
      this.setState('disconnected');
    };
  }

  /** 실시간 PCM 청크 스트리밍 전송 (AudioStream에서 직접 호출) */
  public sendAudioChunk(base64Pcm: string, sampleRate = 16000) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          audio: {
            mimeType: `audio/pcm;rate=${sampleRate}`,
            data: base64Pcm,
          },
        },
      })
    );
  }

  /** 발화 종료 신호 (Hybrid VAD · 즉시 응답 트리거 & 절전 전환) */
  public sendAudioStreamEnd() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          audioStreamEnd: true,
        },
      })
    );
  }

  /**
   * VAD로 캡처된 사용자 발화 PCM(16kHz, 16-bit, mono)을 청크로 전송하고
   * audioStreamEnd: true로 즉시 응답 트리거 (Hybrid VAD · 토큰 절약)
   */
  public sendAudioTurn(base64Pcm16k: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const CHUNK_SIZE = 32768;
    for (let i = 0; i < base64Pcm16k.length; i += CHUNK_SIZE) {
      const slice = base64Pcm16k.slice(i, i + CHUNK_SIZE);
      this.sendAudioChunk(slice, 16000);
    }

    this.sendAudioStreamEnd();
  }

  /** 텍스트로 엄마에게 말 걸기 (요리 시작 인사 트리거 등) */
  public sendTextTurn(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          text,
        },
      })
    );
  }

  /** 현재 요리 단계나 타이머 변경 사항을 세션 컨텍스트에 동기화 */
  public syncCookingContext(contextText: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        clientContent: {
          turns: [
            {
              role: 'user',
              parts: [{ text: `[시스템 상태 업데이트] ${contextText}` }],
            },
          ],
          turnComplete: false,
        },
      })
    );
  }

  public disconnect() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
    this.setState('disconnected');
  }

  private async decodeWsData(data: unknown): Promise<string> {
    if (typeof data === 'string') {
      return data;
    }
    if (data instanceof ArrayBuffer) {
      return this.utf8BytesToString(new Uint8Array(data));
    }
    if (ArrayBuffer.isView(data)) {
      return this.utf8BytesToString(
        new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      );
    }
    if (data && typeof (data as Blob).text === 'function') {
      return await (data as Blob).text();
    }
    if (typeof Blob !== 'undefined' && data instanceof Blob) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Blob 디코딩 실패'));
        reader.readAsText(data);
      });
    }
    return '';
  }

  private utf8BytesToString(bytes: Uint8Array): string {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    let out = '';
    let i = 0;
    while (i < bytes.length) {
      const c = bytes[i++];
      if (c < 0x80) {
        out += String.fromCharCode(c);
      } else if (c < 0xe0) {
        const c2 = bytes[i++];
        out += String.fromCharCode(((c & 0x1f) << 6) | (c2 & 0x3f));
      } else if (c < 0xf0) {
        const c2 = bytes[i++];
        const c3 = bytes[i++];
        out += String.fromCharCode(
          ((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f)
        );
      } else {
        const c2 = bytes[i++];
        const c3 = bytes[i++];
        const c4 = bytes[i++];
        const cp =
          (((c & 0x07) << 18) |
            ((c2 & 0x3f) << 12) |
            ((c3 & 0x3f) << 6) |
            (c4 & 0x3f)) -
          0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  private handleServerMessage(msg: any) {
    if (msg.setupComplete) {
      this.setState('idle');
      this.callbacks.onReady();
      return;
    }

    if (msg.sessionResumptionUpdate?.newHandle) {
      this.sessionHandle = msg.sessionResumptionUpdate.newHandle;
    }

    // 1. 비동기 Tool Call 처리
    if (msg.toolCall?.functionCalls) {
      const functionResponses = msg.toolCall.functionCalls.map((fc: any) => {
        const args = fc.args ?? {};
        switch (fc.name) {
          case 'next_step':
            this.callbacks.tools.onNextStep();
            return { id: fc.id, name: fc.name, response: { result: 'ok' } };
          case 'prev_step':
            this.callbacks.tools.onPrevStep();
            return { id: fc.id, name: fc.name, response: { result: 'ok' } };
          case 'set_timer':
            this.callbacks.tools.onSetTimer(
              Number(args.seconds || 60),
              String(args.label || '요리 타이머')
            );
            return { id: fc.id, name: fc.name, response: { result: 'timer_started' } };
          case 'show_sos_tip':
            this.callbacks.tools.onShowSosTip(
              String(args.issueKey || 'general'),
              String(args.title || '실수 만회 팁'),
              String(args.recoveryGuide || '')
            );
            return { id: fc.id, name: fc.name, response: { result: 'sos_shown' } };
          default:
            return { id: fc.id, name: fc.name, response: { result: 'unknown_tool' } };
        }
      });

      this.ws?.send(JSON.stringify({ toolResponse: { functionResponses } }));
    }

    // 2. 서버 콘텐츠 (오디오 + 자막 + 말 끊기)
    const content = msg.serverContent;
    if (!content) return;

    if (content.interrupted) {
      this.callbacks.onInterrupted();
    }

    if (content.inputTranscription?.text) {
      this.callbacks.onInputTranscript(content.inputTranscription.text);
    }

    if (content.outputTranscription?.text) {
      this.callbacks.onOutputTranscript(content.outputTranscription.text);
    }

    if (content.modelTurn?.parts) {
      for (const part of content.modelTurn.parts) {
        if (part.inlineData?.data) {
          if (this.state !== 'speaking') {
            this.setState('speaking');
          }
          this.callbacks.onAudioChunk(part.inlineData.data);
        }
      }
    }

    if (content.turnComplete) {
      this.callbacks.onTurnComplete();
    }
  }
}
