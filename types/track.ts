// TRACK 모듈 — 과제 관리, 제출, 공지사항

export type TaskStatus = 'draft' | 'published' | 'closed'
export type SubmissionStatus = 'submitted' | 'late' | 'returned' | 'graded'

export interface TaskAttachment {
  name: string
  url: string
  type: 'link' | 'file'
}

export interface TrackTask {
  id: string
  classCode: string
  teacherId: string
  title: string
  description: string
  attachments: TaskAttachment[]
  dueDate: any                  // Firestore Timestamp
  points?: number               // 배점 (없으면 점수 없음)
  status: TaskStatus
  allowLate: boolean
  createdAt: any
  updatedAt: any
}

export interface TrackSubmission {
  id: string
  taskId: string
  classCode: string
  studentId: string
  studentName: string
  content: string               // 제출 내용 (텍스트)
  attachments: TaskAttachment[]
  status: SubmissionStatus
  score?: number
  feedback?: string
  submittedAt: any
  returnedAt?: any
}

export interface TrackNotice {
  id: string
  classCode: string
  teacherId: string
  title: string
  content: string
  isPinned: boolean
  attachments: TaskAttachment[]
  createdAt: any
  updatedAt: any
}
