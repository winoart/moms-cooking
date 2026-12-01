# 엄마의 요리 — 24시간 클라우드 배포 가이드 (PC 꺼도 아이폰 접속)

PC를 꺼도 24시간 언제든 고정 `https://` 주소로 아이폰에서 엄마 AI와 요리할 수 있도록 **단일 Docker 컨테이너**로 구성했습니다.
(`tokenServer.ts` 웹앱/토큰 API + `momAgent.ts` LiveKit 엄마 AI 워커 동시 실행 & 자동 복구)

---

## 가장 쉬운 배포 방법: Railway (추천 · 무료 체험 크레딧 / 월 $5 내외)

### 1단계: GitHub에 프로젝트 올리기
*(주의: `.gitignore`에 `.env`가 등록되어 있어 API 키는 올라가지 않습니다.)*
```cmd
cd "C:\Users\Wino\Documents\003_프로젝트\엄마의요리"
git init
git add .
git commit -m "엄마의 요리 v1 클라우드 배포 준비"
```
GitHub에서 새 Private 저장소를 만든 뒤 연결해 push 합니다.

### 2단계: Railway에서 배포 (2분 완료)
1. https://railway.com 로그인 (GitHub 계정)
2. **New Project → Deploy from GitHub repo** → 방금 올린 저장소 선택
3. 서비스 설정(**Settings**)에서 **Root Directory**를 **`agent`**로 지정 (자동으로 `agent/Dockerfile` 감지!)
4. **Variables** 탭에서 아래 환경변수 4개 추가 (로컬 `agent/.env` 값 복사):
   - `LIVEKIT_URL`
   - `LIVEKIT_API_KEY`
   - `LIVEKIT_API_SECRET`
   - `GOOGLE_API_KEY`
5. **Settings → Networking → Generate Domain** 클릭 → 고정 **`https://....up.railway.app`** 주소 발급 완료!

### 3단계: 아이폰에 앱처럼 설치
발급된 `https://....up.railway.app` 주소를 아이폰 Safari에서 열고 **공유 버튼 → 홈 화면에 추가**하면, **PC를 꺼도 24시간 365일** 엄마랑 요리할 수 있습니다!

---

## 대안: Render 배포 (`render.yaml` 자동 인식)
1. https://render.com 로그인 (GitHub 계정)
2. **New → Blueprint** → 저장소 선택 (`render.yaml` 자동 감지)
3. 환경변수 4개 입력 후 **Apply** 클릭 → `https://moms-cooking-app.onrender.com` 완성!
*(참고: Render 무료 티어는 15분 미사용 시 슬립 모드가 걸리므로, 상시 대기하는 LiveKit 워커용으로는 Railway나 Render Starter 플랜을 권장합니다.)*
