# 넥스트큐레이터 — 기능 명세

구현 완료된 기능을 도메인 단위로 정리. 각 기능의 핵심 파일과 작동 방식 기록.

---

## 1. 핵심 — 영상 요약

### AI 요약 생성
- **진입**: 유저가 YouTube URL 입력 → `app/api/summarize/route.ts`
- **자막 추출**: SocialKit → 실패 시 Gemini fallback (`lib/transcript.ts`)
- **카테고리 감지 + 요약**: `lib/claude.ts` — 영상 성격(recipe/english/learning/news 등 10종)을 AI가 판단해 해당 포맷으로 구조화
- **결과 저장**: `summaries/{sessionId}` (캐시), 저장 시 `saved_summaries/{docId}`
- **결과 표시**: `app/result/[sessionId]/ResultClient.tsx` + `components/summary/SummaryShell.tsx`

### 카테고리별 요약 포맷
`types/summary.ts`에 타입 정의. 10가지 카테고리 각각 별도 인터페이스.

| 카테고리 | 주요 필드 |
|----------|-----------|
| recipe | 재료·단계·팁·난이도 |
| english | 표현·단어·패턴·문화 맥락 |
| learning | 개념·핵심 포인트·예시 |
| news | 헤드라인·5W1H·배경·시사점 |
| selfdev | 핵심 메시지·인사이트·체크리스트·명언 |
| travel | 장소·루트·실용 정보·주의사항 |
| story | 캐릭터·타임라인·결말 |
| tips | 팁 목록·도구·TOP3 |
| voice | 제목·전사·액션아이템 (STT 기반) |
| report | 목차·섹션별 본문·결론 (PDF 기반) |

---

## 2. 영상 퀴즈 시스템

### 자동 퀴즈 생성
- **API**: `app/api/quiz/auto-generate/route.ts` — 영상 요약 데이터를 기반으로 claude가 퀴즈 생성
- **저장**: `quiz_sets/{videoId or sessionId}` — 같은 영상 재방문 시 캐시 재사용
- **프롬프트**: `lib/claude.ts` — 대상 학년·과목 먼저 파악 후 과목 특성에 맞는 문제 유형 출제 (교사 관점 질문 금지)

### 영상 팝업 퀴즈 (video_quizzes)
- **저장**: `video_quizzes/{quizId}` — 선생님이 영상 플레이어에서 직접 등록
- **표시**: 영상 재생 중 해당 타임스탬프 도달 시 팝업
- **연동**: `ResultClient.tsx`에서 `quiz_sets`의 multiple_choice + timestamp 항목도 VideoQuiz 포맷으로 변환해 병합

### 플래시카드 (`components/pinboard/FlashcardTab.tsx`)
- **데이터 우선순위**: quiz_sets(AI 생성) > 영상 요약 파생 / video_quizzes 항상 추가(중복 제외)
- **학습 흐름**: 그리드 선택 → 플립카드 → 완전이해/알쏭달쏭/전혀모름 3단계 평가
- **복습 스케줄**: 평가 결과 → `review_schedule` 컬렉션에 저장 (망각곡선 기반 복습 일정)

---

## 3. ClassWall — 수업용 실시간 인터랙션

수업 중 선생님과 학생이 함께 사용하는 전체화면 오버레이. 결과 페이지에서 선생님이 ClassWall 버튼 클릭 시 진입.

### 구조
```
ClassWallModal (전체화면)
├── 좌측 40%: YouTube iframe + 요약/자막 탭
└── 우측 60%: 메모잇 / 퀴즈카드 / 찬반투표 탭
```

### 핵심 파일
| 파일 | 역할 |
|------|------|
| `components/classwall/ClassWallModal.tsx` | 메인 모달 — 전체 레이아웃 + 3개 탭 제어 |
| `components/classwall/ClassWallCard.tsx` | 메모잇 개별 카드 |
| `lib/voteSession.ts` | 찬반투표 세션 관리 유틸 |

### 메모잇 탭
- 학생이 카드 작성(색상·아이콘 선택, 타임스탬프 첨부) → `comments` 컬렉션 저장
- 선생님은 카드를 공지(pinned)로 고정 가능
- 타임스탬프 클릭 → iframe postMessage로 YouTube `seekTo` 호출

### 퀴즈카드 탭
- `FlashcardTab` 컴포넌트 내장
- 선생님 전용: AI 퀴즈 자동생성 버튼 + 재생성 버튼 (`QuizCardGenerator`)
- isDebate 모드(토론 수업)이면 퀴즈카드 탭 자동 숨김 — `saved_summaries` onSnapshot 실시간 감지

### 찬반투표 탭
- 선생님: 주제 입력 → 투표 시작/종료 → 실시간 도넛 차트 + 의견별 목록
- 학생: 찬성/반대/중립 선택 + 한 줄 의견 → 결과 즉시 반영
- 저장: `vote_sessions/{sessionId}` (세션 상태), `comments` (개별 투표 + 의견)

---

## 4. 학생 접속 — PIN 로그인

선생님이 발급한 6자리 PIN으로 학생이 별도 회원가입 없이 수업 참여.

- **진입**: AuthModal 학생 로그인 → "핀번호로 로그인" 버튼 → 모달 내 pin → pin_name 뷰 전환
- **검증**: `app/api/pin/join/route.ts` — `pin_sessions` 컬렉션 조회 → classCode 반환
- **인증**: `signInAnonymously` → `users/{uid}` 문서 생성 (isPinUser:true, role:student, classCode)
- **수정 파일**: `components/auth/AuthModal.tsx`, `app/api/pin/join/route.ts`

---

## 5. 자막 추출 파이프라인

```
YouTube URL
  → SocialKit (1순위 — 자막 직접 추출)
  → Gemini (fallback — 영상 직접 분석)
```
- **구현**: `lib/transcript.ts`
- **번역**: 영어 자막 → 한국어 번역 후 `transcriptOriginal`에 원문 보존
- **결과 페이지 자막 탭**: 한/영 토글 지원

---

## 6. 크롬 확장프로그램

YouTube 영상 페이지에 "쏙튜브 저장" 버튼 주입.

- **폴더**: `chrome-extension/` (manifest v3)
- **동작**: content-youtube.js가 버튼 주입 → 클릭 시 `/api/summarize` → `/api/extension/save` 자동 저장
- **인증**: injected.js가 Firebase IndexedDB에서 토큰 직접 읽음
- **상태**: 구현 완료, 웹스토어 배포 대기 (아이콘 제작 필요 — TODO.md 참고)

---

## 7. 인프라 / 공통

### Firestore 컬렉션 목록
| 컬렉션 | 용도 |
|--------|------|
| summaries | 요약 캐시 (sessionId 키) |
| saved_summaries | 유저 저장 요약 |
| quiz_sets | AI 생성 퀴즈 (videoId/sessionId 키) |
| video_quizzes | 선생님 수동 등록 영상 팝업 퀴즈 |
| comments | 메모잇 카드 + 찬반 의견 |
| vote_sessions | 찬반투표 세션 상태 |
| pin_sessions | PIN 로그인 세션 |
| review_schedule | 학생 플래시카드 복습 스케줄 |
| classes | 클래스 정보 (classCode 키) |
| users | 유저 프로필 |
| folders / saved_worksheets / video_bookmarks 등 | 개인 자료 관리 |

### 보안 규칙
`firestore.rules` — 컬렉션별 read/write 권한 정의. 익명 학생(PIN 로그인)은 수업 관련 컬렉션(comments, vote_sessions, quiz_sets 등) 접근 허용.

### 요금제
`lib/pricing.ts` — canSummarize(), canCreateFolder() 등. 현재 PRICING_ENABLED=false (전체 무제한). 결제 API 연동 후 활성화 예정.
