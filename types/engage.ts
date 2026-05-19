// ENGAGE 모듈 타입 정의
// 기존 quiz_sets (AI 생성, 영상 기반)과 충돌 방지를 위해 engage_* prefix 사용

export type QuestionType = 'multiple' | 'ox' | 'short'

export interface QuizOption {
  id: string
  text: string
}

export interface EngageQuestion {
  id: string
  type: QuestionType
  question: string
  imageUrl?: string
  options?: QuizOption[]          // multiple 전용
  correctAnswer: string           // multiple: optionId, ox: 'O'|'X', short: 정답 키워드
  timeLimit?: number              // 초 (없으면 무제한)
  points: number
  hint?: string
  explanation?: string
}

export interface EngageQuiz {
  id: string
  classCode: string
  teacherId: string
  title: string
  description?: string
  questions: EngageQuestion[]
  settings: {
    mode: 'live' | 'assignment' | 'practice'
    showRanking: boolean
    showExplanation: boolean
    shuffleQuestions: boolean
    shuffleOptions: boolean
    allowRetry: boolean
  }
  status: 'draft' | 'ready' | 'live' | 'ended'
  createdAt: any
}

export interface EngageSession {
  id: string
  quizId: string
  classCode: string
  teacherId: string
  pin: string                     // 6자리 참여 코드
  status: 'waiting' | 'in_progress' | 'paused' | 'ended'
  currentQuestion: number         // 현재 문제 인덱스
  mode: 'live' | 'assignment'
  startedAt?: any
  endedAt?: any
  createdAt: any
}

export interface EngageResponse {
  id: string
  sessionId: string
  studentId: string
  studentName: string
  questionId: string
  answer: string
  isCorrect: boolean
  timeSpent: number               // 응답까지 걸린 초
  score: number
  answeredAt: any
}

// 토론 세션
export type DiscussionType = 'vote' | 'traffic_light' | 'slider' | 'pmi' | 'multi_vote'

export interface DiscussionResponse {
  value: string | number          // vote: 'agree'|'disagree'|'neutral', traffic_light: 'green'|'yellow'|'red', slider: 0~100
  comment?: string
  studentName: string
  answeredAt: any
}

export interface DiscussionSession {
  id: string
  classCode: string
  teacherId: string
  type: DiscussionType
  title: string
  topic: string
  options?: string[]              // multi_vote 전용
  responses: Record<string, DiscussionResponse>  // studentId → response
  status: 'active' | 'closed'
  createdAt: any
}

// 수업 운영 도구
export interface PickerResult {
  studentId: string
  studentName: string
  studentNumber: number
  pickedAt: any
}

export interface GroupResult {
  groups: {
    id: string
    name: string
    members: { id: string; name: string; number: number }[]
  }[]
  method: 'random' | 'number'
  createdAt: any
}

// 실시간 집계용 (클라이언트 계산)
export interface LiveStats {
  totalStudents: number
  answeredCount: number
  answers: Record<string, number>  // answer → count
  correctCount?: number
}
