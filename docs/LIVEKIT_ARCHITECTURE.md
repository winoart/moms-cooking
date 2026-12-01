# 엄마의 요리 — LiveKit (WebRTC) + Gemini Live 상용 아키텍처

## 1. 왜 LiveKit (WebRTC)인가?
기존 WebSocket + JS 오디오 버퍼 방식의 한계(음성 끊김, 인식률 저하, 에코)를 해결하고, 피클(Pickle)·ChatGPT Voice 수준의 **전화 통화급 핸즈프리 경험**을 구현합니다.

| 항목 | 개선 효과 |
| :--- | :--- |
| **목소리 인식률** | iOS 하드웨어 `VoiceProcessingIO` (소음 억제 NS + 자동 음량 증폭 AGC)로 주방 후드/물소리 속에서도 내 목소리만 선명하게 캡처 |
| **반응 속도 & 끊김** | WebRTC 실시간 스트리밍으로 **0.3~0.5초 응답**, 오디오 끊김 0% |
| **말 끊기 (Barge-in)** | 하드웨어 에코 캔슬링(AEC) 덕분에 엄마가 말하는 중에도 *"잠깐만!"* 하고 자연스럽게 끼어들기 가능 |
| **보안 & 토큰 수익화** | Gemini API 키는 백엔드(`agent/`)에만 보관. 서버가 방 입장 시 유저 토큰 잔액을 확인하고, 통화 종료 시 실제 사용량만큼 정산 |

---

## 2. 시스템 흐름

```
[iPhone 앱 (EAS Development Build)]
   │  1. POST /api/session { recipeId, missingIngredients, userId }
   ▼
[Token & Session API (agent/token-server)]
   │  - 유저 토큰 잔액 검증 (수익화 게이트)
   │  - LiveKit Room 생성 (metadata에 레시피/재료 정보 저장)
   │  - 1회용 LiveKit Room JWT 발급
   ▼
[LiveKit Cloud (WebRTC SFU)]  ◀──────▶  [Mom AI Agent Worker (agent/)]
   │  - 초저지연 양방향 오디오               - Gemini Live API RealtimeModel 연결
   │  - DataPacket (UI 제어 이벤트)         - 엄마 페르소나 + 요리 지식 주입
   │    • next_step / prev_step            - Tool Call 실행 → DataPacket 브로드캐스트
   │    • set_timer (사용자 요청 시만)       - 통화 종료 시 사용 토큰 정산
   │    • show_sos_tip
```

---

## 3. 필요한 계정 & 준비물

1. **LiveKit Cloud (무료 티어 시작 가능):** https://cloud.livekit.io
   - 프로젝트 생성 후 `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` 3개 발급
2. **Gemini API 키:** 이미 발급 완료 (`GOOGLE_API_KEY`)
3. **iPhone 실기기 설치 (EAS Build):**
   - WebRTC는 네이티브 모듈이므로 Expo Go 대신 **EAS Development Build**로 아이폰에 1회 설치 필요
   - iPhone 실기기용 클라우드 빌드에는 **Apple Developer 계정(연 $99)**이 필요
   - *(Tip: Apple 개발자 계정 등록 전이라도, `agent/` 서버를 띄운 뒤 LiveKit Cloud의 **Agents Playground**를 아이폰 Safari로 열면 오늘 바로 0.3초 통화급 엄마 AI를 테스트할 수 있습니다!)*
