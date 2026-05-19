'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getTrackTask, getMySubmission, getTaskSubmissions } from '@/lib/track'
import type { TrackTask, TrackSubmission } from '@/types/track'

function formatDate(ts: any): string {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const SUB_CLS: Record<TrackSubmission['status'], string> = {
  submitted: 'bg-blue-500/20 text-blue-300',
  late: 'bg-orange-500/20 text-orange-300',
  returned: 'bg-emerald-500/20 text-emerald-300',
  graded: 'bg-purple-500/20 text-purple-300',
}
const SUB_LABEL: Record<TrackSubmission['status'], string> = {
  submitted: '제출됨',
  late: '늦은 제출',
  returned: '반환됨',
  graded: '채점됨',
}

export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [task, setTask] = useState<TrackTask | null>(null)
  const [mySubmission, setMySubmission] = useState<TrackSubmission | null>(null)
  const [submissions, setSubmissions] = useState<TrackSubmission[]>([])
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  const isTeacher = userProfile?.role === 'teacher'
  const studentId = user?.uid || ''
  const studentName = userProfile?.studentName || userProfile?.displayName || '학생'
  const classCode = userProfile?.classCode || ''

  useEffect(() => {
    const load = async () => {
      const t = await getTrackTask(taskId)
      setTask(t)
      if (isTeacher) {
        const subs = await getTaskSubmissions(taskId)
        setSubmissions(subs)
      } else if (studentId) {
        const my = await getMySubmission(taskId, studentId)
        setMySubmission(my)
        if (my) setContent(my.content)
      }
      setLoading(false)
    }
    load()
  }, [taskId, isTeacher, studentId])

  const handleSubmit = async () => {
    if (!content.trim() || !user || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/track/tasks/${taskId}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, studentName, classCode, content, attachments: [] }),
      })
      const data = await res.json()
      setMySubmission({ id: data.submissionId, taskId, classCode, studentId, studentName, content, attachments: [], status: 'submitted', submittedAt: new Date() })
    } finally { setSubmitting(false) }
  }

  const handlePublish = async () => {
    if (!user || !task) return
    const token = await user.getIdToken()
    await fetch(`/api/track/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: task.status === 'published' ? 'draft' : 'published' }),
    })
    setTask(t => t ? { ...t, status: t.status === 'published' ? 'draft' : 'published' } : t)
  }

  const handleDelete = async () => {
    if (!user || !confirm('이 과제를 삭제하시겠습니까?')) return
    const token = await user.getIdToken()
    await fetch(`/api/track/tasks/${taskId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    router.push('/track')
  }

  if (loading) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)] animate-pulse">로딩 중...</div></div>
  if (!task) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)]">과제를 찾을 수 없습니다</div></div>

  const submittedCount = submissions.length
  const returnedCount = submissions.filter(s => s.status === 'returned' || s.status === 'graded').length

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/track" className="hover:text-white transition-colors">TRACK</Link>
          <span>/</span>
          <span className="text-blue-400 font-bold truncate">{task.title}</span>
        </div>

        {/* 과제 내용 */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mb-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h1 className="text-xl font-black text-[var(--text-primary)]">{task.title}</h1>
            {isTeacher && (
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={handlePublish}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${task.status === 'published' ? 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30' : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white'}`}
                >
                  {task.status === 'published' ? '게시 중' : '게시하기'}
                </button>
                <button onClick={handleDelete} className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">삭제</button>
              </div>
            )}
          </div>
          {task.dueDate && (
            <div className="text-xs text-[var(--text-muted)] mb-3">📅 마감: {formatDate(task.dueDate)} {task.allowLate && '· 늦은 제출 허용'}</div>
          )}
          {task.points && <div className="text-xs text-[var(--text-muted)] mb-3">🏆 {task.points}점</div>}
          {task.description && (
            <div className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{task.description}</div>
          )}
        </div>

        {/* 교사: 제출 현황 */}
        {isTeacher && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-black text-[var(--text-muted)]">제출 현황</h2>
              <div className="text-xs text-[var(--text-muted)]">
                {submittedCount}명 제출 · {returnedCount}명 반환
              </div>
            </div>
            {submissions.length === 0 ? (
              <div className="text-center py-12 text-[var(--text-muted)] text-sm">아직 제출한 학생이 없습니다</div>
            ) : (
              <div className="flex flex-col gap-2">
                {submissions.map(sub => (
                  <Link
                    key={sub.id}
                    href={`/track/${taskId}/review/${sub.id}`}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-blue-500/40 transition-all group"
                  >
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated-2)] flex items-center justify-center text-sm font-black text-[var(--text-muted)] shrink-0">
                      {sub.studentName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--text-primary)] text-sm group-hover:text-blue-300 transition-colors">{sub.studentName}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${SUB_CLS[sub.status]}`}>{SUB_LABEL[sub.status]}</span>
                        {sub.score !== undefined && sub.score !== null && (
                          <span className="text-xs text-purple-400 font-bold">{sub.score}점</span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">{sub.content}</div>
                    </div>
                    <span className="text-xs text-[var(--text-muted)] shrink-0">{formatDate(sub.submittedAt).split(' ').slice(-1)[0]}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 학생: 제출 */}
        {!isTeacher && (
          <div>
            {mySubmission ? (
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${SUB_CLS[mySubmission.status]}`}>{SUB_LABEL[mySubmission.status]}</span>
                  <span className="text-xs text-[var(--text-muted)]">{formatDate(mySubmission.submittedAt)}</span>
                  {mySubmission.score !== undefined && mySubmission.score !== null && (
                    <span className="text-xs text-purple-400 font-bold ml-auto">{mySubmission.score}점</span>
                  )}
                </div>
                <div className="text-sm text-[var(--text-primary)] whitespace-pre-wrap mb-3">{mySubmission.content}</div>
                {mySubmission.feedback && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
                    💬 선생님 피드백: {mySubmission.feedback}
                  </div>
                )}
                <div className="mt-3 text-center">
                  <button
                    onClick={() => setMySubmission(null)}
                    className="text-xs text-[var(--text-muted)] hover:text-white transition-colors"
                  >
                    수정하기
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="과제 내용을 입력하세요"
                  rows={8}
                  className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-blue-500 resize-none"
                />
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !content.trim()}
                  className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50"
                >
                  {submitting ? '제출 중...' : '📤 제출하기'}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
