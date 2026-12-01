import {
  AudioModule,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStream,
  type AudioStreamBuffer,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { pcmChunksToWavBytes, uint8ArrayToBase64 } from '../utils/pcmWav';

/**
 * iPhone 실시간 PCM 마이크 스트리밍(AudioStream) + 16kHz 다운샘플링 + 한국어 맞춤 VAD 엔진
 * - 48kHz 등 고샘플레이트 입력을 실시간 16kHz로 변환해 데이터량을 1/3로 줄이고 인식률 극대화
 * - 120ms 단위로 묶어 전송해 WebSocket 프레임 드롭 방지
 * - 엄마 응답은 한 턴을 끊김 없는 단일 WAV로 매끄럽게 재생
 */

const TARGET_SAMPLE_RATE = 16000;
const VAD_RMS_THRESHOLD = 0.008;     // 편하게 말해도 안정적으로 잡히는 감도
const SILENCE_END_MS = 950;          // 한국어 말 중간 숨 고르기에 잘리지 않도록 0.95초 대기
const PRE_ROLL_BUFFERS = 6;          // 첫 글자 잘림 방지
const SEND_BATCH_SAMPLES = 1920;     // 16kHz 기준 120ms (3840 bytes) 단위로 전송

export interface HandsFreeCallbacks {
  onLiveAudioChunk: (base64Pcm: string, sampleRate: number) => void;
  onSpeechEnd: () => void;
  onMeterChange: (level0to1: number, isSpeechDetected: boolean) => void;
  onPlaybackStart: () => void;
  onPlaybackEnd: () => void;
  onError: (msg: string) => void;
}

/** 다채널/고샘플레이트 Int16 PCM을 모노 16kHz Int16 PCM으로 실시간 다운샘플링 */
function downsampleToMono16k(
  data: ArrayBuffer,
  inputRate: number,
  channels: number
): Int16Array {
  const input = new Int16Array(data);
  const ch = Math.max(1, channels);
  const frameCount = Math.floor(input.length / ch);

  if (inputRate === TARGET_SAMPLE_RATE && ch === 1) {
    return input;
  }

  const ratio = inputRate / TARGET_SAMPLE_RATE;
  const outLength = Math.max(1, Math.floor(frameCount / ratio));
  const output = new Int16Array(outLength);

  for (let i = 0; i < outLength; i++) {
    const startFrame = Math.floor(i * ratio);
    const endFrame = Math.min(frameCount, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let f = startFrame; f < endFrame; f++) {
      // 모노 믹스
      let sample = 0;
      for (let c = 0; c < ch; c++) {
        sample += input[f * ch + c];
      }
      sum += sample / ch;
      count++;
    }
    output[i] = count > 0 ? Math.round(sum / count) : input[startFrame * ch] || 0;
  }
  return output;
}

function computeRms(samples: Int16Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  const step = 2;
  let count = 0;
  for (let i = 0; i < samples.length; i += step) {
    const norm = samples[i] / 32768;
    sumSq += norm * norm;
    count++;
  }
  return count > 0 ? Math.sqrt(sumSq / count) : 0;
}

export class HandsFreeVoiceEngine {
  private callbacks: HandsFreeCallbacks;
  private stream: AudioStream | null = null;
  private streamSub: { remove: () => void } | null = null;
  private player: AudioPlayer | null = null;

  private isListeningLoopActive = false;
  private isPlayingAudio = false;

  // 실시간 VAD + 배치 전송 버퍼
  private isSpeaking = false;
  private lastVoiceAt = 0;
  private preRollQueue: Int16Array[] = [];
  private sendAccumulator: Int16Array[] = [];
  private sendAccumulatedSamples = 0;

  // 엄마 응답 재생 버퍼
  private pendingChunks: string[] = [];
  private wavQueue: File[] = [];
  private isDrainingQueue = false;
  private turnEnded = true;

  constructor(callbacks: HandsFreeCallbacks) {
    this.callbacks = callbacks;
  }

  public async requestPermission(): Promise<boolean> {
    const res = await requestRecordingPermissionsAsync();
    return res.granted;
  }

  public async startHandsFreeListening(): Promise<void> {
    this.isListeningLoopActive = true;
    if (this.isPlayingAudio) return;
    await this.startMicStream();
  }

  public async stopAll(): Promise<void> {
    this.isListeningLoopActive = false;
    this.stopMicStream();
    this.interruptPlayback();
  }

  /** 한 턴의 엄마 응답 PCM 청크를 수집해 끊김 없는 단일 WAV로 재생 */
  public enqueuePcmChunk(base64Pcm24k: string): void {
    this.turnEnded = false;
    this.pendingChunks.push(base64Pcm24k);
  }

  public markTurnComplete(): void {
    this.turnEnded = true;
    if (this.pendingChunks.length > 0) {
      this.flushPendingToWavQueue();
    } else if (!this.isDrainingQueue && !this.isPlayingAudio) {
      this.finishPlaybackCycle();
    }
  }

  public interruptPlayback(): void {
    this.pendingChunks = [];
    this.turnEnded = true;
    const filesToDelete = this.wavQueue.splice(0, this.wavQueue.length);
    for (const f of filesToDelete) {
      try {
        f.delete();
      } catch {
        // 무시
      }
    }
    if (this.player) {
      try {
        this.player.pause();
        this.player.remove();
      } catch {
        // 무시
      }
      this.player = null;
    }
    this.isPlayingAudio = false;
    this.isDrainingQueue = false;
  }

  private pushToSendBatch(samples: Int16Array, forceFlush = false): void {
    if (samples.length > 0) {
      this.sendAccumulator.push(samples);
      this.sendAccumulatedSamples += samples.length;
    }

    if (!forceFlush && this.sendAccumulatedSamples < SEND_BATCH_SAMPLES) {
      return;
    }
    if (this.sendAccumulatedSamples === 0) return;

    const merged = new Int16Array(this.sendAccumulatedSamples);
    let offset = 0;
    for (const arr of this.sendAccumulator) {
      merged.set(arr, offset);
      offset += arr.length;
    }
    this.sendAccumulator = [];
    this.sendAccumulatedSamples = 0;

    const bytes = new Uint8Array(merged.buffer, merged.byteOffset, merged.byteLength);
    this.callbacks.onLiveAudioChunk(uint8ArrayToBase64(bytes), TARGET_SAMPLE_RATE);
  }

  private async startMicStream(): Promise<void> {
    if (!this.isListeningLoopActive || this.isPlayingAudio || this.stream) return;

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldPlayInBackground: true,
      });

      this.isSpeaking = false;
      this.lastVoiceAt = 0;
      this.preRollQueue = [];
      this.sendAccumulator = [];
      this.sendAccumulatedSamples = 0;

      const stream = new AudioModule.AudioStream({
        sampleRate: TARGET_SAMPLE_RATE,
        channels: 1,
        encoding: 'int16',
      });

      this.streamSub = stream.addListener(
        'audioStreamBuffer',
        (buffer: AudioStreamBuffer) => {
          if (this.isPlayingAudio || !this.isListeningLoopActive) return;

          const sr = buffer.sampleRate || TARGET_SAMPLE_RATE;
          const ch = buffer.channels || 1;
          const pcm16k = downsampleToMono16k(buffer.data, sr, ch);
          const rms = computeRms(pcm16k);
          const meter = Math.min(1, rms * 10);
          const now = Date.now();

          if (rms >= VAD_RMS_THRESHOLD) {
            if (!this.isSpeaking) {
              this.isSpeaking = true;
              for (const pre of this.preRollQueue) {
                this.pushToSendBatch(pre, false);
              }
              this.preRollQueue = [];
            }
            this.lastVoiceAt = now;
            this.pushToSendBatch(pcm16k, false);
          } else if (this.isSpeaking) {
            this.pushToSendBatch(pcm16k, false);
            if (now - this.lastVoiceAt >= SILENCE_END_MS) {
              this.isSpeaking = false;
              this.pushToSendBatch(new Int16Array(0), true);
              this.callbacks.onSpeechEnd();
            }
          } else {
            // 무음 절전 구간 (토큰 0원), 첫 글자 보존용 pre-roll만 유지
            this.preRollQueue.push(pcm16k);
            if (this.preRollQueue.length > PRE_ROLL_BUFFERS) {
              this.preRollQueue.shift();
            }
          }

          this.callbacks.onMeterChange(meter, this.isSpeaking);
        }
      );

      this.stream = stream;
      await stream.start();
    } catch {
      this.stopMicStream();
      this.callbacks.onError(
        '실시간 마이크 스트림을 시작할 수 없습니다. 마이크 권한을 확인해 주세요.'
      );
    }
  }

  private stopMicStream(): void {
    this.isSpeaking = false;
    this.preRollQueue = [];
    this.sendAccumulator = [];
    this.sendAccumulatedSamples = 0;
    if (this.streamSub) {
      try {
        this.streamSub.remove();
      } catch {
        // 무시
      }
      this.streamSub = null;
    }
    if (this.stream) {
      try {
        this.stream.stop();
      } catch {
        // 무시
      }
      this.stream = null;
    }
    this.callbacks.onMeterChange(0, false);
  }

  private flushPendingToWavQueue(): void {
    if (this.pendingChunks.length === 0) return;
    const batch = this.pendingChunks.splice(0, this.pendingChunks.length);
    try {
      const wavBytes = pcmChunksToWavBytes(batch, 24000, 1, 16);
      const outFile = new File(
        Paths.cache,
        `mom-reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.wav`
      );
      outFile.write(wavBytes);
      this.wavQueue.push(outFile);
      if (!this.isDrainingQueue) {
        this.drainWavQueue();
      }
    } catch {
      this.callbacks.onError('음성 버퍼 생성 중 오류가 발생했습니다.');
    }
  }

  private async drainWavQueue(): Promise<void> {
    if (this.isDrainingQueue) return;
    this.isDrainingQueue = true;
    this.isPlayingAudio = true;

    // 에코(하울링) 방지를 위해 엄마가 말할 동안 마이크 일시 정지
    this.stopMicStream();

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: true,
      });
      this.callbacks.onPlaybackStart();

      while (this.wavQueue.length > 0) {
        const file = this.wavQueue.shift()!;
        await this.playSingleWavFile(file);
        try {
          file.delete();
        } catch {
          // 무시
        }
      }
    } catch {
      this.callbacks.onError('엄마 음성 재생 중 오류가 발생했습니다.');
    } finally {
      this.isDrainingQueue = false;
      if (this.wavQueue.length > 0) {
        this.drainWavQueue();
      } else if (this.turnEnded) {
        await this.finishPlaybackCycle();
      }
    }
  }

  private async playSingleWavFile(file: File): Promise<void> {
    return await new Promise<void>((resolve) => {
      const player = createAudioPlayer({ uri: file.uri }, { updateInterval: 60 });
      this.player = player;
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        try {
          player.remove();
        } catch {
          // 무시
        }
        if (this.player === player) {
          this.player = null;
        }
        resolve();
      };

      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          sub.remove();
          done();
        }
      });

      player.play();
    });
  }

  private async finishPlaybackCycle(): Promise<void> {
    this.isPlayingAudio = false;
    this.callbacks.onPlaybackEnd();
    if (this.isListeningLoopActive) {
      await this.startMicStream();
    }
  }
}
