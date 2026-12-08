import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import {
  type JobContext,
  ServerOptions,
  cli,
  defineAgent,
  llm,
  voice,
} from '@livekit/agents';
import * as google from '@livekit/agents-plugin-google';
import { ActivityHandling, EndSensitivity, StartSensitivity } from '@google/genai';
import { z } from 'zod';
import { RECIPES_DB, buildMomInstructions } from './recipes.js';

/**
 * 엄마의 요리 — LiveKit WebRTC + Gemini Live API 실시간 음성 에이전트
 * - 전화 통화급 0.3초 초저지연, 하드웨어 AEC/소음 억제, 자연스러운 말 끊기(Barge-in)
 * - Tool Calling 결과를 LiveKit DataPacket으로 iPhone 앱에 실시간 브로드캐스트
 */

async function publishUiEvent(ctx: JobContext, payload: Record<string, unknown>) {
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  await ctx.room.localParticipant?.publishData(encoded, {
    reliable: true,
    topic: 'mom-ui-event',
  });
}

export default defineAgent({
  entry: async (ctx: JobContext) => {
    await ctx.connect();
    const sessionStartedAt = Date.now();

    // Room Metadata에서 사용자가 선택한 요리(정식 DB 또는 5,000개 카탈로그 요리명), 인분, 말투 읽기
    let recipeId = 'kimchi-jjigae';
    let customDishTitle = '';
    let customDishCategory = '';
    let missingIngredients: string[] = [];
    let userId = 'guest';
    let servings: number | undefined;
    let tone: 'casual' | 'polite' = 'casual';
    let callName = '';
    let dislikedIngredients: string[] = [];
    let resumeFromStep = 0;
    let resumeSummary = '';

    try {
      if (ctx.room.metadata) {
        const meta = JSON.parse(ctx.room.metadata);
        if (meta.recipeId) {
          recipeId = String(meta.recipeId);
        }
        if (meta.customDishTitle) {
          customDishTitle = String(meta.customDishTitle).trim();
        }
        if (meta.customDishCategory) {
          customDishCategory = String(meta.customDishCategory).trim();
        }
        if (Array.isArray(meta.missingIngredients)) {
          missingIngredients = meta.missingIngredients;
        }
        if (meta.userId) {
          userId = String(meta.userId);
        }
        if (typeof meta.servings === 'number' && meta.servings > 0) {
          servings = meta.servings;
        }
        if (meta.tone === 'polite') {
          tone = 'polite';
        }
        if (meta.callName) {
          callName = String(meta.callName).trim();
        }
        if (Array.isArray(meta.dislikedIngredients)) {
          dislikedIngredients = meta.dislikedIngredients;
        }
        if (typeof meta.resumeFromStep === 'number' && meta.resumeFromStep > 0) {
          resumeFromStep = Math.floor(meta.resumeFromStep);
        }
        if (meta.resumeSummary) {
          resumeSummary = String(meta.resumeSummary).trim();
        }
      }
    } catch {
      // 기본 레시피(김치찌개) 사용
    }

    const recipe =
      RECIPES_DB[recipeId] ||
      (customDishTitle
        ? {
            id: recipeId,
            title: customDishTitle,
            subtitle: `${customDishTitle} 엄마표 실시간 코칭`,
            emoji: '🍳',
            category: customDishCategory || '집밥',
            servings: servings || 2,
            totalMinutes: 20,
            ingredients: [],
            steps: [
              {
                stepNumber: 1,
                title: '재료 확인 및 손질',
                spokenGuide: `${customDishTitle}에 필요한 핵심 재료를 ${servings || 2}인분 기준으로 먼저 확인하고 손질하자.`,
              },
              {
                stepNumber: 2,
                title: '밑간 및 양념 준비',
                spokenGuide: '맛을 좌우하는 양념 비율을 밥숟가락 기준으로 딱 맞춰보자.',
              },
              {
                stepNumber: 3,
                title: '불 조절하며 본격 조리',
                spokenGuide: '타지 않게 불 세기 봐가면서 단계별로 같이 끓이고 볶아보자.',
              },
              {
                stepNumber: 4,
                title: '간 맞추기 및 마무리',
                spokenGuide: '한 숟가락 맛보고 싱겁거나 짜면 바로 수습해서 맛있게 마무리하자!',
              },
            ],
            sosTips: [
              {
                issueKey: 'too_salty',
                issueLabel: '간이 너무 짜졌어요',
                recoveryGuide: '물이나 육수, 채소를 조금 더 넣어 부드럽게 잡아보자!',
              },
            ],
          }
        : RECIPES_DB['kimchi-jjigae']);

    const instructions = buildMomInstructions(recipe, missingIngredients, {
      servings,
      tone,
      callName,
      dislikedIngredients,
      resumeFromStep,
      resumeSummary,
    });

    // 서버 측 현재 단계 상태 추적 (임의 종료 방지 & 클라이언트 수동 버튼 동기화)
    let currentStepIndex = Math.min(Math.max(0, resumeFromStep), Math.max(0, recipe.steps.length - 1));

    // 클라이언트 수동 단계 이동 이벤트 수신 동기화
    ctx.room.on('dataReceived', (payload: Uint8Array, _participant?: unknown, _kind?: unknown, topic?: string) => {
      if (topic !== 'client-ui-event') return;
      try {
        const ev = JSON.parse(new TextDecoder().decode(payload));
        if (ev.type === 'set_step' && typeof ev.stepIndex === 'number') {
          currentStepIndex = Math.min(Math.max(0, Math.floor(ev.stepIndex)), Math.max(0, recipe.steps.length - 1));
        }
      } catch {
        // ignore
      }
    });

    // 서버 측 타이머 스케줄러 (중복 방지 + 방 종료 시 자동 정리)
    let activeTimerHandle: ReturnType<typeof setTimeout> | null = null;
    let activeSession: voice.AgentSession | null = null;

    const clearServerTimers = () => {
      if (activeTimerHandle) {
        clearTimeout(activeTimerHandle);
        activeTimerHandle = null;
      }
    };

    const momAgent = new voice.Agent({
      instructions,
      tools: {
        next_step: llm.tool({
          description:
            '사용자가 현재 요리 단계를 분명히 끝냈다고 말했을 때만 다음 단계로 이동합니다. 질문이나 잡음에는 호출하지 마세요.',
          parameters: z.object({}),
          execute: async () => {
            currentStepIndex = Math.min(currentStepIndex + 1, Math.max(0, recipe.steps.length - 1));
            await publishUiEvent(ctx, { type: 'next_step', stepIndex: currentStepIndex });
            const nextStep = recipe.steps[currentStepIndex];
            return `${currentStepIndex + 1}단계(${nextStep?.title || ''})로 이동했습니다.`;
          },
        }),
        prev_step: llm.tool({
          description: '이전 요리 단계로 돌아갑니다.',
          parameters: z.object({}),
          execute: async () => {
            currentStepIndex = Math.max(currentStepIndex - 1, 0);
            await publishUiEvent(ctx, { type: 'prev_step', stepIndex: currentStepIndex });
            const prevStep = recipe.steps[currentStepIndex];
            return `${currentStepIndex + 1}단계(${prevStep?.title || ''})로 돌아갔습니다.`;
          },
        }),
        set_timer: llm.tool({
          description:
            '사용자가 타이머를 시작하거나 다시 맞춰달라고 명시적으로 요청했을 때만 호출합니다.',
          parameters: z.object({
            seconds: z.number().int().positive().describe('타이머 시간(초)'),
            label: z.string().describe('타이머 이름 (예: 파스타 면 삶기)'),
          }),
          execute: async ({ seconds, label }) => {
            clearServerTimers();
            await publishUiEvent(ctx, { type: 'set_timer', seconds, label });

            // 타이머 종료 시점에 엄마가 직접 목소리로 1회 알림
            activeTimerHandle = setTimeout(() => {
              activeTimerHandle = null;
              activeSession?.generateReply({
                instructions: `"${label}" 타이머가 방금 다 끝났어! 반갑게 "타이머 다 됐다! 지금 불이랑 상태 확인해 봐~"처럼 1~2문장으로 바로 알려줘.`,
              });
            }, seconds * 1000);

            return `${label} ${seconds}초 타이머를 시작했습니다.`;
          },
        }),
        show_sos_tip: llm.tool({
          description: '사용자가 요리 중 실수했을 때 화면에 만회 가이드를 띄웁니다.',
          parameters: z.object({
            issueKey: z.string().describe('실수 유형 키'),
            title: z.string().describe('상황 제목'),
            recoveryGuide: z.string().describe('간단한 만회 가이드'),
          }),
          execute: async ({ issueKey, title, recoveryGuide }) => {
            await publishUiEvent(ctx, {
              type: 'show_sos_tip',
              issueKey,
              title,
              recoveryGuide,
            });
            return '화면에 SOS 만회 가이드를 표시했습니다.';
          },
        }),
        pause_cooking: llm.tool({
          description:
            '사용자가 요리를 잠시 멈추고 나중에(예: 1시간 뒤) 이어서 하겠다고 할 때 현재 진행 단계와 메모를 저장하고 통화를 잠시 종료합니다.',
          parameters: z.object({
            summary: z
              .string()
              .describe('지금까지 완료한 내용 한 줄 요약 (예: 1단계 파스타 면 삶기까지 완료)'),
          }),
          execute: async ({ summary }) => {
            clearServerTimers();
            await publishUiEvent(ctx, {
              type: 'pause_cooking',
              stepIndex: currentStepIndex,
              summary: summary || `${currentStepIndex + 1}단계 진행 중 저장됨`,
            });
            setTimeout(() => {
              ctx.room.disconnect().catch(() => {});
            }, 4500);
            return `현재 진행 상태(${currentStepIndex + 1}단계: ${summary})를 저장했습니다. 나중에 이어하기 버튼으로 바로 돌아올 수 있다고 따뜻하게 인사해 주세요.`;
          },
        }),
        finish_cooking: llm.tool({
          description:
            '마지막 단계와 간 보기까지 모두 끝나고 사용자가 명확히 마무리 인사를 했을 때만 통화를 종료합니다.',
          parameters: z.object({
            dishTitle: z
              .string()
              .optional()
              .describe('실제로 완성한 요리 이름 (예: 마늘 듬뿍 알리오 올리오)'),
            closingMessage: z
              .string()
              .optional()
              .describe('화면에 남길 엄마의 짧은 응원 한마디'),
            force: z
              .boolean()
              .optional()
              .describe('마지막 단계 전이라도 사용자가 명시적으로 지금 종료하겠다고 확인한 경우에만 true'),
          }),
          execute: async ({ dishTitle, closingMessage, force }) => {
            // 마지막 단계 전 임의 종료 방지 가드
            if (currentStepIndex < recipe.steps.length - 1 && !force) {
              return `아직 마지막 단계(${recipe.steps.length}단계)가 끝나지 않았습니다(현재 ${currentStepIndex + 1}단계). 통화를 끊지 말고, 다음 단계로 넘어갈지 아니면 정말 지금 그만할지 사용자에게 먼저 물어보세요.`;
            }
            clearServerTimers();
            await publishUiEvent(ctx, {
              type: 'finish_cooking',
              dishTitle: dishTitle || undefined,
              closingMessage:
                closingMessage || '오늘 진짜 잘했어! 맛있게 먹고 다음에 또 같이 만들자~',
            });
            // 엄마의 마지막 작별 인사가 끝난 뒤(8.5초 후) 자연스럽게 방 종료
            setTimeout(() => {
              ctx.room.disconnect().catch(() => {});
            }, 8500);
            return '요리 완료 화면으로 전환하고 통화를 종료합니다.';
          },
        }),
      },
    });

    // 초저지연 + 자연스러운 억양의 Gemini 3.8 Live
    // - NO_INTERRUPTION: 스피커 에코로 엄마가 자기 말을 스스로 자르는 현상 차단
    // - START_SENSITIVITY_LOW + silenceDurationMs 950: 주방 소음(물 끓는 소리, 도마, 환풍기)으로 인한 반복 발화 대폭 억제
    const session = new voice.AgentSession({
      turnHandling: {
        turnDetection: 'realtime_llm',
        interruption: { enabled: false },
      },
      llm: new google.realtime.RealtimeModel({
        model: 'gemini-3.8-live',
        voice: 'Kore',
        language: 'ko-KR',
        temperature: 0.4,
        realtimeInputConfig: {
          activityHandling: ActivityHandling.NO_INTERRUPTION,
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
            endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
            prefixPaddingMs: 300,
            silenceDurationMs: 950,
          },
        },
      }),
    });

    activeSession = session;

    await session.start({
      agent: momAgent,
      room: ctx.room,
    });

    // 방 입장 즉시 첫 인사 (새 요리 vs 이어하기 분기)
    const activeStep = recipe.steps[currentStepIndex] || recipe.steps[0];
    if (resumeFromStep > 0) {
      session.generateReply({
        instructions: `사용자가 ${recipe.title} 요리를 잠깐 멈췄다가 다시 돌아왔어! 이전 진행(${resumeSummary || `${resumeFromStep}단계까지 완료`})을 반갑게 짚어주고, 바로 ${currentStepIndex + 1}단계(${activeStep.title})부터 짧고 쉽게 이어서 알려줘.`,
      });
    } else {
      session.generateReply({
        instructions: `지금 ${recipe.title} 요리를 ${servings || recipe.servings}인분으로 시작하려고 해. 다정하게 인사하고 1단계(${activeStep.title})부터 짧고 쉽게 알려줘.`,
      });
    }

    // 세션 종료 시 타이머 정리 & 완두콩 사용량 정산 로그
    ctx.addShutdownCallback(async () => {
      clearServerTimers();
      activeSession = null;
      const durationSec = Math.max(1, Math.round((Date.now() - sessionStartedAt) / 1000));
      const estimatedTokensUsed = Math.max(1, Math.ceil(durationSec / 60));
      console.log(
        `[완두콩 정산] user=${userId}, recipe=${recipe.id}, duration=${durationSec}s, peasUsed=${estimatedTokensUsed}`
      );
    });
  },
});

cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url) }));
