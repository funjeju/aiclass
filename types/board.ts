export type BoardLayout = 'wall' | 'grid'
export type PostStatus = 'pending' | 'approved' | 'rejected'

export const POST_COLORS = [
  '#fef9c3', // yellow
  '#fce7f3', // pink
  '#dbeafe', // blue
  '#dcfce7', // green
  '#ede9fe', // violet
  '#ffedd5', // orange
  '#f1f5f9', // slate
  '#fdf4ff', // fuchsia
] as const
export type PostColor = (typeof POST_COLORS)[number]

export interface BoardPost {
  id: string
  classCode: string
  authorId: string
  authorName: string
  content: string
  color: PostColor
  emoji?: string
  status: PostStatus
  isPinned: boolean
  reactions: Record<string, string[]> // emoji → [userId, ...]
  createdAt: any
  approvedAt?: any
}

export interface BoardSettings {
  classCode: string
  layout: BoardLayout
  requireApproval: boolean
}
