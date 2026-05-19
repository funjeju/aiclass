'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import {
  subscribeBoardPosts, createBoardPost, updatePostStatus,
  pinPost, deleteBoardPost, reactToPost,
  getBoardSettings, upsertBoardSettings,
} from '@/lib/board'
import { POST_COLORS, type BoardPost, type BoardLayout, type PostColor } from '@/types/board'

const REACTION_EMOJIS = ['👍', '❤️', '🔥', '💡', '👏', '😄']

const EMOJI_PRESETS = ['😊', '🤔', '💡', '🎉', '📚', '✏️', '🌟', '❓', '💬', '🚀', '👀', '🎯']

function timeAgo(ts: any): string {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  const diff = Math.floor((Date.now() - d.getTime()) / 1000)
  if (diff < 60) return '방금'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

// ── 포스트 카드 ───────────────────────────────────────────────────────────────
function PostCard({
  post, isTeacher, userId,
  onApprove, onReject, onPin, onDelete, onReact,
}: {
  post: BoardPost
  isTeacher: boolean
  userId: string
  onApprove: () => void
  onReject: () => void
  onPin: () => void
  onDelete: () => void
  onReact: (emoji: string) => void
}) {
  const [showActions, setShowActions] = useState(false)
  const pending = post.status === 'pending'
  const isOwn = post.authorId === userId

  return (
    <div
      className="relative rounded-2xl p-4 shadow-sm flex flex-col gap-2 group transition-all hover:shadow-md"
      style={{
        backgroundColor: pending ? '#f8fafc' : post.color,
        border: pending ? '2px dashed #cbd5e1' : '2px solid transparent',
        opacity: post.status === 'rejected' ? 0.5 : 1,
      }}
    >
      {/* 고정 배지 */}
      {post.isPinned && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-amber-400 rounded-full flex items-center justify-center text-xs shadow">
          📌
        </div>
      )}

      {/* 상태 배지 (대기 중) */}
      {pending && (
        <div className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full w-fit">
          승인 대기 중
        </div>
      )}

      {/* 내용 */}
      <div className="flex items-start gap-2">
        {post.emoji && <span className="text-2xl leading-none shrink-0">{post.emoji}</span>}
        <p className="text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-wrap break-words flex-1">
          {post.content}
        </p>
      </div>

      {/* 하단 메타 */}
      <div className="flex items-center justify-between mt-auto pt-1">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-bold text-slate-600">{post.authorName}</span>
          <span className="text-[10px] text-slate-400">{timeAgo(post.createdAt)}</span>
        </div>

        {/* 반응 */}
        {post.status === 'approved' && (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {Object.entries(post.reactions ?? {}).filter(([, ids]) => ids.length > 0).map(([emoji, ids]) => (
              <button
                key={emoji}
                onClick={() => onReact(emoji)}
                className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] transition-all ${
                  ids.includes(userId)
                    ? 'bg-blue-100 text-blue-700 font-bold'
                    : 'bg-white/60 text-slate-600 hover:bg-white'
                }`}
              >
                {emoji} <span>{ids.length}</span>
              </button>
            ))}
            <div className="relative">
              <button
                onClick={() => setShowActions(a => !a)}
                className="w-6 h-6 rounded-full bg-white/60 hover:bg-white text-slate-500 text-xs flex items-center justify-center transition-all"
              >
                +
              </button>
              {showActions && (
                <div className="absolute bottom-8 right-0 bg-white rounded-2xl shadow-lg p-2 flex gap-1 flex-wrap w-40 z-20 border border-slate-100">
                  {REACTION_EMOJIS.map(e => (
                    <button key={e} onClick={() => { onReact(e); setShowActions(false) }}
                      className="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center text-lg transition-colors">
                      {e}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 선생님 컨트롤 */}
      {isTeacher && (
        <div className="flex gap-1.5 mt-1 pt-2 border-t border-black/5">
          {pending && (
            <>
              <button onClick={onApprove}
                className="flex-1 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 text-[11px] font-bold transition-colors">
                ✓ 승인
              </button>
              <button onClick={onReject}
                className="flex-1 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-[11px] font-bold transition-colors">
                ✗ 거절
              </button>
            </>
          )}
          {post.status === 'approved' && (
            <button onClick={onPin}
              className="flex-1 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-700 text-[11px] font-bold transition-colors">
              {post.isPinned ? '📌 고정 해제' : '📌 고정'}
            </button>
          )}
          <button onClick={onDelete}
            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-red-100 text-slate-400 hover:text-red-600 text-[11px] transition-colors">
            🗑
          </button>
        </div>
      )}

      {/* 학생 본인 삭제 */}
      {!isTeacher && isOwn && (
        <button onClick={onDelete}
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 w-5 h-5 rounded-full bg-white/80 text-slate-400 hover:text-red-500 text-[10px] flex items-center justify-center transition-all">
          ✕
        </button>
      )}
    </div>
  )
}

// ── 새 포스트 모달 ────────────────────────────────────────────────────────────
function NewPostModal({
  onClose, onSubmit,
}: {
  onClose: () => void
  onSubmit: (content: string, color: PostColor, emoji?: string) => Promise<void>
}) {
  const [content, setContent] = useState('')
  const [color, setColor] = useState<PostColor>(POST_COLORS[0])
  const [emoji, setEmoji] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const handleSubmit = async () => {
    if (!content.trim()) return
    setSaving(true)
    await onSubmit(content.trim(), color, emoji || undefined)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-3xl shadow-2xl p-5 flex flex-col gap-4 transition-colors"
        style={{ backgroundColor: color }}
      >
        {/* 이모지 선택 */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setEmoji('')}
            className={`w-8 h-8 rounded-xl text-sm flex items-center justify-center border-2 transition-all ${emoji === '' ? 'border-slate-400 bg-white/50' : 'border-transparent bg-white/30'}`}
          >
            —
          </button>
          {EMOJI_PRESETS.map(e => (
            <button key={e}
              onClick={() => setEmoji(e)}
              className={`w-8 h-8 rounded-xl text-lg flex items-center justify-center border-2 transition-all ${emoji === e ? 'border-slate-400 bg-white/50' : 'border-transparent bg-white/30 hover:bg-white/40'}`}
            >
              {e}
            </button>
          ))}
        </div>

        {/* 텍스트 입력 */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="생각을 적어보세요..."
          rows={4}
          maxLength={300}
          className="w-full bg-white/50 rounded-2xl p-3 text-slate-800 placeholder-slate-400 text-sm font-medium resize-none outline-none focus:bg-white/70 transition-colors"
        />

        {/* 색상 선택 */}
        <div className="flex gap-2 items-center">
          <span className="text-xs text-slate-500 shrink-0">색상</span>
          <div className="flex gap-1.5">
            {POST_COLORS.map(c => (
              <button key={c}
                onClick={() => setColor(c)}
                className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? 'border-slate-500 scale-110' : 'border-transparent hover:scale-105'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* 버튼 */}
        <div className="flex gap-2">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-2xl bg-white/40 hover:bg-white/60 text-slate-600 text-sm font-bold transition-colors">
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={!content.trim() || saving}
            className="flex-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-sm font-bold transition-colors"
          >
            {saving ? '게시 중...' : '게시하기'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── 메인 페이지 ───────────────────────────────────────────────────────────────
export default function BoardPage() {
  const { user, userProfile } = useAuth()
  const [posts, setPosts] = useState<BoardPost[]>([])
  const [layout, setLayout] = useState<BoardLayout>('wall')
  const [requireApproval, setRequireApproval] = useState(true)
  const [loading, setLoading] = useState(true)
  const [showNewPost, setShowNewPost] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all')

  const classCode = userProfile?.classCode
  const isTeacher = userProfile?.role === 'teacher'
  const userId = user?.uid ?? ''

  // 설정 로드
  useEffect(() => {
    if (!classCode) return
    getBoardSettings(classCode).then(s => {
      if (s) {
        setLayout(s.layout)
        setRequireApproval(s.requireApproval)
      }
    })
  }, [classCode])

  // 실시간 구독
  useEffect(() => {
    if (!classCode) { setLoading(false); return }
    const unsub = subscribeBoardPosts(classCode, posts => {
      setPosts(posts)
      setLoading(false)
    })
    return unsub
  }, [classCode])

  const handleLayoutChange = async (l: BoardLayout) => {
    setLayout(l)
    if (classCode) await upsertBoardSettings(classCode, { layout: l })
  }

  const handleApprovalToggle = async () => {
    const next = !requireApproval
    setRequireApproval(next)
    if (classCode) await upsertBoardSettings(classCode, { requireApproval: next })
  }

  const handleNewPost = async (content: string, color: PostColor, emoji?: string) => {
    if (!classCode || !userId) return
    await createBoardPost(
      classCode, userId,
      userProfile?.displayName ?? '익명',
      content, color, emoji, requireApproval && !isTeacher,
    )
  }

  const handleApprove = (postId: string) => updatePostStatus(postId, 'approved')
  const handleReject = (postId: string) => updatePostStatus(postId, 'rejected')
  const handlePin = (post: BoardPost) => pinPost(post.id, !post.isPinned)
  const handleDelete = (postId: string) => deleteBoardPost(postId)
  const handleReact = (post: BoardPost, emoji: string) => {
    const hasReacted = (post.reactions[emoji] ?? []).includes(userId)
    reactToPost(post.id, emoji, userId, hasReacted)
  }

  // 필터된 포스트
  const visiblePosts = posts.filter(p => {
    if (!isTeacher) {
      return p.status === 'approved' || p.authorId === userId
    }
    if (filter === 'pending') return p.status === 'pending'
    if (filter === 'approved') return p.status === 'approved'
    return true
  })

  const pendingCount = posts.filter(p => p.status === 'pending').length

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      {showNewPost && (
        <NewPostModal
          onClose={() => setShowNewPost(false)}
          onSubmit={handleNewPost}
        />
      )}

      <main className="px-4 py-6 md:py-8">
        <div className="max-w-6xl mx-auto">
          {/* 헤더 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">도구함</Link>
                <span>/</span>
                <span className="text-violet-500 font-bold">BOARD</span>
              </div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">🧩 협업 보드</h1>
              <p className="text-sm text-[var(--text-muted)] mt-1">학생 의견을 실시간으로 수집하고 공유</p>
            </div>

            <div className="flex items-center gap-2">
              {/* 레이아웃 토글 */}
              {isTeacher && (
                <div className="flex gap-1 bg-[var(--bg-elevated)] rounded-xl p-1">
                  <button onClick={() => handleLayoutChange('wall')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${layout === 'wall' ? 'bg-violet-500 text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>
                    담벼락
                  </button>
                  <button onClick={() => handleLayoutChange('grid')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${layout === 'grid' ? 'bg-violet-500 text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>
                    그리드
                  </button>
                </div>
              )}

              {/* 게시물 작성 */}
              {classCode && (
                <button
                  onClick={() => setShowNewPost(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-violet-500 hover:bg-violet-400 text-white font-bold rounded-xl text-sm transition-colors shadow-lg shadow-violet-500/20"
                >
                  + 게시하기
                </button>
              )}
            </div>
          </div>

          {/* 클래스 없음 */}
          {!classCode && !loading && (
            <div className="text-center py-24">
              <div className="text-5xl mb-4">🏫</div>
              <div className="text-[var(--text-muted)] text-sm mb-6">클래스에 참여하면 협업 보드를 사용할 수 있습니다</div>
              <Link href="/classroom/setup" className="inline-flex items-center gap-2 px-6 py-3 bg-violet-500 hover:bg-violet-400 text-white font-bold rounded-2xl text-sm transition-colors">
                클래스 만들기
              </Link>
            </div>
          )}

          {classCode && (
            <>
              {/* 선생님 설정 바 */}
              {isTeacher && (
                <div className="flex flex-wrap items-center gap-3 mb-5 p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {/* 승인 게이트 토글 */}
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <div
                      onClick={handleApprovalToggle}
                      className={`relative w-10 h-5 rounded-full transition-colors ${requireApproval ? 'bg-violet-500' : 'bg-slate-300'}`}
                    >
                      <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${requireApproval ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                    <span className="text-xs text-[var(--text-muted)] font-medium">승인 게이트</span>
                  </label>

                  {/* 필터 */}
                  <div className="flex gap-1 ml-auto">
                    {(['all', 'pending', 'approved'] as const).map(f => (
                      <button key={f} onClick={() => setFilter(f)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${filter === f ? 'bg-violet-500 text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>
                        {f === 'all' ? `전체 (${posts.length})` : f === 'pending' ? `대기 (${pendingCount})` : `승인됨`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 로딩 */}
              {loading && (
                <div className={`grid gap-3 ${layout === 'wall' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'}`}>
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-36 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
                  ))}
                </div>
              )}

              {/* 빈 상태 */}
              {!loading && visiblePosts.length === 0 && (
                <div className="text-center py-24">
                  <div className="text-5xl mb-4">🧩</div>
                  <div className="text-[var(--text-muted)] text-sm mb-6">
                    {isTeacher ? '아직 게시물이 없습니다' : '첫 번째 의견을 남겨보세요!'}
                  </div>
                  <button
                    onClick={() => setShowNewPost(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-violet-500 hover:bg-violet-400 text-white font-bold rounded-2xl text-sm transition-colors"
                  >
                    + 게시하기
                  </button>
                </div>
              )}

              {/* 담벼락 레이아웃 (masonry-like) */}
              {!loading && visiblePosts.length > 0 && layout === 'wall' && (
                <div className="columns-2 sm:columns-3 md:columns-4 gap-3 space-y-3">
                  {visiblePosts.map(post => (
                    <div key={post.id} className="break-inside-avoid mb-3">
                      <PostCard
                        post={post}
                        isTeacher={isTeacher}
                        userId={userId}
                        onApprove={() => handleApprove(post.id)}
                        onReject={() => handleReject(post.id)}
                        onPin={() => handlePin(post)}
                        onDelete={() => handleDelete(post.id)}
                        onReact={emoji => handleReact(post, emoji)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* 그리드 레이아웃 */}
              {!loading && visiblePosts.length > 0 && layout === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {visiblePosts.map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isTeacher={isTeacher}
                      userId={userId}
                      onApprove={() => handleApprove(post.id)}
                      onReject={() => handleReject(post.id)}
                      onPin={() => handlePin(post)}
                      onDelete={() => handleDelete(post.id)}
                      onReact={emoji => handleReact(post, emoji)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
