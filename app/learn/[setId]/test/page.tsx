'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/providers/AuthProvider'
import { getLearnCards, getLearnSet } from '@/lib/learn'
import type { LearnCard, LearnSet } from '@/types/learn'

interface TestQuestion {
  card: LearnCard
  type: 'choice' | 'short'
  options?: string[]
  correctOption?: number
}

function buildTest(cards: LearnCard[]): TestQuestion[] {
  const shuffled = [...cards].sort(() => Math.random() - 0.5).slice(0, Math.min(10, cards.length))
  return shuffled.map(card => {
    if (cards.length >= 4 && Math.random() > 0.4) {
      // 선택형: 정답 + 오답 3개
      const others = cards.filter(c => c.id !== card.id).sort(() => Math.random() - 0.5).slice(0, 3)
      const options = [card.back, ...others.map(c => c.back)].sort(() => Math.random() - 0.5)
      const correctOption = options.indexOf(card.back)
      return { card, type: 'choice' as const, options, correctOption }
    }
    return { card, type: 'short' as const }
  })
}

export default function TestPage() {
  const { setId } = useParams<{ setId: string }>()
  const { user, userProfile } = useAuth()
  const [set, setSet] = useState<LearnSet | null>(null)
  const [cards, setCards] = useState<LearnCard[]>([])
  const [questions, setQuestions] = useState<TestQuestion[]>([])
  const [answers, setAnswers] = useState<(number | string | null)[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)

  const studentId = user?.uid || 'anonymous'
  const studentName = userProfile?.studentName || userProfile?.displayName || '익명'
  const classCode = userProfile?.classCode || ''

  useEffect(() => {
    Promise.all([getLearnSet(setId), getLearnCards(setId)]).then(([s, c]) => {
      setSet(s)
      setCards(c)
      const qs = buildTest(c)
      setQuestions(qs)
      setAnswers(new Array(qs.length).fill(null))
      setLoading(false)
    })
  }, [setId])

  const handleChoiceAnswer = (qi: number, optIdx: number) => {
    if (submitted) return
    setAnswers(a => a.map((v, i) => i === qi ? optIdx : v))
  }

  const handleShortAnswer = (qi: number, val: string) => {
    if (submitted) return
    setAnswers(a => a.map((v, i) => i === qi ? val : v))
  }

  const handleSubmit = async () => {
    setSubmitted(true)
    // 진도 업데이트
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      let isCorrect = false
      if (q.type === 'choice') {
        isCorrect = answers[i] === q.correctOption
      } else {
        const ans = String(answers[i] || '').trim().toLowerCase()
        const correct = q.card.back.trim().toLowerCase()
        isCorrect = ans === correct || correct.includes(ans) || ans.includes(correct)
      }
      fetch('/api/learn/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setId, studentId, studentName, classCode, cardId: q.card.id, isCorrect, totalCards: cards.length }),
      }).catch(() => {})
    }
  }

  const score = submitted
    ? questions.reduce((acc, q, i) => {
        if (q.type === 'choice') return acc + (answers[i] === q.correctOption ? 1 : 0)
        const ans = String(answers[i] || '').trim().toLowerCase()
        const correct = q.card.back.trim().toLowerCase()
        return acc + (ans === correct || correct.includes(ans) || ans.includes(correct) ? 1 : 0)
      }, 0)
    : 0

  if (loading) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] animate-pulse">테스트 생성 중...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <div className="px-4 py-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
        <Link href={`/learn/${setId}`} className="text-[var(--text-muted)] hover:text-white text-xs transition-colors">← 돌아가기</Link>
        <div className="text-sm font-black text-[var(--text-primary)]">📝 테스트 — {set?.title}</div>
        <div className="text-xs text-[var(--text-muted)]">{questions.length}문제</div>
      </div>

      <main className="px-4 py-6 max-w-2xl mx-auto">
        {/* 결과 요약 */}
        {submitted && (
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 mb-6 text-center">
            <div className="text-3xl font-black text-emerald-400 mb-1">{score}/{questions.length}</div>
            <div className="text-sm text-[var(--text-primary)] font-bold">
              {score === questions.length ? '완벽합니다! 🎉' : score >= questions.length * 0.8 ? '잘했어요! 👍' : '더 연습해봐요 💪'}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">{Math.round(score / questions.length * 100)}점</div>
            <button
              onClick={() => { const qs = buildTest(cards); setQuestions(qs); setAnswers(new Array(qs.length).fill(null)); setSubmitted(false) }}
              className="mt-3 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl text-sm"
            >
              다시 테스트
            </button>
          </div>
        )}

        <div className="flex flex-col gap-5 mb-6">
          {questions.map((q, qi) => {
            let isCorrect = false
            if (submitted) {
              if (q.type === 'choice') isCorrect = answers[qi] === q.correctOption
              else {
                const ans = String(answers[qi] || '').trim().toLowerCase()
                const correct = q.card.back.trim().toLowerCase()
                isCorrect = ans === correct || correct.includes(ans) || ans.includes(correct)
              }
            }
            return (
              <div key={q.card.id} className={`p-4 rounded-2xl border ${submitted ? (isCorrect ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5') : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'}`}>
                <div className="flex items-start gap-2 mb-3">
                  <span className="text-xs font-black text-[var(--text-muted)] shrink-0 mt-0.5">Q{qi + 1}</span>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{q.card.front}</div>
                  {submitted && (
                    <span className="ml-auto text-lg shrink-0">{isCorrect ? '✅' : '❌'}</span>
                  )}
                </div>

                {q.type === 'choice' && q.options && (
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => {
                      const isSelected = answers[qi] === oi
                      const isAnswer = oi === q.correctOption
                      let cls = 'bg-[var(--bg-elevated-2)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                      if (submitted) {
                        if (isAnswer) cls = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        else if (isSelected && !isAnswer) cls = 'bg-red-500/15 border-red-500/40 text-red-300'
                      } else if (isSelected) {
                        cls = 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                      }
                      return (
                        <button
                          key={oi}
                          onClick={() => handleChoiceAnswer(qi, oi)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold text-left transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                )}

                {q.type === 'short' && (
                  <div>
                    <input
                      type="text"
                      value={answers[qi] as string || ''}
                      onChange={e => handleShortAnswer(qi, e.target.value)}
                      placeholder="답을 입력하세요"
                      disabled={submitted}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-orange-500 disabled:opacity-70"
                    />
                    {submitted && !isCorrect && (
                      <div className="mt-1 text-xs text-emerald-400">정답: {q.card.back}</div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {!submitted && (
          <button
            onClick={handleSubmit}
            disabled={answers.some(a => a === null || a === '')}
            className="w-full py-3 bg-orange-500 hover:bg-orange-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50"
          >
            📝 제출하기
          </button>
        )}
      </main>
    </div>
  )
}
