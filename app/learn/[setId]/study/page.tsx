'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/providers/AuthProvider'
import { getLearnCards, getLearnSet } from '@/lib/learn'
import type { LearnCard, LearnSet } from '@/types/learn'

type Rating = 'again' | 'good' | 'easy'

export default function StudyPage() {
  const { setId } = useParams<{ setId: string }>()
  const { user, userProfile } = useAuth()

  const [set, setSet] = useState<LearnSet | null>(null)
  const [cards, setCards] = useState<LearnCard[]>([])
  const [queue, setQueue] = useState<LearnCard[]>([])
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ again: 0, good: 0, easy: 0 })

  const studentId = user?.uid || 'anonymous'
  const studentName = userProfile?.studentName || userProfile?.displayName || '익명'
  const classCode = userProfile?.classCode || ''

  useEffect(() => {
    Promise.all([getLearnSet(setId), getLearnCards(setId)]).then(([s, c]) => {
      setSet(s)
      const shuffled = [...c].sort(() => Math.random() - 0.5)
      setCards(shuffled)
      setQueue(shuffled)
      setLoading(false)
    })
  }, [setId])

  const current = queue[idx]

  const rate = useCallback(async (rating: Rating) => {
    const isCorrect = rating !== 'again'
    setStats(s => ({ ...s, [rating]: s[rating] + 1 }))

    // 서버에 진도 기록
    fetch('/api/learn/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        setId, studentId, studentName, classCode,
        cardId: current.id, isCorrect, totalCards: cards.length,
      }),
    }).catch(() => {})

    if (rating === 'again') {
      // 오답 카드 — 뒤에 다시 추가
      setQueue(q => [...q, current])
    }

    setFlipped(false)
    setTimeout(() => {
      if (idx + 1 >= queue.length - (rating === 'again' ? 0 : 0)) {
        const nextIdx = idx + 1
        if (nextIdx >= queue.length + (rating === 'again' ? 1 : 0)) {
          setDone(true)
        } else {
          setIdx(nextIdx)
        }
      } else {
        setIdx(i => i + 1)
      }
    }, 150)
  }, [current, idx, queue, setId, studentId, studentName, classCode, cards.length])

  useEffect(() => {
    if (idx >= queue.length && queue.length > 0) setDone(true)
  }, [idx, queue.length])

  if (loading) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] animate-pulse">로딩 중...</div>
    </div>
  )

  if (done) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex flex-col items-center justify-center gap-6 px-4">
      <div className="text-5xl">🎉</div>
      <h2 className="text-2xl font-black text-[var(--text-primary)]">학습 완료!</h2>
      <div className="flex gap-6 text-center">
        <div><div className="text-2xl font-black text-emerald-400">{stats.easy}</div><div className="text-xs text-[var(--text-muted)]">완벽</div></div>
        <div><div className="text-2xl font-black text-blue-400">{stats.good}</div><div className="text-xs text-[var(--text-muted)]">알겠음</div></div>
        <div><div className="text-2xl font-black text-red-400">{stats.again}</div><div className="text-xs text-[var(--text-muted)]">다시</div></div>
      </div>
      <div className="flex gap-3">
        <button
          onClick={() => { const s = [...cards].sort(() => Math.random() - 0.5); setQueue(s); setIdx(0); setFlipped(false); setDone(false); setStats({ again: 0, good: 0, easy: 0 }) }}
          className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl text-sm"
        >
          다시 학습
        </button>
        <Link href={`/learn/${setId}`} className="px-6 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] font-bold rounded-2xl text-sm hover:text-white transition-colors">
          돌아가기
        </Link>
      </div>
    </div>
  )

  if (!current) return null

  const progress = cards.length > 0 ? Math.min(100, (idx / cards.length) * 100) : 0

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans flex flex-col">
      {/* 상단 */}
      <div className="px-4 py-4 flex items-center gap-4">
        <Link href={`/learn/${setId}`} className="text-[var(--text-muted)] hover:text-white text-xs transition-colors">← 돌아가기</Link>
        <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs text-[var(--text-muted)] shrink-0">{Math.min(idx + 1, cards.length)}/{cards.length}</span>
      </div>

      {/* 카드 */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 gap-6">
        <div
          onClick={() => setFlipped(f => !f)}
          className="w-full max-w-lg cursor-pointer select-none"
          style={{ perspective: '1000px' }}
        >
          <div
            className="relative w-full transition-transform duration-500"
            style={{
              transformStyle: 'preserve-3d',
              transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              minHeight: '240px',
            }}
          >
            {/* 앞면 */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-3xl bg-[var(--bg-elevated)] border border-[var(--border-default)] backface-hidden"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="text-[10px] text-[var(--text-muted)] mb-4 font-bold">앞면 — 탭해서 뒤집기</div>
              <div className="text-2xl font-black text-[var(--text-primary)] text-center leading-relaxed">{current.front}</div>
              {current.hint && !flipped && (
                <div className="mt-4 text-xs text-[var(--text-muted)] bg-[var(--bg-elevated-2)] rounded-xl px-3 py-1.5">💡 {current.hint}</div>
              )}
            </div>
            {/* 뒷면 */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-3xl bg-emerald-900/20 border border-emerald-500/30 backface-hidden"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              <div className="text-[10px] text-emerald-400 mb-4 font-bold">뒷면</div>
              <div className="text-2xl font-black text-[var(--text-primary)] text-center leading-relaxed">{current.back}</div>
            </div>
          </div>
        </div>

        {/* 평가 버튼 */}
        {flipped ? (
          <div className="flex gap-3 w-full max-w-lg">
            <button
              onClick={() => rate('again')}
              className="flex-1 py-3 rounded-2xl bg-red-500/20 border border-red-500/30 text-red-300 font-bold text-sm hover:bg-red-500/30 transition-colors"
            >
              😕 다시
            </button>
            <button
              onClick={() => rate('good')}
              className="flex-1 py-3 rounded-2xl bg-blue-500/20 border border-blue-500/30 text-blue-300 font-bold text-sm hover:bg-blue-500/30 transition-colors"
            >
              🙂 알겠음
            </button>
            <button
              onClick={() => rate('easy')}
              className="flex-1 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-sm hover:bg-emerald-500/30 transition-colors"
            >
              😄 완벽
            </button>
          </div>
        ) : (
          <button
            onClick={() => setFlipped(true)}
            className="px-8 py-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] font-bold rounded-2xl text-sm hover:text-white transition-colors"
          >
            뒤집기
          </button>
        )}
      </div>
    </div>
  )
}
