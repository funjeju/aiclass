'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'

interface Submission {
  id: string
  studentName: string
  content: string
  status: string
  score?: number
  feedback?: string
  submittedAt: any
}

export default function ReviewPage() {
  const { taskId, subId } = useParams<{ taskId: string; subId: string }>()
  const { user } = useAuth()
  const router = useRouter()

  const [sub, setSub] = useState<Submission | null>(null)
  const [score, setScore] = useState('')
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 제출 데이터를 task submissions에서 로드
    fetch(`/api/track/tasks/${taskId}/submissions`)
      .then(r => r.json())
      .then(data => {
        const found = data.submissions?.find((s: any) => s.id === subId)
        if (found) {
          setSub(found)
          setScore(found.score?.toString() || '')
          setFeedback(found.feedback || '')
        }
        setLoading(false)
      })
  }, [taskId, subId])

  const handleReturn = async () => {
    if (!user) return
    setSaving(true)
    try {
      const token = await user.getIdToken()
      await fetch(`/api/track/submissions/${subId}/feedback`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ score: score ? Number(score) : null, feedback }),
      })
      router.push(`/track/${taskId}`)
    } finally { setSaving(false) }
  }

  const formatDate = (ts: any) => {
    if (!ts) return ''
    const d = ts._seconds ? new Date(ts._seconds * 1000) : new Date(ts)
    return d.toLocaleString('ko-KR')
  }

  if (loading) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)] animate-pulse">로딩 중...</div></div>
  if (!sub) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)]">제출물을 찾을 수 없습니다</div></div>

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/track" className="hover:text-white transition-colors">TRACK</Link>
          <span>/</span>
          <Link href={`/track/${taskId}`} className="hover:text-white transition-colors">과제</Link>
          <span>/</span>
          <span className="text-blue-400 font-bold">{sub.studentName} 검토</span>
        </div>

        {/* 제출 내용 */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="font-black text-[var(--text-primary)]">{sub.studentName}</div>
            <div className="text-xs text-[var(--text-muted)]">{formatDate(sub.submittedAt)}</div>
          </div>
          <div className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{sub.content}</div>
        </div>

        {/* 피드백 */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col gap-4">
          <div className="text-sm font-black text-[var(--text-muted)]">피드백 & 채점</div>

          <div>
            <label className="text-xs text-[var(--text-muted)] mb-1 block">점수 (선택)</label>
            <input
              type="number"
              value={score}
              onChange={e => setScore(e.target.value)}
              placeholder="100"
              min="0"
              className="w-32 text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-blue-500"
            />
          </div>

          {/* 빠른 스탬프 */}
          <div>
            <label className="text-xs text-[var(--text-muted)] mb-2 block">빠른 피드백</label>
            <div className="flex flex-wrap gap-2">
              {['참 잘했어요! 👏', '노력했어요 💪', '더 잘할 수 있어요 📚', '확인했습니다 ✅'].map(stamp => (
                <button
                  key={stamp}
                  onClick={() => setFeedback(stamp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border ${feedback === stamp ? 'bg-blue-500/20 border-blue-500/30 text-blue-300' : 'bg-[var(--bg-elevated-2)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'}`}
                >
                  {stamp}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--text-muted)] mb-1 block">코멘트</label>
            <textarea
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="학생에게 전달할 피드백을 입력하세요"
              rows={4}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <button
            onClick={handleReturn}
            disabled={saving}
            className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50"
          >
            {saving ? '반환 중...' : '✅ 피드백 반환'}
          </button>
        </div>
      </main>
    </div>
  )
}
