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
    });

    // 서버 측 타이머 & 대기 중 엄마 잔소리 스케줄러 (중복 방지 + 방 종료 시 자동 정리)
    let activeTimerHandle: ReturnType<typeof setTimeout> | null = null;
    let activeNagHandle: ReturnType<typeof setTimeout> | null = null;
    let activeSession: voice.AgentSession | null = null;

    const clearServerTimers = () => {
      if (activeTimerHandle) {
        clearTimeout(activeTimerHandle);
        activeTimerHandle = null;
      }
      if (activeNagHandle) {
        clearTimeout(activeNagHandle);
        activeNagHandle = null;
      }
    };

    const momAgent = new voice.Agent({
      instructions,
      tools: {
        next_step: llm.tool({
          description: '사용자가 현재 요리 단계를 끝냈다고 말할 때 다음 단계로 이동합니다.',
          parameters: z.object({}),
          execute: async () => {
            await publishUiEvent(ctx, { type: 'next_step' });
            return '다음 단계로 이동했습니다.';
          },
        }),
        prev_step: llm.tool({
          description: '이전 요리 단계로 돌아갑니다.',
          parameters: z.object({}),
          execute: async () => {
            await publishUiEvent(ctx, { type: 'prev_step' });
            return '이전 단계로 돌아갔습니다.';
          },
        }),
        set_timer: llm.tool({
          description:
            '사용자가 타이머를 시작하거나 다시 맞춰달라고 명시적으로 요청했을 때만 호출합니다.',
          parameters: z.object({
            seconds: z.number().int().positive().describe('타이머 시간(초)'),
            label: z.string().describe('타이머 이름 (예: 김치 볶기)'),
          }),
          execute: async ({ seconds, label }) => {
            clearServerTimers();
            await publishUiEvent(ctx, { type: 'set_timer', seconds, label });

            // 1) 타이머가 45초 이상이면 중간에 엄마의 정겨운 주방 잔소리 1회 투척
            if (seconds >= 45) {
              const nagDelayMs = Math.min(55_000, Math.max(20_000, Math.floor((seconds * 1000) / 2)));
              const nagTopics = [
                '기다리는 동안 도마랑 싱크대 물기 행주로 미리 쓱 닦아놓으라는 잔소리',
                '꺼내놓은 양념통이나 간장 뚜껑 꼭 닫아놓으라는 잔소리',
                '요즘 바쁘다고 배달 음식만 시켜 먹지 말고 이렇게 집밥 좀 챙겨 먹으라는 다정한 잔소리',
                '불 너무 세지 않게 잘 보고 있는지, 딴짓하다 냄비 태우면 안 된다는 잔소리',
                '주방에서 서서 기다릴 때 핸드폰만 보지 말고 기지개 한 번 쭉 펴라는 잔소리',
              ];
              const topic = nagTopics[Math.floor(Math.random() * nagTopics.length)];
              activeNagHandle = setTimeout(() => {
                activeNagHandle = null;
                activeSession?.generateReply({
                  instructions: `지금 "${label}" 타이머 기다리는 중이야. ${topic}를 한국 엄마 특유의 정겹고 귀여운 말투로 딱 1~2문장만 툭 건네줘!`,
                });
              }, nagDelayMs);
            }

            // 2) 타이머 종료 시점에 엄마가 직접 목소리로 알림
            activeTimerHandle = setTimeout(() => {
              activeTimerHandle = null;
              activeSession?.generateReply({
                instructions: `"${label}" 타이머가 방금 다 끝났어! 반갑고 살짝 다급하게 "타이머 다 됐다! 얼른 불 상태 확인해 봐!"처럼 1~2문장으로 바로 알려줘.`,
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
        finish_cooking: llm.tool({
          description:
            '요리가 모두 끝나고 사용자가 마무리 인사를 했을 때 통화를 깔끔하게 종료합니다.',
          parameters: z.object({
            dishTitle: z
              .string()
              .optional()
              .describe('실제로 완성한 요리 이름 (특히 냉장고 털이 자유 요리 시 구체적인 메뉴명, 예: 스팸 두부짜글이)'),
            closingMessage: z
              .string()
              .optional()
              .describe('화면에 남길 엄마의 짧은 응원 한마디'),
          }),
          execute: async ({ dishTitle, closingMessage }) => {
            await publishUiEvent(ctx, {
              type: 'finish_cooking',
              dishTitle: dishTitle || undefined,
              closingMessage:
                closingMessage || '오늘 진짜 잘했어! 맛있게 먹고 다음에 또 같이 만들자~',
            });
            // 엄마의 마지막 작별 인사와 따뜻한 여운이 끝난 뒤(8.5초 후) 자연스럽게 방 종료
            setTimeout(() => {
              ctx.room.disconnect().catch(() => {});
            }, 8500);
            return '요리 완료 화면으로 전환하고 통화를 종료합니다.';
          },
        }),
      },
    });

    // 초저지연 + 자연스러운 억양의 Gemini 3.8 Live
    // - NO_INTERRUPTION: 아이폰 스피커 에코로 엄마가 자기 말을 스스로 자르는 현상(뚝 끊김) 100% 차단
    // - START_SENSITIVITY_HIGH: 엄마 말이 끝난 뒤 사용자 목소리는 작은 소리도 바로 인식
    const session = new voice.AgentSession({
      turnHandling: {
        turnDetection: 'realtime_llm',
        interruption: { enabled: false },
      },
      llm: new google.realtime.RealtimeModel({
        model: 'gemini-3.8-live',
        voice: 'Kore',
        language: 'ko-KR',
        temperature: 0.45,
        realtimeInputConfig: {
          activityHandling: ActivityHandling.NO_INTERRUPTION,
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
            endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
            prefixPaddingMs: 200,
            silenceDurationMs: 650,
          },
        },
      }),
    });

    activeSession = session;

    await session.start({
      agent: momAgent,
      room: ctx.room,
    });

    // 방 입장 즉시 엄마가 다정하게 첫 인사 & 1단계 안내
    session.generateReply({
      instructions: `지금 ${recipe.title} 요리를 시작하려고 해. 다정하게 인사하고 1단계(${recipe.steps[0].title})부터 짧고 쉽게 알려줘.`,
    });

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
