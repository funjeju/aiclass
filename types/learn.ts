// LEARN 모듈 타입 정의
// 기존 quiz_sets (AI 영상 기반)과 충돌 방지 → learn_sets, learn_cards, learn_progress 사용

export type StudyMode = 'flashcard' | 'practice' | 'test' | 'match'

export interface LearnCard {
  id: string
  setId: string
  front: string            // 앞면 (단어, 질문, 용어)
  back: string             // 뒷면 (뜻, 답, 설명)
  imageUrl?: string        // 앞면 이미지 (선택)
  hint?: string
  order: number            // 카드 순서
}

export interface LearnSet {
  id: string
  classCode: string
  teacherId: string
  title: string
  description?: string
  subject?: string         // 교과 (영어, 수학, 사회 등)
  cardCount: number
  isPublic: boolean
  createdAt: any
  updatedAt: any
}

// 학생 카드별 학습 상태
export type CardStatus = 'unseen' | 'learning' | 'mastered'

export interface CardProgress {
  cardId: string
  status: CardStatus
  correctCount: number
  incorrectCount: number
  lastStudiedAt: any
}

// 학생 세트별 전체 진도
export interface LearnProgress {
  id: string              // `${setId}_${studentId}`
  setId: string
  studentId: string
  studentName: string
  classCode: string
  cards: Record<string, CardProgress>  // cardId → CardProgress
  masteredCount: number
  totalCards: number
  lastStudiedAt: any
  startedAt: any
}

// 과제 배정
export interface LearnAssignment {
  id: string
  setId: string
  setTitle: string
  classCode: string
  teacherId: string
  dueDate?: any
  targetMastery: number   // 목표 완료율 (0~100)
  createdAt: any
}

// 매치 게임용
export interface MatchTile {
  id: string
  cardId: string
  side: 'front' | 'back'
  text: string
  matched: boolean
  selected: boolean
}
