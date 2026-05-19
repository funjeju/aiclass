'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { onDiscussionChange, createDiscussion, submitDiscussionResponse, closeDiscussion } from '@/lib/engage'
import type { DiscussionSession } from '@/types/engage'

const LEVELS = [
  { value: 'green', emoji: '✅', label: '완전 이해', color: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30' },
  { value: 'yellow', emoji: '⚠️', label: '조금 헷갈림', color: 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/30' },
  { value: 'red', emoji: '❌', label: '잘 모름', color: 'bg-red-500/20 border-red-500/40 text-red-300 hover:bg-red-500/30' },
] as const

export default function UnderstandCheckPage() {
  const searchParams = useSearchParams()
  const classCode = searchParams.get('classCode') || ''
  const { user, userProfile } = useAuth()

  const isTeacher = userProfile?.role === 'teacher'
  const studentId = user?.uid || 'anonymous'
  const studentName = userProfile?.studentName || userProfile?.displayName || '익명'

  const [discussion, setDiscussion] = useState<DiscussionSession | null>(null)
  const [discussionId, setDiscussionId] = useState<string | null>(null)
  const [myValue, setMyValue] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    if (!classCode) return
    import('@/lib/engage').then(({ getActiveDiscussion }) => {
      getActiveDiscussion(classCode).then(d => {
        if (d && d.type === 'traffic_light') { setDiscussion(d); setDiscussionId(d.id) }
      })
    })
  }, [classCode])

  useEffect(() => {
    if (!discussionId) return
    return onDiscussionChange(discussionId, d => { setDiscussion(d) })
  }, [discussionId])

  const start = async () => {
    if (!user) return
    setStarting(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/engage/discussions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classCode, type: 'traffic_light', topic: '현재 이해도를 표시해주세요', title: '이해도 체크' }),
      })
      const data = await res.json()
      setDiscussionId(data.discussionId)
    } finally { setStarting(false) }
  }

  const submit = async (value: string) => {
    if (!discussionId || myValue) return
    setMyValue(value)
    await submitDiscussionResponse(discussionId, studentId, { value, studentName, answeredAt: null })
  }

  const responses = discussion ? Object.values(discussion.responses) : []
  const counts = { green: 0, yellow: 0, red: 0 } as Record<string, number>
  responses.forEach(r => { counts[String(r.value)] = (counts[String(r.value)] || 0) + 1 })
  const total = responses.length

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">이해도 체크</span>
        </div>

        <h1 className="text-lg font-black text-[var(--text-primary)] mb-2">실시간 이해도 체크</h1>
        <p className="text-xs text-[var(--text-muted)] mb-6">수업 중 언제든지 학생들의 이해도를 즉시 확인하세요</p>

        {/* 교사: 시작 버튼 */}
        {isTeacher && !discussionId && (
          <button onClick={start} disabled={starting}
            className="w-full py-3 bg-pink-500 hover:bg-pink-400 text-white font-bold rounded-2xl text-sm transition-colors disabled:opacity-50 mb-4">
            {starting ? '시작 중...' : '✅ 이해도 체크 시작'}
          </button>
        )}

        {/* 학생: 선택 버튼 */}
        {!isTeacher && discussion?.status === 'active' && !myValue && (
          <div className="flex flex-col gap-3">
            {LEVELS.map(l => (
              <button key={l.value} onClick={() => submit(l.value)}
                className={`w-full py-4 rounded-2xl border font-bold text-lg transition-all ${l.color}`}>
                {l.emoji} {l.label}
              </button>
            ))}
          </div>
        )}

        {!isTeacher && myValue && (
          <div className="text-center py-8">
            <div className="text-3xl mb-2">{LEVELS.find(l => l.value === myValue)?.emoji}</div>
            <div className="text-sm text-[var(--text-primary)] font-bold">응답 완료</div>
          </div>
        )}

        {!isTeacher && !discussion && (
          <div className="text-center py-12 text-[var(--text-muted)] text-sm">선생님이 시작하면 참여할 수 있습니다</div>
        )}

        {/* 교사: 실시간 결과 */}
        {isTeacher && discussion && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-3">
              {LEVELS.map(l => {
                const count = counts[l.value] || 0
                const pct = total > 0 ? Math.round(count / total * 100) : 0
                return (
                  <div key={l.value} className={`flex-1 p-4 rounded-2xl border text-center ${l.color}`}>
                    <div className="text-2xl mb-1">{l.emoji}</div>
                    <div className="text-2xl font-black">{count}</div>
                    <div className="text-[10px] opacity-70">{pct}%</div>
                  </div>
                )
              })}
            </div>
            <div className="text-center text-xs text-[var(--text-muted)]">{total}명 응답</div>
            {discussion.status === 'active' ? (
              <button onClick={() => closeDiscussion(discussion.id)}
                className="w-full py-2.5 rounded-xl border border-[var(--border-default)] text-xs text-[var(--text-muted)] hover:text-red-400 transition-colors">
                종료
              </button>
            ) : (
              <button onClick={start} className="w-full py-2.5 rounded-xl bg-pink-500/20 border border-pink-500/30 text-pink-300 text-xs font-bold transition-colors">
                다시 시작
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
