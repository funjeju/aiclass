# 넥스트큐레이터 — 파일 트리 (메뉴 기준)

> 실제 디렉토리 구조가 아닌, 유저가 경험하는 메뉴·기능 단위로 재정렬한 파일 지도.
> `app/` = 페이지·라우트, `components/` = UI 컴포넌트, `lib/` = 비즈니스 로직·유틸

---

## 🏠 홈 (`/`)

유저가 YouTube URL을 입력하고 요약을 시작하는 진입점.

```
app/
  page.tsx                         ← 홈 페이지 (URL 입력창 + 최근 기록)

components/home/
  UrlInput.tsx                     ← YouTube URL 입력 + 요약 시작 버튼
  LoadingSteps.tsx                 ← 요약 진행 중 단계별 로딩 애니메이션
  FeatureSlideshow.tsx             ← 기능 소개 슬라이드
  RecentHistory.tsx                ← 최근 요약 기록 목록

app/api/summarize/route.ts         ← 핵심 API: URL → 자막 추출 → AI 요약 → summaries 저장
app/api/summarize-pdf/route.ts     ← PDF 업로드 → AI 요약
app/api/summarize-voice/route.ts   ← 음성 파일 STT → AI 요약
app/api/video-duration/route.ts    ← 영상 길이 조회
app/api/video-published-at/route.ts← 업로드 날짜 조회
app/api/pdf/[sessionId]/route.ts   ← PDF 원본 프록시 제공 (Storage → 클라이언트)

app/history/page.tsx               ← 전체 요약 기록 페이지

lib/transcript.ts                  ← 자막 추출 파이프라인 (SocialKit → Gemini fallback)
lib/claude.ts                      ← AI 요약·퀴즈·분석 프롬프트 모음
lib/llm-router.ts                  ← Gemini / Claude 모델 라우팅
lib/thumbnail.ts                   ← 썸네일 URL 생성
lib/pipeline-logger.ts             ← 요약 파이프라인 로그
```

---

## 📄 결과 페이지 (`/result/[sessionId]`)

요약 결과, 영상 플레이어, 퀴즈, ClassWall 진입, 저장·공유 기능 전체.

```
app/result/[sessionId]/
  page.tsx                         ← 서버 컴포넌트 (세션 데이터 fetch)
  ResultClient.tsx                 ← 클라이언트 메인: 요약 표시 + 모든 기능 연결
  opengraph-image.tsx              ← OG 이미지 자동 생성

components/player/
  YoutubePlayer.tsx                ← YouTube iframe 플레이어 + 타임스탬프 이동
  VoiceControl.tsx                 ← 음성 파일 플레이어 (voice 카테고리)

components/summary/
  SummaryShell.tsx                 ← 카테고리 감지 후 해당 요약 컴포넌트 렌더링
  EnglishSummary.tsx               ← 영어 학습 요약 UI
  LearningSummary.tsx              ← 일반 학습 요약 UI
  NewsSummary.tsx                  ← 뉴스 요약 UI
  RecipeSummary.tsx                ← 요리 요약 UI
  ReportSummary.tsx                ← 보고서·PDF 요약 UI
  SelfDevSummary.tsx               ← 자기계발 요약 UI
  StorySummary.tsx                 ← 스토리 요약 UI
  TipsSummary.tsx                  ← 팁·노하우 요약 UI
  TravelSummary.tsx                ← 여행 요약 UI
  VoiceSummary.tsx                 ← 음성 요약 UI
  SegmentedSummaryPanel.tsx        ← 구간별 요약 패널
  TimestampBadge.tsx               ← 타임스탬프 클릭 배지
  TranslateButton.tsx              ← 번역 버튼
  CopyButton.tsx                   ← 클립보드 복사 버튼
  SaveModal.tsx                    ← 폴더 저장 모달

components/quiz/
  QuizPanel.tsx                    ← 퀴즈 패널 (flashcard + 객관식)

components/video-quiz/
  VideoQuizPopup.tsx               ← 영상 재생 중 타임스탬프 퀴즈 팝업
  VideoQuizCreatorModal.tsx        ← 선생님: 영상 구간에 퀴즈 직접 등록
  VideoQuizManagerModal.tsx        ← 선생님: 등록된 퀴즈 목록 관리
  SavedVideoQuizzes.tsx            ← 마이페이지: 저장된 영상 퀴즈 목록

components/comments/
  CommentSection.tsx               ← 댓글 전체 섹션
  CommentBubble.tsx                ← 개별 댓글 말풍선
  SegmentCommentPopup.tsx          ← 영상 구간 댓글 팝업

components/pdf/
  SummaryPdfTemplate.tsx           ← PDF 다운로드 템플릿

components/ads/
  AdBanner.tsx                     ← 광고 배너
  ContextualAdBanner.tsx           ← 요약 내용 기반 맥락형 광고

app/api/quiz/route.ts              ← 퀴즈 생성 API (요약 기반)
app/api/quiz/auto-generate/route.ts← AI 퀴즈 자동생성 (quiz_sets 저장)
app/api/segment-quiz/route.ts      ← 구간별 퀴즈 생성
app/api/summarize-segments/route.ts← 구간별 요약 생성
app/api/ai-comment/route.ts        ← AI 댓글 자동 생성
app/api/comment-analysis/route.ts  ← 댓글 방향성 분석
app/api/yt-comment-summary/route.ts← 유튜브 댓글 AI 요약
app/api/reanalyze-transcript/route.ts ← 자막 재분석
app/api/review-schedule/route.ts   ← 플래시카드 복습 스케줄 저장
app/api/translate/route.ts         ← 번역 API
app/api/multi-report/route.ts      ← 멀티 영상 통합 보고서
app/api/extract-items/route.ts     ← 아이템 추출
app/api/card-image/route.tsx       ← 카드 이미지 생성

lib/videoQuiz.ts                   ← video_quizzes 타입 정의·유틸
lib/videoBookmark.ts               ← 영상 북마크 저장·조회
lib/comments.ts                    ← 댓글 타입 정의
lib/downloadPdf.ts                 ← PDF 다운로드 유틸
```

---

## 🧱 ClassWall (결과 페이지에서 진입)

수업 중 전체화면 오버레이. 메모잇 / 퀴즈카드 / 찬반투표.

```
components/classwall/
  ClassWallModal.tsx               ← 메인 모달 (좌: 영상+요약, 우: 3개 탭)
  ClassWallCard.tsx                ← 메모잇 개별 카드

components/pinboard/
  FlashcardTab.tsx                 ← 퀴즈카드 탭 (quiz_sets + video_quizzes 병합)

lib/voteSession.ts                 ← 찬반투표 세션 활성화·구독 유틸

app/api/pin/generate/route.ts      ← PIN 번호 발급 (선생님)
app/api/pin/join/route.ts          ← PIN 검증 + classCode 반환 (학생)
```

---

## 🏫 클래스룸 (`/classroom`)

선생님 수업 관리, 학생 가입·활동 추적, 폴더 배포.

```
app/classroom/
  [classCode]/page.tsx             ← 클래스 메인 페이지 (선생님/학생 역할 분기)
  join/page.tsx                    ← 학생 클래스 가입 페이지
  login/page.tsx                   ← 학생 로그인 (핀번호·계정)
  setup/page.tsx                   ← 선생님 클래스 초기 설정

components/classroom/
  QuizDashboard.tsx                ← 퀴즈 현황 대시보드 (학생별 정답률)
  QuizHeatmap.tsx                  ← 퀴즈 히트맵 시각화
  DocentLogPanel.tsx               ← AI 도슨트 활동 로그
  ReviewBanner.tsx                 ← 복습 알림 배너
  SchoolSearchInput.tsx            ← 학교 검색 자동완성 입력

app/api/classroom/
  create/route.ts                  ← 클래스 생성
  enroll/route.ts                  ← 학생 가입 + custom claim 설정
  distribute/route.ts              ← 폴더 클래스에 배포
  recall/route.ts                  ← 배포된 폴더 회수
  distributed-folders/route.ts     ← 학생: 배포된 폴더 목록 조회
  distributed-videos/route.ts      ← 학생: 폴더 내 영상 목록
  activity/route.ts                ← 학생 활동 로그 저장
  quiz-dashboard/route.ts          ← 퀴즈 대시보드 데이터
  help-request/route.ts            ← 학생 도움 요청
  lookup-student/route.ts          ← 학생 정보 조회
  student-bookmarks/route.ts       ← 학생 북마크 조회
  teachers/route.ts                ← 선생님 목록 조회
  schools/route.ts                 ← 학교 목록
  school-search/route.ts           ← 학교 검색
  reset-password/route.ts          ← 학생 비밀번호 초기화
  cleanup-inherited/route.ts       ← 상속 폴더 정리

lib/classroom.ts                   ← 클래스룸 유틸 함수
lib/docentLog.ts                   ← AI 도슨트 로그 유틸
```

---

## 🌐 스퀘어 (`/square`)

공개 요약 피드. 다른 유저의 요약을 탐색·발견.

```
app/square/
  page.tsx                         ← 스퀘어 페이지
  layout.tsx                       ← 레이아웃
  SquareClient.tsx                 ← 피드 클라이언트 (무한스크롤, 필터)

components/square/
  MagazineCard.tsx                 ← 스퀘어 카드 UI

app/api/search/route.ts            ← 요약 검색 API
app/api/embed/route.ts             ← 벡터 임베딩 생성
app/api/embed-query/route.ts       ← 임베딩 기반 유사도 검색
app/api/nlp-search/ (lib)
lib/nlp-search.ts                  ← NLP 검색 유틸
```

---

## 📰 매거진 (`/magazine`)

AI가 자동 수집·요약해서 발행하는 큐레이션 매거진.

```
app/magazine/
  page.tsx                         ← 매거진 목록
  MagazineListClient.tsx           ← 매거진 리스트 클라이언트
  [slug]/page.tsx                  ← 개별 매거진 포스트
  [slug]/MagazinePostClient.tsx    ← 포스트 클라이언트
  topic/[cluster]/page.tsx         ← 토픽별 매거진

app/api/magazine/
  posts/route.ts                   ← 포스트 목록·조회
  comments/route.ts                ← 매거진 댓글

app/api/cron/
  ai-scout/route.ts                ← 인기 YouTube 영상 자동 발굴
  ai-summarize/route.ts            ← 발굴 영상 자동 요약
  ai-evaluate/route.ts             ← 요약 품질 평가·필터링
  auto-collect/route.ts            ← 자동 수집 파이프라인
  generate-post/route.ts           ← 매거진 포스트 자동 생성

lib/magazine.ts                    ← 매거진 클라이언트 유틸
lib/magazine-server.ts             ← 매거진 서버 사이드 유틸
lib/ai-curator.ts                  ← AI 큐레이터 로직
```

---

## 👤 마이페이지 (`/mypage`)

저장된 요약·북마크·블로그 초안·숏폼·여행 위시리스트 관리.

```
app/mypage/
  page.tsx                         ← 마이페이지 (탭 메뉴)
  layout.tsx                       ← 레이아웃

components/bookmarks/
  SavedBookmarks.tsx               ← 타임스탬프 북마크 목록

components/blog/
  BlogDraftModal.tsx               ← 블로그 초안 생성·편집 모달
  SavedBlogDrafts.tsx              ← 저장된 블로그 초안 목록

components/shorts/
  ShortsScriptModal.tsx            ← 숏폼 스크립트 생성 모달
  SavedShortsScripts.tsx           ← 저장된 스크립트 목록

components/worksheet/
  WorksheetPanel.tsx               ← 영어 워크시트 생성 패널
  SavedWorksheets.tsx              ← 저장된 워크시트 목록

components/travel/
  TravelWishlist.tsx               ← 여행 위시리스트
  WishSpotModal.tsx                ← 스팟 등록 모달
  ItineraryWizardModal.tsx         ← AI 여행 일정 생성 위저드
  ItineraryDiary.tsx               ← 일정 다이어리 뷰
  SavedItineraries.tsx             ← 저장된 일정 목록

components/video-quiz/
  SavedVideoQuizzes.tsx            ← 저장된 영상 퀴즈 목록

app/api/blog-draft/route.ts        ← 블로그 초안 저장·조회
app/api/shorts-script/route.ts     ← 숏폼 스크립트 생성
app/api/worksheet/route.ts         ← 워크시트 생성
app/api/travel-itinerary/route.ts  ← AI 여행 일정 생성
app/api/parse-travel-memo/route.ts ← 여행 메모 파싱
app/api/place-search/route.ts      ← 장소 검색
app/api/place-map/route.ts         ← 지도 API
app/api/report/page.tsx            ← 멀티 영상 보고서 페이지

lib/blogDraft.ts                   ← 블로그 초안 유틸
lib/shortsScript.ts                ← 숏폼 스크립트 유틸
lib/travel.ts                      ← 여행 데이터 유틸
lib/travelItinerary.ts             ← 여행 일정 유틸
lib/jeju-spots.ts                  ← 제주 스팟 데이터
```

---

## 💬 AI 채팅 (결과 페이지 플로팅 버튼)

요약 내용 기반 AI 도슨트와 대화.

```
components/chat/
  FloatingChat.tsx                 ← 플로팅 채팅 버튼
  FloatingChatWindow.tsx           ← 채팅 창 UI
  DocentChat.tsx                   ← AI 도슨트 채팅 컴포넌트

app/api/chat/route.ts              ← 채팅 API (컨텍스트 기반 응답)
app/api/docent-chat/route.ts       ← 도슨트 모드 채팅 API
```

---

## 🎉 시청파티 (`/room/[roomId]`)

여러 명이 함께 같은 영상을 실시간 동기화해서 시청.

```
app/room/[roomId]/
  page.tsx                         ← 방 페이지
  RoomClient.tsx                   ← 실시간 시청 클라이언트

components/room/
  CreateRoomModal.tsx              ← 방 생성 모달

lib/room.ts                        ← 시청파티 Firestore 유틸
```

---

## ✉️ DM (`/messages`)

유저 간 1:1 다이렉트 메시지.

```
app/messages/
  page.tsx                         ← 대화 목록
  [cid]/page.tsx                   ← 개별 채팅방

components/messages/
  MessagesModal.tsx                ← 메시지 모달
```

---

## 👤 프로필 (`/profile/[userId]`)

공개 프로필 페이지. 유저가 공개한 요약 목록.

```
app/profile/[userId]/
  page.tsx                         ← 프로필 페이지

components/profile/
  AvatarUploadModal.tsx            ← 아바타 이미지 업로드

lib/avatar.ts                      ← 아바타 유틸
lib/user.ts                        ← 유저 데이터 유틸
```

---

## 🔗 공유 (`/share/[shareId]`)

폴더 또는 요약을 링크로 공유.

```
app/share/
  page.tsx                         ← 공유 목록
  [shareId]/page.tsx               ← 공유된 폴더·요약 뷰
```

---

## 📖 가이드 (`/guide`)

기능별 사용법 안내 페이지.

```
app/guide/
  page.tsx                         ← 가이드 홈
  layout.tsx                       ← 가이드 레이아웃
  blog/page.tsx                    ← 블로그 기능 가이드
  classroom/page.tsx               ← 클래스룸 가이드
  import/page.tsx                  ← 가져오기 가이드
  pricing/page.tsx                 ← 요금제 안내
  search/page.tsx                  ← 검색 가이드
  shorts/page.tsx                  ← 숏폼 가이드
  square/page.tsx                  ← 스퀘어 가이드
  summary/english/page.tsx         ← 영어 요약 가이드
  summary/news/page.tsx            ← 뉴스 요약 가이드
  summary/recipe/page.tsx          ← 요리 요약 가이드
  summary/travel/page.tsx          ← 여행 요약 가이드

components/guide/
  GuideNav.tsx                     ← 가이드 사이드 네비게이션
```

---

## 🛠 어드민 (`/admin`)

관리자 전용. 요약 목록 관리, 사용자 조회, 통계, 큐레이션.

```
app/admin/
  page.tsx                         ← 어드민 페이지

components/admin/
  AnalyticsTab.tsx                 ← 통계 탭
  CurationTab.tsx                  ← 큐레이션 관리 탭

app/api/admin/
  analytics/route.ts               ← 사용 통계 데이터
  curation/route.ts                ← 큐레이션 승인·거부
  delete/route.ts                  ← 요약 삭제
  square/route.ts                  ← 스퀘어 게시물 관리
  stats/route.ts                   ← 전체 통계
  summaries/route.ts               ← 요약 목록 조회
  users/route.ts                   ← 유저 목록 조회

lib/admin.ts                       ← 어드민 유틸
```

---

## 🔌 크롬 확장프로그램

YouTube 영상 페이지에 "쏙튜브 저장" 버튼 주입.

```
chrome-extension/
  manifest.json                    ← 확장프로그램 설정 (Manifest v3)
  background.js                    ← 서비스 워커
  content-youtube.js               ← YouTube 페이지 버튼 주입
  content-ssoktube.js              ← 사이트 내 연동
  injected.js                      ← Firebase IndexedDB 토큰 읽기
  popup.html / popup.js            ← 확장 팝업 UI

app/api/extension/save/route.ts    ← 확장에서 저장 요청 처리 (Bearer 토큰 검증)
app/extension-auth/page.tsx        ← 확장 인증 연동 페이지
```

---

## ⚙️ 공통 인프라

```
# 인증 / 글로벌 상태
providers/
  AuthProvider.tsx                 ← Firebase Auth 전역 컨텍스트
  ChatProvider.tsx                 ← 채팅 전역 컨텍스트

components/auth/
  AuthModal.tsx                    ← 로그인·회원가입·핀번호 로그인 모달
  ClientRoot.tsx                   ← 클라이언트 루트 래퍼
  ProfileSetupModal.tsx            ← 최초 프로필 설정 모달

components/common/
  Header.tsx                       ← 전체 헤더 + 네비게이션
  ContactModal.tsx                 ← 문의 모달
  SpeakerButton.tsx                ← TTS 버튼
  ThemeProvider.tsx                ← 다크/라이트 테마

# Firebase
lib/firebase.ts                    ← Firebase 클라이언트 초기화 (auth, db, storage)
lib/firebase-admin.ts              ← Firebase Admin SDK (서버 전용)
lib/firestore-rest.ts              ← Firestore REST API 직접 호출 유틸

# 핵심 비즈니스 로직
lib/db.ts                          ← Firestore CRUD 공통 함수
lib/claude.ts                      ← AI 프롬프트 모음 (요약·퀴즈·분석)
lib/transcript.ts                  ← 자막 추출 파이프라인
lib/llm-router.ts                  ← LLM 모델 라우팅
lib/pricing.ts                     ← 요금제 제한 로직
lib/voteSession.ts                 ← 찬반투표 세션 관리

# 기타 유틸
lib/youtube-comments.ts            ← YouTube 댓글 수집
lib/formatDate.ts                  ← 날짜 포맷
lib/utils.ts                       ← 공통 유틸

# 타입 정의
types/summary.ts                   ← SummaryData, QuizData, QuizQuestion 등 전체 타입

# 설정
app/layout.tsx                     ← 루트 레이아웃
app/manifest.ts                    ← PWA 매니페스트
app/robots.ts                      ← robots.txt
app/sitemap.ts                     ← sitemap.xml
firestore.rules                    ← Firestore 보안 규칙
next.config.ts                     ← Next.js 설정

# shadcn/ui 기본 컴포넌트
components/ui/
  badge / button / card / checkbox / input /
  progress / separator / skeleton / table / tooltip
```

---

## 📊 Firestore 컬렉션 ↔ 기능 매핑

| 컬렉션 | 관련 기능 |
|--------|-----------|
| `summaries` | 요약 캐시 (sessionId 키) |
| `saved_summaries` | 마이페이지 저장, 스퀘어, ClassWall |
| `quiz_sets` | AI 퀴즈 자동생성, 플래시카드 |
| `video_quizzes` | 영상 팝업 퀴즈, ClassWall 퀴즈카드 |
| `review_schedule` | 플래시카드 복습 스케줄 |
| `comments` | 메모잇 카드, 찬반 의견, 세그먼트 댓글 |
| `vote_sessions` | ClassWall 찬반투표 세션 상태 |
| `pin_sessions` | PIN 로그인 세션 |
| `classes` | 클래스룸 정보 |
| `users` | 유저 프로필, 역할(teacher/student/pinUser) |
| `folders` | 마이페이지 폴더, 클래스룸 배포 |
| `video_bookmarks` | 타임스탬프 북마크 |
| `saved_worksheets` | 영어 워크시트 |
| `blog_drafts` | 블로그 초안 |
| `shorts_scripts` | 숏폼 스크립트 |
| `travel_regions / spots / itineraries` | 여행 기능 |
| `watch_rooms` | 시청파티 |
| `conversations / messages` | DM |
| `friendships / friend_requests` | 팔로우·친구 관계 |
| `shared_folders` | 링크 공유 |
| `likes` | 좋아요 |
| `activity_logs` | 학생 수업 활동 로그 |
