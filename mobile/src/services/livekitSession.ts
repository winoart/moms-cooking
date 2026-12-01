/**
 * iPhone 앱 <-> 엄마의 요리 Token Server <-> LiveKit (WebRTC) 연동 클라이언트
 * - EAS Development Build에서 @livekit/react-native Room 연결 시 사용
 * - API 키를 앱에 두지 않고, 서버에서 유저 요리 토큰 잔액 검증 후 1회용 Room JWT를 발급받음
 */

export interface LiveKitSessionCredentials {
  livekitUrl: string;
  roomName: string;
  token: string;
  balance: number;
}

export type MomUiEvent =
  | { type: 'next_step' }
  | { type: 'prev_step' }
  | { type: 'set_timer'; seconds: number; label: string }
  | { type: 'show_sos_tip'; issueKey: string; title: string; recoveryGuide: string }
  | { type: 'finish_cooking'; closingMessage?: string };

export async function requestCookingSession(params: {
  serverUrl: string;
  userId: string;
  recipeId: string;
  missingIngredients: string[];
}): Promise<LiveKitSessionCredentials> {
  const base = params.serverUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: params.userId,
      recipeId: params.recipeId,
      missingIngredients: params.missingIngredients,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || '요리 세션을 시작할 수 없습니다.');
  }
  return data as LiveKitSessionCredentials;
}

export function parseMomUiEvent(payload: Uint8Array): MomUiEvent | null {
  try {
    const text = new TextDecoder('utf-8').decode(payload);
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.type === 'string') {
      return parsed as MomUiEvent;
    }
    return null;
  } catch {
    return null;
  }
}
