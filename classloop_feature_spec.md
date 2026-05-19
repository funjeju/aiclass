# ClassLoop — 4대 핵심 모듈 기능 명세서

> 버전: v1.0 | 작성일: 2025-05
> 다했니 · 패들렛 · 클래스카드 · 띵커벨 + 퀴즐렛의 핵심 기능 분석 기반
> 1단계 구현 대상: 과제관리 / 협업보드 / 암기학습 / 퀴즈게임

---

## 목차

- [공통 인프라](#0-공통-인프라)
- [모듈 1: 과제 관리 (TRACK)](#1-모듈-과제-관리-track)
- [모듈 2: 협업 보드 (EXPRESS)](#2-모듈-협업-보드-express)
- [모듈 3: 암기 학습 (LEARN)](#3-모듈-암기-학습-learn)
- [모듈 4: 퀴즈 게임 (ENGAGE)](#4-모듈-퀴즈게임-engage)
- [공유 데이터 스키마](#공유-데이터-스키마)
- [구현 우선순위](#구현-우선순위)

---

## 0. 공통 인프라

### 0-1. 역할 구분

| 역할 | 설명 | 권한 |
|------|------|------|
| `teacher` | 교사 (학교 인증) | 전체 기능 |
| `student` | 학생 (PIN/초대코드 로그인) | 제출·참여·학습 |
| `parent` | 학부모 (선택적) | 자녀 현황 조회만 |
| `admin` | 관리자 | 전체 |

### 0-2. 인증 방식

- **교사**: 이메일/구글 소셜 로그인 → 학교 인증
- **학생**: 교사가 제공한 6자리 초대코드 입력 → 이름+번호 입력 → 즉시 사용
  - 복잡한 회원가입 없음 (다했니 방식)
  - 선택적으로 구글 계정 연결 가능
- **학부모**: 교사가 발송한 링크로 자녀 현황 조회 (읽기 전용)

### 0-3. 공유 컨텍스트 (shared_context)

```
shared_context/{classCode} {
  classCode: string         // 6자리 코드 (교사가 공유)
  className: string         // "3학년 2반"
  teacherId: string
  teacherName: string
  school: string
  grade: number
  classNumber: number
  subject: string           // 주 과목
  year: number
  semester: 1 | 2
  students: [               // 학생 명단
    {
      id: string
      name: string
      number: number        // 출석번호
      groupId?: string      // 모둠
    }
  ]
  settings: {
    rewardSystem: boolean   // 포인트/쿠키 사용 여부
    parentNotification: boolean
    anonymousBoard: boolean // 보드 익명 허용
  }
  createdAt: Timestamp
}
```

### 0-4. 포인트/보상 시스템 (선택적)

- 교사가 활성화/비활성화 선택 가능
- 포인트 지급 항목: 과제 제출, 퀴즈 참여, 보드 포스팅, 암기 완료
- 교사가 포인트 가중치 직접 설정
- 학생은 적립된 포인트 현황 앱에서 확인
- 물물교환·특권으로 사용 (교사가 직접 설정)

---

## 1. 모듈: 과제 관리 (TRACK)

> **목표**: 선생님이 하루 30~60분 쓰던 숙제 수거·검사·피드백 시간을 5분으로

### 1-1. 핵심 기능 목록

#### 📋 과제 배포

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 과제 유형 선택 | 텍스트 입력 / 사진 업로드 / 파일 첨부 / URL 제출 / 설문 형식 | P0 |
| 마감일·시간 설정 | 날짜+시간 지정, "오늘 자정" 단축 버튼 | P0 |
| 대상 지정 | 전체 / 모둠 / 특정 학생 선택 | P0 |
| 과제 설명 | 텍스트 + 이미지 첨부 가능 | P0 |
| 과제 템플릿 저장 | 자주 쓰는 과제 형식 저장·불러오기 | P1 |
| 배포 예약 | 나중에 자동 발송 (예: 내일 오전 7시) | P1 |
| 반복 과제 | 매주 특정 요일 자동 배포 | P2 |

#### 🔴 실시간 현황 대시보드

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 컬러코드 현황 | 주황(미제출) / 분홍(제출) / 회색(검사완료) | P0 |
| 학생별 카드 뷰 | 학급 전체를 한 화면에, 이름+상태 표시 | P0 |
| 실시간 갱신 | 학생 제출 시 즉시 색상 변경 (Firestore 실시간) | P0 |
| 제출율 요약 | "25/28명 제출 (89%)" 상단 고정 표시 | P0 |
| 미제출 필터 | 미제출 학생만 따로 보기 | P0 |
| 과거 과제 기록 | 날짜별로 이전 과제 현황 조회 | P1 |
| 제출률 추이 그래프 | 주간/월간 제출률 변화 시각화 | P2 |

#### 🔔 알림 시스템

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 즉시 푸시 알림 | 버튼 하나로 미제출 학생 전체에게 알림 발송 | P0 |
| 개별 알림 | 특정 학생만 선택해서 알림 발송 | P0 |
| 학부모 알림 분리 | 학생 앱 알림 / 학부모 문자 별도 선택 | P0 |
| 마감 D-1 자동 알림 | 마감 하루 전 자동 발송 (교사가 활성화 선택) | P1 |
| 마감 당일 자동 알림 | 마감 2시간 전 미제출자 자동 알림 | P1 |
| 알림 이력 조회 | 언제 누구에게 알림을 보냈는지 기록 | P2 |

#### ✏️ 피드백 시스템

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 텍스트 피드백 | 학생 제출물에 교사 코멘트 작성 | P0 |
| 스탬프 피드백 | 참 잘했어요 / 노력해요 / 확인 등 빠른 스탬프 | P0 |
| 피드백 저장 | 모든 피드백이 학생별로 누적 저장 | P0 |
| 피드백 알림 | 학생에게 피드백 작성 알림 발송 | P0 |
| 피드백 템플릿 | 자주 쓰는 코멘트 저장·불러오기 | P1 |
| 피드백 내보내기 | 학생별 피드백 이력 CSV/PDF 다운로드 | P1 |
| 과세특 데이터 연동 | 피드백 내용 → 과세특 작성용 데이터풀 자동 누적 | P2 |

#### 📢 알림장 기능

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 공지 작성 | 텍스트 + 이미지/파일 첨부 | P0 |
| 읽음 확인 | 학생/학부모 확인 여부 표시 | P0 |
| 확인 요청 버튼 | 미확인자에게 알림 재발송 | P0 |
| 중요 공지 고정 | 상단 고정 공지 설정 | P1 |
| 공지 카테고리 | 수업/행사/준비물/기타 분류 | P1 |
| 가정통신문 | 서명 수집 기능 (학부모 확인 후 서명) | P1 |

#### 🏆 보상 시스템 (선택적)

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 포인트 자동 지급 | 과제 제출 시 설정된 포인트 자동 적립 | P1 |
| 보너스 포인트 | 교사가 수동으로 특정 학생에게 추가 지급 | P1 |
| 포인트 차감 | 벌점 기능 (선택적) | P2 |
| 교환 상점 | 포인트로 교사가 설정한 보상 교환 | P2 |
| 학급 랭킹 | 포인트 기준 학급 순위 (익명 선택 가능) | P2 |

### 1-2. 화면 구성

```
/track
├── /track/home              ← 과제 현황 대시보드 (메인)
├── /track/create            ← 새 과제 만들기
├── /track/[taskId]          ← 과제 상세 + 제출 현황
├── /track/[taskId]/review   ← 제출물 검토 + 피드백
├── /track/notice            ← 알림장
├── /track/notice/create     ← 공지 작성
└── /track/students          ← 학생 관리 (포인트 현황)
```

### 1-3. Firestore 스키마

```
# 과제
tasks/{taskId} {
  classCode: string
  teacherId: string
  title: string
  description: string
  type: 'text' | 'photo' | 'file' | 'url' | 'survey'
  dueDate: Timestamp
  targetStudents: 'all' | string[]  // 특정 학생 ID 배열
  attachments: string[]             // Storage URL
  maxScore?: number
  rewardPoints?: number
  status: 'draft' | 'published' | 'closed'
  createdAt: Timestamp
}

# 제출물
submissions/{submissionId} {
  taskId: string
  classCode: string
  studentId: string
  studentName: string
  studentNumber: number
  content: string           // 텍스트 답변
  attachments: string[]     // 업로드 파일 URL
  url?: string              // URL 제출
  status: 'submitted' | 'reviewed'
  feedback?: {
    text: string
    stamp?: 'great' | 'good' | 'try_harder' | 'checked'
    score?: number
    createdAt: Timestamp
  }
  submittedAt: Timestamp
  rewardGiven: boolean
}

# 공지
notices/{noticeId} {
  classCode: string
  teacherId: string
  title: string
  content: string
  attachments: string[]
  isPinned: boolean
  category: 'class' | 'event' | 'supplies' | 'etc'
  requiresConfirmation: boolean
  confirmedBy: string[]     // 확인한 학생/학부모 ID
  createdAt: Timestamp
}

# 학생 포인트
student_points/{classCode_studentId} {
  classCode: string
  studentId: string
  totalPoints: number
  history: [
    { reason: string, points: number, date: Timestamp }
  ]
}
```

### 1-4. API 엔드포인트

```
POST   /api/track/tasks                    # 과제 생성
GET    /api/track/tasks?classCode=         # 과제 목록
GET    /api/track/tasks/:taskId            # 과제 상세
PATCH  /api/track/tasks/:taskId            # 과제 수정
DELETE /api/track/tasks/:taskId            # 과제 삭제

POST   /api/track/tasks/:taskId/submit     # 제출
GET    /api/track/tasks/:taskId/submissions # 제출 목록
PATCH  /api/track/submissions/:id/feedback # 피드백 작성

POST   /api/track/notify                   # 알림 발송
  body: { taskId, targets: 'unsubmitted'|'all'|string[], type: 'student'|'parent'|'both' }

POST   /api/track/notices                  # 공지 작성
GET    /api/track/notices?classCode=       # 공지 목록
POST   /api/track/notices/:id/confirm      # 공지 확인

GET    /api/track/dashboard?classCode=     # 대시보드 데이터
  응답: { tasks, submissionStats, recentNotices, pendingFeedback }
```

### 1-5. 컴포넌트 구조

```
components/track/
├── TaskDashboard.tsx          # 메인 현황 뷰
│   ├── SubmissionGrid.tsx     # 학생별 컬러 카드 그리드
│   ├── SubmissionCard.tsx     # 개별 학생 카드 (컬러코드)
│   └── TaskSummaryBar.tsx     # 제출율 요약 바
│
├── TaskCreateForm.tsx         # 과제 생성 폼
│   ├── TaskTypeSelector.tsx   # 과제 유형 선택
│   ├── StudentTargetPicker.tsx # 대상 학생 선택
│   └── RewardPointInput.tsx   # 포인트 설정
│
├── SubmissionReview.tsx       # 제출물 검토
│   ├── SubmissionViewer.tsx   # 제출물 표시
│   ├── FeedbackPanel.tsx      # 피드백 작성
│   └── StampPicker.tsx        # 스탬프 선택
│
├── NotificationButton.tsx     # 알림 발송 버튼
├── NoticeBoard.tsx            # 알림장
├── NoticeCreateForm.tsx       # 공지 작성
└── StudentPointsView.tsx      # 포인트 현황
```

---

## 2. 모듈: 협업 보드 (EXPRESS)

> **목표**: 수업 중 학생들의 생각을 실시간으로 수집·공유하는 공간. 패들렛의 단점(피드 흘러내림, 과제 추적 불가)을 해결

### 2-1. 핵심 기능 목록

#### 🎨 보드 레이아웃

| 레이아웃 | 설명 | 우선순위 |
|----------|------|----------|
| 담벼락 (Wall) | 벽돌 형식, 카드 자유 배치. 기본 레이아웃 | P0 |
| 그리드 (Grid) | 동일 크기 격자. 학생별 칸 고정 | P0 |
| 스트림 (Stream) | 시간순 피드. 토론/의견 수집에 적합 | P0 |
| 캔버스 (Canvas) | 자유 배치 + 드로잉. 마인드맵·그림 활동 | P1 |
| 모둠 분리 | 모둠별 영역 자동 구분 (모둠 수 설정) | P1 |
| 타임라인 | 시간 축 기반. 역사·순서 정리에 적합 | P2 |

#### 📝 포스트 (카드) 기능

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 텍스트 작성 | 기본 텍스트 입력 + 서식 (굵기/색상) | P0 |
| 이미지 업로드 | 사진 찍기 + 갤러리 선택 | P0 |
| 링크 첨부 | URL 임베드 (YouTube, 웹페이지 프리뷰) | P0 |
| 파일 첨부 | PDF, 문서 업로드 | P1 |
| 음성 녹음 | 마이크로 녹음 후 첨부 | P1 |
| 그리기 | 카드 위에 직접 그림 그리기 | P1 |
| 작성자 표시 | 카드에 학생 이름 표시 (선생님 설정) | P0 |
| 카드 색상 | 배경 색상 커스텀 | P1 |

#### 👍 반응 & 상호작용

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 댓글 | 카드에 댓글 달기 (학생 간 피드백) | P0 |
| 이모지 반응 | 👍 ❤️ 💡 등 반응 표시 | P0 |
| 투표 | 카드에 찬성/반대 투표 | P1 |
| 좋아요 순 정렬 | 반응 많은 카드 상단 정렬 | P1 |
| 자기점검 반응 | ✅ 이해 / ⚠️ 혼동 / ❌ 모름 (수업 중 이해도 체크) | P1 |

#### 🔐 교사 관리 기능

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 승인 게이트 | 학생 게시물 교사 확인 후 공개 | P0 |
| 게시물 삭제/숨기기 | 부적절 콘텐츠 즉시 처리 | P0 |
| AI 콘텐츠 안전망 | 부적절 키워드 자동 감지 + 교사 알림 | P1 |
| 교사 하이라이트 | 우수 작품 별표 표시 + 전체 공유 | P1 |
| 익명 설정 | 전체 익명 / 학생 간 익명 / 공개 선택 | P0 |
| 잠금 | 특정 시간 이후 새 게시물 막기 | P1 |
| 게시물 이동 | 교사가 카드 위치 변경 | P1 |

#### 📤 내보내기 & 저장

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| PDF 다운로드 | 보드 전체를 PDF로 저장 | P0 |
| 이미지 저장 | PNG로 스크린샷 저장 | P0 |
| 링크 공유 | 비로그인 열람 가능한 공유 링크 | P1 |
| 포트폴리오 저장 | 수업별 보드를 포트폴리오로 자동 아카이브 | P1 |
| 학생별 카드 추출 | 특정 학생의 카드만 따로 저장 | P2 |

#### 🏫 수업 활용 특화

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 활동 타이머 연동 | 보드 활동에 제한 시간 설정 | P1 |
| 발표 모드 | 카드를 하나씩 크게 보여주는 발표 화면 | P1 |
| 학생별 필터 | 특정 학생 카드만 보기 | P0 |
| 모둠별 필터 | 특정 모둠 영역만 보기 | P1 |
| 실시간 인원 표시 | 현재 보드에 접속 중인 학생 수 | P1 |

### 2-2. 화면 구성

```
/board
├── /board/home              ← 내 보드 목록
├── /board/create            ← 새 보드 만들기 (레이아웃 선택)
├── /board/[boardId]         ← 보드 메인 (학생·교사 공용)
│   ├── ?view=teacher        ← 교사 관리 모드
│   └── ?view=student        ← 학생 참여 모드
├── /board/[boardId]/review  ← 결과 검토 + 내보내기
└── /board/join/[code]       ← 코드로 보드 입장 (학생)
```

### 2-3. Firestore 스키마

```
# 보드
boards/{boardId} {
  classCode: string
  teacherId: string
  title: string
  description?: string
  layout: 'wall' | 'grid' | 'stream' | 'canvas' | 'timeline'
  groups?: [               # 모둠 설정
    { id: string, name: string, color: string }
  ]
  settings: {
    requireApproval: boolean
    allowAnonymous: boolean
    allowComments: boolean
    allowReactions: boolean
    showAuthor: boolean
    isLocked: boolean
    contentSafety: boolean
  }
  accessCode: string        # 6자리 참여 코드
  shareLink?: string
  status: 'active' | 'locked' | 'archived'
  activityTimer?: {
    duration: number        # 초 단위
    startedAt?: Timestamp
  }
  createdAt: Timestamp
}

# 포스트(카드)
board_posts/{postId} {
  boardId: string
  classCode: string
  studentId: string
  studentName: string
  studentNumber: number
  groupId?: string
  content: {
    text?: string
    imageUrls?: string[]
    linkUrl?: string
    linkPreview?: { title, description, thumbnail }
    audioUrl?: string
    drawingUrl?: string
  }
  position?: { x: number, y: number }  # 캔버스 모드
  backgroundColor?: string
  status: 'pending' | 'approved' | 'hidden'
  isHighlighted: boolean
  reactions: { [emoji: string]: string[] }  # emoji → [studentId]
  selfCheck?: 'understood' | 'confused' | 'lost'
  commentCount: number
  createdAt: Timestamp
  approvedAt?: Timestamp
}

# 댓글
board_comments/{commentId} {
  postId: string
  boardId: string
  authorId: string
  authorName: string
  isTeacher: boolean
  content: string
  createdAt: Timestamp
}
```

### 2-4. API 엔드포인트

```
POST   /api/board/boards                   # 보드 생성
GET    /api/board/boards?classCode=        # 보드 목록
GET    /api/board/boards/:boardId          # 보드 상세
PATCH  /api/board/boards/:boardId          # 보드 설정 수정
DELETE /api/board/boards/:boardId          # 보드 삭제

POST   /api/board/boards/:boardId/posts    # 포스트 작성
GET    /api/board/boards/:boardId/posts    # 포스트 목록
PATCH  /api/board/posts/:postId            # 포스트 수정/위치
PATCH  /api/board/posts/:postId/approve    # 승인
PATCH  /api/board/posts/:postId/highlight  # 하이라이트
DELETE /api/board/posts/:postId            # 삭제

POST   /api/board/posts/:postId/react      # 반응 추가/취소
POST   /api/board/posts/:postId/comments   # 댓글 작성
POST   /api/board/posts/:postId/selfcheck  # 자기점검 반응

GET    /api/board/boards/:boardId/export   # PDF/이미지 내보내기
POST   /api/board/join                     # 코드로 보드 참여
```

### 2-5. 컴포넌트 구조

```
components/board/
├── BoardList.tsx              # 보드 목록
├── BoardCreateModal.tsx       # 보드 생성 (레이아웃 선택)
│
├── layouts/
│   ├── WallLayout.tsx         # 담벼락 레이아웃
│   ├── GridLayout.tsx         # 그리드 레이아웃
│   ├── StreamLayout.tsx       # 스트림 레이아웃
│   ├── CanvasLayout.tsx       # 캔버스 레이아웃
│   └── GroupLayout.tsx        # 모둠 분리 레이아웃
│
├── PostCard.tsx               # 포스트 카드 UI
│   ├── PostContent.tsx        # 텍스트/이미지/링크 표시
│   ├── PostReactions.tsx      # 반응 버튼
│   ├── PostComments.tsx       # 댓글 섹션
│   └── PostActions.tsx        # 교사 관리 버튼
│
├── PostCreateModal.tsx        # 포스트 작성 모달
│   ├── TextInput.tsx
│   ├── ImageUploader.tsx
│   ├── LinkInput.tsx
│   ├── AudioRecorder.tsx
│   └── DrawingCanvas.tsx
│
├── BoardTeacherPanel.tsx      # 교사 관리 패널 (우측 사이드)
│   ├── ApprovalQueue.tsx      # 승인 대기 목록
│   ├── StudentFilter.tsx      # 학생별 필터
│   └── BoardSettings.tsx      # 보드 설정
│
├── BoardExport.tsx            # 내보내기 (PDF/이미지)
├── PresentationMode.tsx       # 발표 모드 (전체화면)
├── ActivityTimer.tsx          # 활동 타이머
└── BoardJoinPage.tsx          # 학생 참여 페이지
```

---

## 3. 모듈: 암기 학습 (LEARN)

> **목표**: 클래스카드+퀴즐렛의 장점 통합. 영어뿐 아니라 모든 교과 암기 학습 지원. 교사는 세트만 만들면 나머지는 자동.

### 3-1. 핵심 기능 목록

#### 🃏 학습 세트 제작 (교사)

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 기본 카드 작성 | 앞면(질문) + 뒷면(답) 텍스트 | P0 |
| 이미지 카드 | 이미지 + 텍스트 조합 | P0 |
| TTS 발음 | 텍스트 → 음성 자동 생성 (다국어) | P0 |
| 카드 일괄 입력 | 엑셀/CSV 붙여넣기로 대량 생성 | P0 |
| 세트 공개 설정 | 비공개 / 학급 공개 / 전체 공개 | P0 |
| 세트 복제 | 다른 교사 세트 가져와서 수정 | P1 |
| 음성 카드 녹음 | 교사가 직접 발음 녹음 | P1 |
| 힌트 설정 | 카드별 힌트 추가 | P1 |
| 카테고리/태그 | 교과목·단원 태그 붙이기 | P1 |
| 이미지 자동 검색 | 단어 입력 시 관련 이미지 자동 검색 | P2 |

#### 📚 공개 세트 라이브러리

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 교과서 연계 세트 | 교과서·출판사별 기본 제공 세트 | P0 |
| 교사 커뮤니티 세트 | 다른 교사가 공개한 세트 검색·사용 | P1 |
| 학년·과목 필터 | 학년·과목·출판사별 필터 검색 | P0 |
| 인기 세트 추천 | 많이 사용된 세트 상단 노출 | P1 |

#### 🧠 3단계 암기 시스템 (학생)

| 단계 | 학습 방식 | 설명 | 우선순위 |
|------|-----------|------|----------|
| 1단계: 학습 | 플래시카드 | 앞면 보기 → 뒤집기 → 알아요/모르겠어요 | P0 |
| 2단계: 연습 | 스펠링/받아쓰기 | 뒷면 보고 앞면 입력 (또는 반대) | P0 |
| 3단계: 테스트 | 자동 채점 테스트 | 4지선다 / 단답형 / OX 혼합 | P0 |

#### 📖 추가 학습 모드

| 모드 | 설명 | 우선순위 |
|------|------|----------|
| 매치 게임 | 카드와 답을 연결하는 카드 뒤집기 게임 | P0 |
| 스피드 모드 | 제한 시간 내 최대한 많이 | P1 |
| 듣기 학습 | TTS 음성 듣고 답 입력 | P1 |
| 스피킹 연습 | 마이크로 발음하면 음성 인식 채점 | P1 |
| 딕테이션 | 음성 듣고 그대로 받아쓰기 | P1 |
| AI 튜터 | 모르는 카드에 대해 AI에게 설명 요청 | P2 |

#### 🔄 Spaced Repetition 알고리즘

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 오답 재노출 | 틀린 카드를 더 자주 보여주는 알고리즘 | P0 |
| 복습 스케줄 | 에빙하우스 망각곡선 기반 복습 타이밍 제안 | P1 |
| 복습 알림 | "오늘 복습할 카드가 있어요" 앱 알림 | P1 |
| 오답 노트 | 자주 틀리는 카드 따로 모아서 집중 학습 | P1 |

#### 📊 교사 관리 & 리포트

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 배포 | 세트를 특정 학급·날짜에 배포 | P0 |
| 실시간 진도 | 학생별 완료율·정답률 실시간 확인 | P0 |
| 학생별 리포트 | 각 카드의 정답/오답 현황 | P0 |
| 자주 틀리는 카드 | 학급 전체 기준 오답률 높은 카드 표시 | P1 |
| 시험지 출력 | 세트 기반 종이 시험지 자동 생성 + 인쇄 | P1 |
| 과제 연동 | TRACK 과제와 연결 (완료 시 자동 제출) | P1 |

#### 🏅 동기부여 시스템

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 완료 뱃지 | 세트 완료 시 뱃지 획득 | P0 |
| 학습 스트릭 | 연속 학습 일수 기록 | P1 |
| 학급 랭킹 | 정답률·완료율 기준 순위 (익명 선택) | P1 |
| 포인트 연동 | 학습 완료 시 TRACK 포인트 자동 지급 | P1 |
| 목표 설정 | 학생이 직접 목표 정답률 설정 | P2 |

### 3-2. 화면 구성

```
/learn
├── /learn/home              ← 내 세트 목록 + 배포받은 세트
├── /learn/library           ← 공개 세트 라이브러리
├── /learn/create            ← 세트 만들기 (교사)
├── /learn/[setId]           ← 세트 상세 (개요 + 학습 시작)
├── /learn/[setId]/study     ← 플래시카드 학습 (1단계)
├── /learn/[setId]/practice  ← 스펠링 연습 (2단계)
├── /learn/[setId]/test      ← 자동 채점 테스트 (3단계)
├── /learn/[setId]/match     ← 매치 게임
├── /learn/[setId]/report    ← 교사용 학생 리포트
└── /learn/[setId]/print     ← 시험지 출력
```

### 3-3. Firestore 스키마

```
# 학습 세트
learn_sets/{setId} {
  teacherId: string
  classCode?: string
  title: string
  description?: string
  subject: string           # 영어/국어/수학/사회/과학/기타
  grade: number
  tags: string[]
  isPublic: 'private' | 'class' | 'public'
  cardCount: number
  usageCount: number        # 다른 교사 사용 횟수
  createdAt: Timestamp
}

# 카드
learn_cards/{cardId} {
  setId: string
  front: {
    text: string
    imageUrl?: string
    audioUrl?: string
  }
  back: {
    text: string
    imageUrl?: string
    audioUrl?: string
  }
  hint?: string
  order: number
  createdAt: Timestamp
}

# 학습 배포
learn_assignments/{assignmentId} {
  setId: string
  classCode: string
  teacherId: string
  targetStudents: 'all' | string[]
  dueDate?: Timestamp
  linkedTaskId?: string     # TRACK 과제와 연동
  rewardPoints?: number
  createdAt: Timestamp
}

# 학생 학습 기록
learn_progress/{classCode_studentId_setId} {
  setId: string
  classCode: string
  studentId: string
  status: 'not_started' | 'in_progress' | 'completed'
  phase: 1 | 2 | 3         # 현재 학습 단계
  cardResults: {
    [cardId]: {
      correct: number
      incorrect: number
      lastStudied: Timestamp
      nextReview?: Timestamp  # Spaced Repetition
    }
  }
  totalScore?: number
  completedAt?: Timestamp
  streakDays: number
}
```

### 3-4. API 엔드포인트

```
POST   /api/learn/sets                     # 세트 생성
GET    /api/learn/sets?classCode=          # 내 세트 목록
GET    /api/learn/sets/library             # 공개 라이브러리
GET    /api/learn/sets/:setId              # 세트 상세 + 카드 목록
PATCH  /api/learn/sets/:setId              # 세트 수정
DELETE /api/learn/sets/:setId              # 세트 삭제

POST   /api/learn/sets/:setId/cards        # 카드 추가
PATCH  /api/learn/cards/:cardId            # 카드 수정
DELETE /api/learn/cards/:cardId            # 카드 삭제
POST   /api/learn/sets/:setId/cards/bulk   # 카드 일괄 추가

POST   /api/learn/assignments              # 세트 배포
GET    /api/learn/assignments?classCode=   # 배포 목록
POST   /api/learn/progress                 # 학습 기록 저장
GET    /api/learn/progress/:setId/report   # 교사용 리포트

GET    /api/learn/sets/:setId/print        # 시험지 HTML 생성
POST   /api/learn/sets/:setId/import       # CSV/텍스트 일괄 임포트
```

### 3-5. 컴포넌트 구조

```
components/learn/
├── SetList.tsx                # 세트 목록
├── SetLibrary.tsx             # 공개 라이브러리 + 검색
├── SetCreateForm.tsx          # 세트 만들기
│   ├── CardEditor.tsx         # 카드 편집기
│   ├── BulkImportModal.tsx    # 일괄 입력
│   └── ImageSearchPanel.tsx   # 이미지 검색
│
├── study/
│   ├── FlashcardStudy.tsx     # 1단계: 플래시카드
│   ├── SpellingPractice.tsx   # 2단계: 스펠링 연습
│   ├── AutoTest.tsx           # 3단계: 자동 테스트
│   ├── MatchGame.tsx          # 매치 게임
│   └── StudyProgress.tsx      # 학습 진행 바
│
├── report/
│   ├── ClassReport.tsx        # 교사용 학급 리포트
│   ├── StudentProgress.tsx    # 학생별 진도
│   └── WeakCardsPanel.tsx     # 오답률 높은 카드
│
├── PrintTemplate.tsx          # 시험지 출력 템플릿
├── StreakBadge.tsx            # 연속 학습 배지
└── RankingBoard.tsx           # 학급 랭킹
```

---

## 4. 모듈: 퀴즈·게임 (ENGAGE)

> **목표**: 띵커벨+퀴즐렛 Live의 장점 통합. 수업 중 모든 학생이 참여하고, 결과가 즉시 교사에게 보임.

### 4-1. 핵심 기능 목록

#### 📝 퀴즈 제작 (교사)

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 선택형 (4지선다) | 보기 2~5개 설정, 복수정답 가능 | P0 |
| OX 퀴즈 | O/X 둘 중 선택 | P0 |
| 단답형 | 직접 텍스트 입력 (키워드 채점) | P0 |
| 이미지 문제 | 문제에 이미지 첨부 | P0 |
| 제한 시간 설정 | 문제별 또는 전체 제한 시간 | P0 |
| 문제 배점 설정 | 문제별 점수 가중치 | P1 |
| 힌트 설정 | 문제별 힌트 (선택적 공개) | P1 |
| 해설 설정 | 정답 공개 후 해설 자동 표시 | P1 |
| 문제 은행 저장 | 만든 문제 저장 → 다른 퀴즈에 재사용 | P1 |
| 커뮤니티 문제 불러오기 | 다른 교사가 공개한 문제 가져오기 | P2 |

#### 🎮 퀴즈 진행 방식

| 방식 | 설명 | 우선순위 |
|------|------|----------|
| WiFi-on 실시간 | 학생 기기로 동시 참여, 실시간 결과 | P0 |
| 과제 모드 | 학생이 나중에 개별 풀기 (비동기) | P0 |
| WiFi-off 모드 | 학생 기기 없을 때 교사 화면으로 진행 | P1 |
| 팀 대항전 | 모둠별 팀으로 나눠서 경쟁 | P1 |
| 연습 모드 | 점수 없이 개인 연습용 | P1 |

#### 📊 실시간 수업 중 기능

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 참여 현황 | 현재 접속 학생 수 실시간 표시 | P0 |
| 정답 실시간 집계 | 선택별 응답 수 실시간 바 그래프 | P0 |
| 랭킹 보드 | 현재 점수 순위 실시간 표시 | P0 |
| 정답 공개 | 교사가 타이밍 조절해서 정답 공개 | P0 |
| 참여자 현황 | 누가 답했고 누가 안 했는지 교사 확인 | P0 |
| 속도 설정 | 문제 진행 속도 (느림/보통/빠름) | P1 |
| 일시 정지 | 퀴즈 도중 일시 정지 + 설명 시간 | P1 |
| 문제 건너뛰기 | 특정 문제 스킵 | P1 |

#### 🗳️ 토의·토론 (6종)

| 유형 | 설명 | 우선순위 |
|------|------|----------|
| 찬반 투표 | 찬성/반대 선택 + 의견 입력 | P0 |
| 신호등 | 🔴이해못함 / 🟡보통 / 🟢완전이해 | P0 |
| 투표 (다지선다) | 여러 보기 중 선택 (객관식 의견) | P0 |
| 가치 수직선 | 슬라이더로 0~100 사이 의견 표현 | P1 |
| PMI | Plus(좋은점) / Minus(나쁜점) / Interesting(흥미로운점) 분류 | P1 |
| 띵킹보드 | 자유 의견 + 카테고리 분류 | P1 |

#### 📋 워크시트 (온라인 활동지)

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 문항 구성 | 서술형 / 빈칸채우기 / 선택형 혼합 | P0 |
| 이미지 삽입 | 활동지에 이미지 포함 | P0 |
| PDF 변환 | 완성된 워크시트를 PDF로 다운로드 | P1 |
| 과제 배포 | TRACK 과제로 연동해서 배포 | P1 |
| 개별 답변 열람 | 학생별 답변 내용 교사 확인 | P0 |
| 자동 채점 (선택형만) | 선택형 문항 자동 채점 | P1 |

#### 🎲 게임 모드

| 게임 | 설명 | 우선순위 |
|------|------|----------|
| 스피드 경쟁 | 가장 빨리 정답 맞히기 (점수=속도+정확도) | P0 |
| 팀 퀴즈 | 모둠별로 포인트 경쟁 | P1 |
| 생존 게임 | 틀리면 탈락, 마지막 생존자 우승 | P1 |
| 역전 게임 | 뒤처진 팀에게 추가 기회 부여 (역전 요소) | P2 |
| 보너스 라운드 | 중간에 특별 보너스 문제 | P2 |

#### 🛠️ 수업 운영 도구

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 발표자 뽑기 | 학생 명단 기반 룰렛 랜덤 선택 | P0 |
| 모둠 편성기 | N명씩 자동 모둠 배정 + 결과 화면 | P0 |
| 수업 타이머 | 카운트다운 + 카운트업 + 알람 | P0 |
| QR 코드 입장 | PIN 번호 대신 QR 스캔으로 참여 | P1 |
| 이해도 실시간 체크 | 수업 중 언제든지 ✅⚠️❌ 확인 | P1 |

#### 📈 결과 리포트

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 퀴즈 결과 요약 | 평균 점수, 정답률, 참여율 | P0 |
| 문제별 정답률 | 문제별 정오 집계 + 오답 다수 문제 표시 | P0 |
| 학생별 결과 | 각 학생의 점수와 정오 현황 | P0 |
| 결과 내보내기 | CSV 다운로드 | P1 |
| 리포트 보관 | 날짜별 과거 결과 조회 (30일 보관) | P1 |
| TRACK 연동 | 결과가 TRACK 학생 데이터에 누적 | P1 |

### 4-2. 화면 구성

```
/engage
├── /engage/home                ← 퀴즈 목록 + 토론/워크시트
├── /engage/quiz/create         ← 퀴즈 만들기
├── /engage/quiz/[quizId]       ← 퀴즈 상세 (미리보기 + 설정)
├── /engage/quiz/[quizId]/live  ← 실시간 퀴즈 진행 (교사 화면)
├── /engage/quiz/[quizId]/report← 결과 리포트
│
├── /engage/discussion          ← 토의토론 목록
├── /engage/discussion/[id]/live← 토론 실시간 진행
│
├── /engage/worksheet/create    ← 워크시트 만들기
├── /engage/worksheet/[id]      ← 워크시트 제출 현황
│
├── /engage/tools               ← 수업 운영 도구 모음
│   ├── /engage/tools/picker    ← 발표자 뽑기
│   ├── /engage/tools/groups    ← 모둠 편성기
│   └── /engage/tools/timer     ← 수업 타이머
│
└── /engage/join/[pin]          ← 학생 참여 (PIN/QR)

# 학생 화면 (별도 모바일 최적화)
/play/[pin]                     ← 학생 퀴즈 참여 화면
```

### 4-3. Firestore 스키마

```
# 퀴즈 세트
quiz_sets/{quizId} {
  classCode: string
  teacherId: string
  title: string
  description?: string
  questions: [
    {
      id: string
      type: 'multiple' | 'ox' | 'short'
      question: string
      imageUrl?: string
      options?: string[]        # 선택형 보기
      correctAnswer: string | string[]
      timeLimit?: number        # 초
      points: number
      hint?: string
      explanation?: string      # 해설
    }
  ]
  settings: {
    mode: 'live' | 'assignment' | 'practice'
    showRanking: boolean
    showExplanation: boolean
    shuffleQuestions: boolean
    shuffleOptions: boolean
    allowRetry: boolean
  }
  status: 'draft' | 'ready' | 'live' | 'ended'
  createdAt: Timestamp
}

# 퀴즈 세션 (실시간)
quiz_sessions/{sessionId} {
  quizId: string
  classCode: string
  teacherId: string
  pin: string                   # 6자리 참여 코드
  status: 'waiting' | 'in_progress' | 'paused' | 'ended'
  currentQuestion: number
  mode: 'live' | 'assignment'
  teamMode: boolean
  teams?: [{ id, name, studentIds: string[] }]
  startedAt?: Timestamp
  endedAt?: Timestamp
}

# 학생 응답
quiz_responses/{sessionId_studentId_questionId} {
  sessionId: string
  studentId: string
  studentName: string
  questionId: string
  answer: string
  isCorrect: boolean
  timeSpent: number             # 응답까지 걸린 시간 (초)
  score: number
  answeredAt: Timestamp
}

# 토론 세션
discussion_sessions/{sessionId} {
  classCode: string
  teacherId: string
  type: 'vote' | 'traffic_light' | 'slider' | 'pmi' | 'thinking_board' | 'multi_vote'
  title: string
  topic: string
  options?: string[]
  responses: {
    [studentId]: {
      value: string | number
      comment?: string
      answeredAt: Timestamp
    }
  }
  status: 'active' | 'closed'
  createdAt: Timestamp
}

# 워크시트
worksheets/{worksheetId} {
  classCode: string
  teacherId: string
  title: string
  questions: [
    {
      id: string
      type: 'essay' | 'fill_blank' | 'multiple'
      question: string
      imageUrl?: string
      options?: string[]
      correctAnswer?: string    # 선택형만
      maxLength?: number
    }
  ]
  assignedTaskId?: string       # TRACK 과제 연동
  dueDate?: Timestamp
  createdAt: Timestamp
}

# 워크시트 제출
worksheet_submissions/{worksheetId_studentId} {
  worksheetId: string
  studentId: string
  studentName: string
  answers: { [questionId]: string }
  autoScore?: number
  teacherScore?: number
  submittedAt: Timestamp
}
```

### 4-4. API 엔드포인트

```
# 퀴즈
POST   /api/engage/quizzes                   # 퀴즈 생성
GET    /api/engage/quizzes?classCode=        # 퀴즈 목록
GET    /api/engage/quizzes/:quizId           # 퀴즈 상세
PATCH  /api/engage/quizzes/:quizId           # 수정
DELETE /api/engage/quizzes/:quizId           # 삭제

POST   /api/engage/sessions                  # 세션 시작 (PIN 발급)
GET    /api/engage/sessions/:pin             # PIN으로 세션 조회 (학생)
PATCH  /api/engage/sessions/:id              # 세션 상태 변경 (다음문제/종료 등)
POST   /api/engage/sessions/:id/responses    # 학생 응답 제출
GET    /api/engage/sessions/:id/realtime     # 실시간 응답 현황
GET    /api/engage/sessions/:id/report       # 세션 결과 리포트

# 토론
POST   /api/engage/discussions               # 토론 세션 생성
POST   /api/engage/discussions/:id/respond   # 학생 응답
GET    /api/engage/discussions/:id/results   # 실시간 결과

# 워크시트
POST   /api/engage/worksheets                # 워크시트 생성
GET    /api/engage/worksheets?classCode=     # 목록
POST   /api/engage/worksheets/:id/submit     # 제출
GET    /api/engage/worksheets/:id/submissions# 제출 목록

# 수업 도구
POST   /api/engage/picker                    # 발표자 뽑기
  body: { classCode, excludeIds?: string[] }
POST   /api/engage/groups                    # 모둠 편성
  body: { classCode, groupCount: number, method: 'random' | 'number' }
```

### 4-5. 컴포넌트 구조

```
components/engage/
├── QuizList.tsx                # 퀴즈 목록
├── QuizCreateForm.tsx          # 퀴즈 만들기
│   ├── QuestionEditor.tsx      # 문제 편집기
│   ├── QuestionTypeSelector.tsx# 문제 유형 선택
│   └── QuizSettings.tsx        # 퀴즈 설정
│
├── live/
│   ├── TeacherLiveView.tsx     # 교사 진행 화면 (대화면)
│   │   ├── QuestionDisplay.tsx # 현재 문제 표시
│   │   ├── LiveResponseBar.tsx # 실시간 응답 바 그래프
│   │   ├── ParticipantCount.tsx# 참여 인원
│   │   ├── RankingBoard.tsx    # 실시간 랭킹
│   │   └── ControlPanel.tsx    # 다음문제/정답공개/종료
│   │
│   └── StudentLiveView.tsx     # 학생 참여 화면 (모바일 최적화)
│       ├── AnswerInput.tsx      # 답안 입력
│       ├── TimeBar.tsx         # 남은 시간 바
│       └── ScoreDisplay.tsx    # 현재 점수
│
├── discussion/
│   ├── VotePanel.tsx           # 찬반 투표
│   ├── TrafficLight.tsx        # 신호등 이해도
│   ├── SliderVote.tsx          # 가치 수직선
│   ├── PmiBoard.tsx            # PMI 보드
│   └── ThinkingBoard.tsx       # 자유 의견
│
├── worksheet/
│   ├── WorksheetBuilder.tsx    # 워크시트 편집기
│   ├── WorksheetPlayer.tsx     # 학생 풀기 화면
│   └── WorksheetResults.tsx    # 제출 결과 확인
│
├── tools/
│   ├── RandomPicker.tsx        # 발표자 뽑기 (룰렛 UI)
│   ├── GroupMaker.tsx          # 모둠 편성기
│   ├── ClassTimer.tsx          # 수업 타이머
│   └── UnderstandingCheck.tsx  # 실시간 이해도 체크
│
├── QuizReport.tsx              # 결과 리포트
└── JoinPage.tsx                # 학생 참여 페이지 (PIN 입력)
```

---

## 공유 데이터 스키마

### 통합 학생 활동 로그

모든 모듈의 학생 활동이 하나의 컬렉션에 기록됩니다. 향후 통합 리포트·과세특 생성에 활용.

```
activity_logs/{logId} {
  classCode: string
  studentId: string
  studentName: string
  module: 'track' | 'board' | 'learn' | 'engage'
  action: string
  // track: 'task_submit' | 'feedback_read' | 'notice_confirm'
  // board: 'post_create' | 'comment' | 'reaction'
  // learn: 'card_correct' | 'card_incorrect' | 'set_complete'
  // engage: 'quiz_answer' | 'discussion_respond' | 'worksheet_submit'
  metadata: {
    taskId?: string
    boardId?: string
    setId?: string
    quizId?: string
    score?: number
    isCorrect?: boolean
    [key: string]: any
  }
  timestamp: Timestamp
}
```

### 공통 알림 컬렉션

```
notifications/{notifId} {
  classCode: string
  targetId: string           # studentId or 'all' or 'parents'
  fromTeacherId: string
  type: 'task_reminder' | 'feedback' | 'notice' | 'quiz_start' | 'score'
  title: string
  body: string
  link?: string
  isRead: boolean
  module: 'track' | 'board' | 'learn' | 'engage'
  createdAt: Timestamp
}
```

---

## 구현 우선순위

### P0 — 반드시 있어야 쓸 수 있는 것 (1단계 MVP)

| 모듈 | 기능 |
|------|------|
| 공통 | 로그인, 학급 생성, 학생 초대코드 가입 |
| TRACK | 과제 배포(사진/텍스트), 제출 현황(컬러코드), 알림 발송, 피드백 작성 |
| BOARD | 담벼락/그리드 레이아웃, 포스트 작성(텍스트+이미지), 승인 게이트, PDF 내보내기 |
| LEARN | 카드 세트 제작, 플래시카드 학습, 스펠링 연습, 자동 테스트, 학생 진도 확인 |
| ENGAGE | 선택형/OX/단답 퀴즈, 실시간 진행, 찬반 투표, 발표자 뽑기, 결과 리포트 |

### P1 — 완성도를 높이는 것 (2단계)

- TRACK: 마감 자동 알림, 피드백 템플릿, 보상 포인트
- BOARD: 스트림/캔버스 레이아웃, 자기점검 반응, 발표 모드
- LEARN: Spaced Repetition, 매치 게임, 시험지 출력, 라이브러리
- ENGAGE: 팀 대항전, 워크시트, 신호등 토론, 수업 타이머

### P2 — 차별화 기능 (3단계)

- TRACK: 반복 과제, 과세특 데이터 연동
- BOARD: 마인드맵, AI 콘텐츠 안전망
- LEARN: AI 튜터, 스피킹/딕테이션
- ENGAGE: 생존 게임, 역전 게임, AI 문제 자동 생성

### 기술 스택 권고

```
프레임워크:  Next.js 14 (App Router) + TypeScript
인증/DB:     Firebase Auth + Firestore + Storage
실시간:      Firestore 실시간 구독 (quiz_sessions, discussion_sessions)
UI:          Tailwind CSS + shadcn/ui
파일 업로드: Firebase Storage → Cloudflare Images (옵션)
PDF 생성:    react-pdf 또는 puppeteer (서버사이드)
TTS:         Google TTS API 또는 Web Speech API
푸시 알림:  Firebase Cloud Messaging (FCM)
배포:        Vercel
```

### 개발 순서 제안

```
Week 1-2:   공통 인프라 (인증, 학급/학생 관리, shared_context)
Week 3-4:   TRACK 모듈 P0 (과제 배포, 제출 현황, 알림)
Week 5-6:   BOARD 모듈 P0 (담벼락, 포스트 작성, 승인)
Week 7-8:   LEARN 모듈 P0 (세트 제작, 3단계 학습)
Week 9-10:  ENGAGE 모듈 P0 (퀴즈 제작, 실시간 진행)
Week 11-12: 통합 테스트, UX 개선, 베타 오픈
Week 13+:   P1 기능 순차 추가
```

---

> **다음 단계**: 이 명세서 기반으로 4개 모듈 구현 완료 후, 쏙튜브 AI 엔진 연결 (YouTube → 퀴즈/플래시카드 자동 생성)

---

*ClassLoop MVP Feature Specification v1.0*
