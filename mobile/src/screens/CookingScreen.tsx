import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import {
  AudioSession,
  LiveKitRoom,
  useRoomContext,
} from '@livekit/react-native';
import { RoomEvent, type Participant, type TranscriptionSegment } from 'livekit-client';
import { ActiveTimer, Recipe } from '../types/recipe';
import {
  type LiveKitSessionCredentials,
  parseMomUiEvent,
  requestCookingSession,
} from '../services/livekitSession';

interface CookingScreenProps {
  recipe: Recipe;
  missingIngredientNames: string[];
  serverUrl: string;
  userId: string;
  onFinish: () => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * LiveKit WebRTC Room 내부에서 실시간 UI 제어 이벤트(DataPacket)와 자막을 처리하는 코칭 뷰
 */
function LiveKitCookingView({
  recipe,
  tokenBalance,
  onFinish,
}: {
  recipe: Recipe;
  tokenBalance: number;
  onFinish: () => void;
}) {
  const room = useRoomContext();
  const [stepIndex, setStepIndex] = useState(0);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [activeSpeakerRole, setActiveSpeakerRole] = useState<'idle' | 'user' | 'mom'>('idle');
  const [userTranscript, setUserTranscript] = useState('');
  const [momTranscript, setMomTranscript] = useState('');
  const [activeSosCard, setActiveSosCard] = useState<{
    title: string;
    guide: string;
  } | null>(null);

  const currentStep = recipe.steps[stepIndex];

  const startTimer = useCallback((seconds: number, label: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const normalizedLabel = label.trim();
    setTimers((prev) => {
      const existingIdx = prev.findIndex(
        (t) =>
          t.label.trim() === normalizedLabel ||
          (prev.length === 1 && t.isRunning)
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          label: normalizedLabel,
          totalSeconds: seconds,
          remainingSeconds: seconds,
          isRunning: true,
        };
        return updated;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      return [
        ...prev,
        {
          id,
          label: normalizedLabel,
          totalSeconds: seconds,
          remainingSeconds: seconds,
          isRunning: true,
        },
      ];
    });
  }, []);

  // LiveKit DataPacket(엄마 AI 도구 호출 결과) + 실시간 자막 + 발화자 감지 구독
  useEffect(() => {
    if (!room) return;

    const handleData = (
      payload: Uint8Array,
      _participant?: Participant,
      _kind?: unknown,
      topic?: string
    ) => {
      if (topic && topic !== 'mom-ui-event') return;
      const ev = parseMomUiEvent(payload);
      if (!ev) return;

      switch (ev.type) {
        case 'next_step':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          setActiveSosCard(null);
          setStepIndex((prev) => Math.min(prev + 1, recipe.steps.length - 1));
          break;
        case 'prev_step':
          Haptics.selectionAsync().catch(() => {});
          setActiveSosCard(null);
          setStepIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'set_timer':
          startTimer(ev.seconds, ev.label);
          break;
        case 'show_sos_tip':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          setActiveSosCard({ title: ev.title, guide: ev.recoveryGuide });
          break;
        case 'finish_cooking':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          if (ev.closingMessage) {
            setMomTranscript(ev.closingMessage);
          }
          setTimeout(() => {
            onFinish();
          }, 7500);
          break;
      }
    };

    const handleTranscription = (
      segments: TranscriptionSegment[],
      participant?: Participant
    ) => {
      const text = segments.map((s) => s.text).join(' ').trim();
      if (!text) return;
      if (participant?.isLocal) {
        setUserTranscript(text);
      } else {
        setMomTranscript(text);
      }
    };

    const handleSpeakers = (speakers: Participant[]) => {
      if (speakers.length === 0) {
        setActiveSpeakerRole('idle');
        return;
      }
      const momSpeaking = speakers.some((p) => !p.isLocal);
      setActiveSpeakerRole(momSpeaking ? 'mom' : 'user');
    };

    room.on(RoomEvent.DataReceived, handleData);
    room.on(RoomEvent.TranscriptionReceived, handleTranscription);
    room.on(RoomEvent.ActiveSpeakersChanged, handleSpeakers);

    return () => {
      room.off(RoomEvent.DataReceived, handleData);
      room.off(RoomEvent.TranscriptionReceived, handleTranscription);
      room.off(RoomEvent.ActiveSpeakersChanged, handleSpeakers);
    };
  }, [room, recipe.steps.length, startTimer]);

  // 1초 타이머 틱
  useEffect(() => {
    const interval = setInterval(() => {
      setTimers((prev) =>
        prev
          .map((t) => {
            if (!t.isRunning) return t;
            if (t.remainingSeconds <= 1) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
              return { ...t, remainingSeconds: 0, isRunning: false };
            }
            return { ...t, remainingSeconds: t.remainingSeconds - 1 };
          })
          .filter((t) => t.remainingSeconds > 0 || t.isRunning)
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onFinish}>
          <Text style={styles.exitText}>통화 종료</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {recipe.emoji} {recipe.title}
        </Text>
        <Text style={styles.progressText}>
          {stepIndex + 1} / {recipe.steps.length}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${((stepIndex + 1) / recipe.steps.length) * 100}%` },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* WebRTC 실시간 통화 상태 & 보유 토큰 */}
        <View style={styles.statusPillRow}>
          <View
            style={[
              styles.statusPill,
              activeSpeakerRole === 'user'
                ? styles.statusPillActive
                : activeSpeakerRole === 'mom'
                ? styles.statusPillSpeaking
                : styles.statusPillIdle,
            ]}
          >
            <Text style={styles.statusPillText}>
              {activeSpeakerRole === 'mom'
                ? '🔊 엄마가 말하는 중 (언제든 끼어들기 가능)'
                : activeSpeakerRole === 'user'
                ? '🎙️ 내 목소리 인식 중'
                : `📞 실시간 통화 연결됨 · 🫛 ${tokenBalance} 완두콩`}
            </Text>
          </View>
        </View>

        {/* 실행 중인 타이머 */}
        {timers.length > 0 && (
          <View style={styles.timerRow}>
            {timers.map((t) => (
              <View key={t.id} style={styles.timerChip}>
                <Text style={styles.timerLabel}>⏱ {t.label}</Text>
                <Text style={styles.timerValue}>
                  {formatSeconds(t.remainingSeconds)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* SOS 만회 카드 */}
        {activeSosCard && (
          <View style={styles.sosCard}>
            <Text style={styles.sosCardTitle}>🛟 엄마의 SOS: {activeSosCard.title}</Text>
            <Text style={styles.sosCardBody}>{activeSosCard.guide}</Text>
          </View>
        )}

        {/* 중앙 통화 인디케이터 */}
        <View style={styles.orbSection}>
          <View
            style={[
              styles.orbOuter,
              activeSpeakerRole === 'user' && styles.orbOuterListening,
              activeSpeakerRole === 'mom' && styles.orbOuterSpeaking,
            ]}
          >
            <Text style={styles.orbIcon}>
              {activeSpeakerRole === 'mom'
                ? '👩🏻‍🍳'
                : activeSpeakerRole === 'user'
                ? '🎙️'
                : '📞'}
            </Text>
          </View>
          <Text style={styles.handsFreeHint}>
            전화하듯 편하게 말 걸어줘!{'\n'}
            “다 했어”, “타이머 시작해줘”, “어떡해 너무 짜!”
          </Text>
        </View>

        {/* 실시간 대화 자막 */}
        <View style={styles.transcriptCard}>
          {userTranscript ? (
            <View style={styles.bubbleUser}>
              <Text style={styles.bubbleRole}>나</Text>
              <Text style={styles.bubbleText}>{userTranscript}</Text>
            </View>
          ) : null}

          <View style={styles.bubbleMom}>
            <Text style={styles.bubbleRoleMom}>엄마 AI</Text>
            <Text style={styles.bubbleTextMom}>
              {momTranscript || currentStep.spokenGuide}
            </Text>
          </View>
        </View>

        {/* 현재 단계 요약 */}
        <View style={styles.stepSummary}>
          <Text style={styles.stepBadge}>
            STEP {currentStep.stepNumber} · {currentStep.title}
          </Text>
          {currentStep.visualCue && (
            <Text style={styles.cueText}>👀 완료 기준: {currentStep.visualCue}</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function CookingScreen({
  recipe,
  missingIngredientNames,
  serverUrl,
  userId,
  onFinish,
}: CookingScreenProps) {
  useKeepAwake();

  const [session, setSession] = useState<LiveKitSessionCredentials | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function boot() {
      try {
        // iOS 주방 거치대용 메인 스피커 + 하드웨어 에코 캔슬링(voiceChat) 오디오 세션 시작
        await AudioSession.configureAudio({
          ios: {
            defaultOutput: 'speaker',
          },
        });
        await AudioSession.startAudioSession();

        const creds = await requestCookingSession({
          serverUrl,
          userId,
          recipeId: recipe.id,
          missingIngredients: missingIngredientNames,
        });
        if (mounted) setSession(creds);
      } catch (err: any) {
        if (mounted) {
          setErrorMsg(
            err?.message ||
              '엄마 AI 서버에 연결할 수 없습니다. 토큰 서버(8787)가 켜져 있는지 확인해 주세요.'
          );
        }
      }
    }

    boot();

    return () => {
      mounted = false;
      AudioSession.stopAudioSession().catch(() => {});
    };
  }, [serverUrl, userId, recipe.id, missingIngredientNames]);

  if (errorMsg) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerBox}>
          <Text style={styles.orbIcon}>📡</Text>
          <Text style={styles.errorTitle}>연결에 문제가 생겼어요</Text>
          <Text style={styles.errorDesc}>{errorMsg}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={onFinish}>
            <Text style={styles.retryBtnText}>홈으로 돌아가기</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#D95D39" />
          <Text style={styles.loadingText}>엄마에게 전화 거는 중...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={session.livekitUrl}
      token={session.token}
      connect={true}
      audio={true}
      video={false}
      onDisconnected={onFinish}
    >
      <LiveKitCookingView
        recipe={recipe}
        tokenBalance={session.balance}
        onFinish={onFinish}
      />
    </LiveKitRoom>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFBF5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  exitText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#C84B28',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2B2118',
  },
  progressText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#D95D39',
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#F0E4D7',
  },
  progressFill: {
    height: 4,
    backgroundColor: '#D95D39',
  },
  content: {
    padding: 20,
    paddingBottom: 48,
    gap: 16,
  },
  statusPillRow: {
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statusPillIdle: {
    backgroundColor: '#F2ECE4',
  },
  statusPillActive: {
    backgroundColor: '#E3F7EB',
  },
  statusPillSpeaking: {
    backgroundColor: '#FDECE6',
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2B2118',
  },
  timerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2B2118',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  timerLabel: {
    color: '#F5E6D3',
    fontSize: 14,
    fontWeight: '600',
  },
  timerValue: {
    color: '#FFB870',
    fontSize: 17,
    fontWeight: '800',
  },
  sosCard: {
    backgroundColor: '#FFF0EC',
    borderWidth: 1.5,
    borderColor: '#D95D39',
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  sosCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#B94220',
  },
  sosCardBody: {
    fontSize: 16,
    lineHeight: 24,
    color: '#2B2118',
    fontWeight: '600',
  },
  orbSection: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 14,
  },
  orbOuter: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#F5ECE2',
    borderWidth: 3,
    borderColor: '#E5D3C0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbOuterListening: {
    backgroundColor: '#E3F7EB',
    borderColor: '#2EAD62',
  },
  orbOuterSpeaking: {
    backgroundColor: '#FDECE6',
    borderColor: '#D95D39',
  },
  orbIcon: {
    fontSize: 44,
  },
  handsFreeHint: {
    fontSize: 14,
    lineHeight: 21,
    color: '#7A6858',
    textAlign: 'center',
    fontWeight: '600',
  },
  transcriptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F0E4D7',
    gap: 12,
  },
  bubbleUser: {
    backgroundColor: '#F6F1EB',
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  bubbleRole: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8C7A6B',
  },
  bubbleText: {
    fontSize: 15,
    color: '#2B2118',
    lineHeight: 22,
  },
  bubbleMom: {
    backgroundColor: '#FFF7F2',
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  bubbleRoleMom: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D95D39',
  },
  bubbleTextMom: {
    fontSize: 19,
    lineHeight: 28,
    color: '#2B2118',
    fontWeight: '600',
  },
  stepSummary: {
    backgroundColor: '#F9F4EE',
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  stepBadge: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4E3F33',
  },
  cueText: {
    fontSize: 14,
    color: '#6E5D4F',
    fontWeight: '600',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    gap: 14,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2B2118',
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2B2118',
  },
  errorDesc: {
    fontSize: 15,
    lineHeight: 22,
    color: '#6E5D4F',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#D95D39',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  retryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
