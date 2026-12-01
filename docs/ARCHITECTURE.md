# 엄마의 요리 — 기술 아키텍처 & 요리 DB 설계서

## 1. 전체 시스템 아키텍처

```
[iPhone App (Expo / React Native)]
  ├── UI Layer (Expo Router, KeepAwake, Haptics)
  ├── Audio Engine (PCM 16kHz Mic Input / 24kHz Speaker Output, AEC)
  ├── Local Turn & Power Manager (절전 타이머 + Hybrid VAD `audioStreamEnd`)
  └── State Store (현재 레시피, 현재 단계, 활성 타이머, 없는 재료 목록)
          │
          ├── (1) 임시 토큰 발급 요청 (HTTPS)
          ▼
[Supabase Edge Functions]  ──▶  [Gemini Auth API] (Ephemeral Token 발급)
          │
          ├── (2) 레시피 / 사용자 데이터 조회
          ▼
[Supabase PostgreSQL (요리 DB)]
          │
          └── (3) 실시간 양방향 음성 스트리밍 (WSS + Ephemeral Token)
                  ▼
      [Gemini 3.8 Live API (`gemini-3.8-live`)]
        ├── Audio-to-Audio (따뜻한 엄마 목소리)
        ├── Input/Output Transcription (실시간 자막)
        └── Async Function Calling (`NON_BLOCKING`)
              ├── next_step()
              ├── prev_step()
              ├── set_timer(seconds, label)
              └── show_sos_tip(issue_type)
```

---

## 2. 비용 절감 & 주방 소음 대응: 절전형 Live 세션 전략

요리 시간(20~40분) 중 실제 발화 시간은 2~4분 내외입니다. 상시 오디오 송출을 피하기 위해 **3가지 메커니즘**을 결합합니다.

1. **Hybrid VAD + 무음 절전 (`audioStreamEnd`):**
   - 사용자가 말을 마치거나 엄마의 안내가 끝난 뒤 **12초간 무음**이 유지되면 `sendRealtimeInput({ audioStreamEnd: true })`를 보내고 마이크 송출을 `IDLE(절전)` 상태로 전환합니다.
   - 절전 상태에서는 API로 오디오 패킷을 보내지 않으므로 비용이 0원이며, 주방 소음(후드, 물소리)으로 인한 오작동을 원천 차단합니다.
2. **세션 수명 관리 (Session Resumption + Context Compression):**
   - Gemini Live API WebSocket 연결 수명(~10분) 및 오디오 세션 제한(15분)을 넘겨도 끊김 없이 이어지도록 `sessionResumption`과 `contextWindowCompression`을 활성화합니다.
   - 재연결 시 앱의 상태 머신(현재 단계, 남은 타이머, 대체 재료)을 `sendClientContent`로 즉시 동기화합니다.
3. **보안 (Ephemeral Token):**
   - 상용 배포 시 앱 번들에 Gemini API 키를 절대 포함하지 않습니다.
   - Supabase Edge Function에서 단기 유효한 **Ephemeral Token**을 발급받아 iPhone 앱이 Gemini Live API와 직접 WebSocket 연결합니다. (로컬 개발 단계에서는 `.env`의 테스트 키로 빠른 PoC 가능)

---

## 3. 음성 코칭 최적화 요리 DB 스키마 (Supabase / PostgreSQL)

일반 레시피 텍스트가 아닌 **음성 코칭과 실수 만회에 최적화된 구조**입니다.

```sql
-- 1. 레시피 마스터
create table recipes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text,
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  total_minutes int not null,
  servings int default 2,
  thumbnail_url text,
  created_at timestamptz default now()
);

-- 2. 재료 및 대체재
create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid references recipes(id) on delete cascade,
  name text not null,
  amount_spoken text not null,      -- 귀로 듣기 좋은 표현 (예: "밥숟가락으로 두 큰술")
  amount_metric text,               -- 참고용 표기 (예: "30ml")
  is_essential boolean default true,
  substitutes jsonb default '[]',   -- 예: [{"name": "소주+설탕", "tip": "소주 1스푼에 설탕 반 스푼 섞어 써"}]
  sort_order int default 0
);

-- 3. 음성 코칭용 단계 (1단계 = 1행동 원칙)
create table recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid references recipes(id) on delete cascade,
  step_number int not null,
  title text not null,
  spoken_guide text not null,       -- 엄마 말투 기본 안내 가이드
  visual_cue text,                  -- 완료 판단 기준 (예: "김치가 투명해지고 고소한 냄새가 날 때")
  timer_seconds int,                -- 자동 타이머 제안 (null이면 타이머 없음)
  timer_label text,                 -- 예: "김치 볶기", "중불로 끓이기"
  parallel_tip text,                -- 대기 중 병렬 작업 팁 (예: "끓는 동안 대파 송송 썰어두자")
  unique (recipe_id, step_number)
);

-- 4. 요리별 자주 하는 실수 & 만회 SOS 팁
create table recipe_sos_tips (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid references recipes(id) on delete cascade,
  issue_key text not null,          -- 'too_salty', 'burned', 'too_bland', 'lack_water' 등
  issue_label text not null,        -- "국물이 너무 짜졌어요"
  recovery_guide text not null      -- 엄마의 즉각 만회법
);
```

---

## 4. Windows → iPhone 빌드 및 테스트 파이프라인

Mac 없이 Windows에서 iPhone 앱을 개발·테스트하기 위해 **Expo + EAS**를 사용합니다.

1. **개발 중 UI/로직 테스트:** Windows에서 `npx expo start` 실행 → iPhone에 **Expo Go** 또는 **EAS Development Build** 설치 후 실시간 확인.
2. **네이티브 오디오(PCM 스트리밍) 테스트:** Expo Development Build를 EAS 클라우드에서 iOS용으로 빌드(`eas build --profile development --platform ios`)하여 iPhone에 설치.
3. **배포:** `eas build --profile production --platform ios` → `eas submit -p ios`로 TestFlight 및 App Store 업로드 (Apple Developer 계정 필요).
