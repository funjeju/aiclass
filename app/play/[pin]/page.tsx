'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/providers/AuthProvider'
import { onSessionChange } from '@/lib/engage'
import type { EngageSession } from '@/types/engage'

type Phase = 'join' | 'waiting' | 'question' | 'answered' | 'ended'

interface QuestionData {
  id: string
  type: 'multiple' | 'ox' | 'short'
  question: string
  options?: { id: string; text: string }[]
  timeLimit?: number
  points: number
  hint?: string
}

export default function PlayPage() {
  const { pin } = useParams<{ pin: string }>()
  const { user, userProfile } = useAuth()

  const [phase, setPhase] = useState<Phase>('join')
  const [studentName, setStudentName] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [session, setSession] = useState<EngageSession | null>(null)
  const [questions, setQuestions] = useState<QuestionData[]>([])
  const [quizTitle, setQuizTitle] = useState('')
  const [currentAnswer, setCurrentAnswer] = useState<string>('')
  const [result, setResult] = useState<{ isCorrect: boolean; score: number; explanation?: string } | null>(null)
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [totalScore, setTotalScore] = useState(0)
  const [joining, setJoining] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const answeredQs = useRef<Set<string>>(new Set())

  const displayName = userProfile?.studentName || userProfile?.displayName || studentName

  // PIN 참여
  const joinSession = async () => {
    const name = displayName || studentName
    if (!name.trim()) { setError('이름을 입력해주세요'); return }
    setJoining(true)
    setError('')
    try {
      const res = await fetch('/api/engage/sessions/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '참여 실패'); return }
      setSessionId(data.sessionId)
      setQuestions(data.questions)
      setQuizTitle(data.quizTitle)
      setPhase('waiting')
    } catch {
      setError('네트워크 오류가 발생했습니다')
    } finally {
      setJoining(false)
    }
  }

  // 세션 실시간 구독
  useEffect(() => {
    if (!sessionId) return
    return onSessionChange(sessionId, s => {
      setSession(s)
      if (!s) return
      if (s.status === 'ended') {
        setPhase('ended')
      } else if (s.status === 'in_progress') {
        const currentQ = questions[s.currentQuestion]
        if (!currentQ) return
        if (answeredQs.current.has(currentQ.id)) {
          setPhase('answered')
        } else {
          setCurrentAnswer('')
          setResult(null)
          setPhase('question')
          // 타이머
          if (currentQ.timeLimit) {
            setTimeLeft(currentQ.timeLimit)
          } else {
            setTimeLeft(null)
          }
        }
      }
    })
  }, [sessionId, questions])

  // 타이머
  useEffect(() => {
    if (timeLeft === null || phase !== 'question') return
    if (timeLeft <= 0) { setPhase('answered'); return }
    timerRef.current = setTimeout(() => setTimeLeft(t => (t !== null ? t - 1 : null)), 1000)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [timeLeft, phase])

  const currentQ = session ? questions[session.currentQuestion] : null

  // 답변 제출
  const submitAnswer = async (answer: string) => {
    if (!sessionId || !currentQ || submitting) return
    if (answeredQs.current.has(currentQ.id)) return
    setSubmitting(true)
    const timeSpent = currentQ.timeLimit ? currentQ.timeLimit - (timeLeft ?? 0) : 0
    try {
      const res = await fetch(`/api/engage/sessions/${sessionId}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user?.uid || 'anonymous',
          studentName: displayName,
          questionId: currentQ.id,
          answer,
          timeSpent,
        }),
      })
      const data = await res.json()
      answeredQs.current.add(currentQ.id)
      setResult({ isCorrect: data.isCorrect, score: data.score, explanation: data.explanation })
      if (data.isCorrect) setTotalScore(s => s + data.score)
      setPhase('answered')
    } finally {
      setSubmitting(false)
    }
  }

  // ── 렌더 ──────────────────────────────────────────────────────────────────

  if (phase === 'join') {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center px-4 font-sans">
        <div className="w-full max-w-xs">
          <div className="text-center mb-8">
            <div className="text-4xl mb-2">🎮</div>
            <div className="text-2xl font-black text-white tracking-widest">{String(pin)}</div>
            <div className="text-xs text-white/40 mt-1">참여 코드</div>
          </div>
          {!user && (
            <input
              type="text"
              value={studentName}
              onChange={e => setStudentName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && joinSession()}
              placeholder="이름을 입력하세요"
              className="w-full mb-3 px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 outline-none focus:border-pink-500 text-center font-bold"
            />
          )}
          {error && <div className="text-red-400 text-xs text-center mb-3">{error}</div>}
          <button
            onClick={joinSession}
            disabled={joining}
            className="w-full py-4 rounded-2xl bg-pink-500 hover:bg-pink-400 text-white font-black text-lg transition-colors disabled:opacity-50"
          >
            {joining ? '참여 중...' : '참여하기'}
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'waiting') {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-4 font-sans">
        <div className="text-5xl animate-bounce">⏳</div>
        <div className="text-white font-bold text-center">
          <div className="text-lg mb-1">{quizTitle}</div>
          <div className="text-sm text-white/40">선생님이 시작할 때까지 기다려주세요</div>
        </div>
        <div className="text-xs text-white/30 mt-4">
          {displayName} 으로 참여 중
        </div>
      </div>
    )
  }

  if (phase === 'question' && currentQ) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col font-sans px-4 py-6">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs text-white/40">
            Q{(session?.currentQuestion ?? 0) + 1}/{questions.length}
          </div>
          {timeLeft !== null && (
            <div className={`text-xl font-black ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
              {timeLeft}
            </div>
          )}
          <div className="text-xs text-white/40">{totalScore}점</div>
        </div>

        {/* 타임바 */}
        {currentQ.timeLimit && timeLeft !== null && (
          <div className="h-1 rounded-full bg-white/10 mb-6 overflow-hidden">
            <div
              className="h-full bg-pink-500 transition-all duration-1000 linear"
              style={{ width: `${(timeLeft / currentQ.timeLimit) * 100}%` }}
            />
          </div>
        )}

        {/* 문제 */}
        <div className="flex-1 flex flex-col">
          <div className="text-white font-bold text-lg text-center mb-8 leading-relaxed">
            {currentQ.question}
          </div>

          {/* 선택형 */}
          {currentQ.type === 'multiple' && currentQ.options && (
            <div className="grid grid-cols-2 gap-3">
              {currentQ.options.map((opt, i) => {
                const colors = ['bg-blue-600', 'bg-orange-500', 'bg-emerald-600', 'bg-purple-600']
                return (
                  <button
                    key={opt.id}
                    onClick={() => { setCurrentAnswer(opt.id); submitAnswer(opt.id) }}
                    disabled={submitting}
                    className={`${colors[i]} hover:opacity-90 active:scale-95 text-white font-bold py-6 rounded-2xl text-sm transition-all flex flex-col items-center gap-1 disabled:opacity-50`}
                  >
                    <span className="text-xl font-black opacity-60">{opt.id}</span>
                    <span>{opt.text}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* OX */}
          {currentQ.type === 'ox' && (
            <div className="flex gap-4">
              <button
                onClick={() => submitAnswer('O')}
                disabled={submitting}
                className="flex-1 py-10 rounded-2xl bg-blue-600 hover:opacity-90 active:scale-95 text-white font-black text-4xl transition-all disabled:opacity-50"
              >
                O
              </button>
              <button
                onClick={() => submitAnswer('X')}
                disabled={submitting}
                className="flex-1 py-10 rounded-2xl bg-red-600 hover:opacity-90 active:scale-95 text-white font-black text-4xl transition-all disabled:opacity-50"
              >
                X
              </button>
            </div>
          )}

          {/* 단답형 */}
          {currentQ.type === 'short' && (
            <div className="flex flex-col gap-3">
              <input
                type="text"
                value={currentAnswer}
                onChange={e => setCurrentAnswer(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submitAnswer(currentAnswer)}
                placeholder="답을 입력하세요"
                className="w-full px-4 py-4 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 outline-none focus:border-pink-500 text-center font-bold text-lg"
                autoFocus
              />
              <button
                onClick={() => submitAnswer(currentAnswer)}
                disabled={submitting || !currentAnswer.trim()}
                className="w-full py-4 rounded-2xl bg-pink-500 hover:bg-pink-400 text-white font-black text-lg transition-colors disabled:opacity-50"
              >
                제출
              </button>
            </div>
          )}

          {currentQ.hint && (
            <div className="mt-4 text-center text-xs text-white/30">
              💡 힌트: {currentQ.hint}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'answered' && result) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-6 px-4 font-sans">
        <div className={`text-7xl ${result.isCorrect ? 'animate-bounce' : ''}`}>
          {result.isCorrect ? '🎉' : '😅'}
        </div>
        <div className="text-center">
          <div className={`text-2xl font-black mb-1 ${result.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
            {result.isCorrect ? '정답!' : '오답'}
          </div>
          <div className="text-white/60 text-sm">{result.isCorrect ? `+${result.score}점` : '다음 기회에!'}</div>
        </div>
        {result.explanation && (
          <div className="w-full max-w-xs p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-white/60 text-center leading-relaxed">
            {result.explanation}
          </div>
        )}
        <div className="text-white/30 text-xs">다음 문제를 기다리는 중...</div>
      </div>
    )
  }

  if (phase === 'answered' && !result) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-4 font-sans">
        <div className="text-4xl">✅</div>
        <div className="text-white font-bold">응답 완료!</div>
        <div className="text-white/40 text-sm">다음 문제를 기다리는 중...</div>
      </div>
    )
  }

  if (phase === 'ended') {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-6 px-4 font-sans">
        <div className="text-6xl">🏆</div>
        <div className="text-center">
          <div className="text-2xl font-black text-white mb-1">퀴즈 종료!</div>
          <div className="text-pink-400 font-bold text-3xl">{totalScore}점</div>
        </div>
        <div className="text-white/40 text-sm">{displayName}</div>
      </div>
    )
  }

  return null
}
