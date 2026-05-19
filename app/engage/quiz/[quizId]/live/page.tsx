'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getEngageQuiz, onSessionChange, onResponsesChange, updateSession } from '@/lib/engage'
import type { EngageQuiz, EngageSession, EngageResponse, LiveStats } from '@/types/engage'

function buildStats(responses: EngageResponse[], question: any, totalStudents: number): LiveStats {
  const answers: Record<string, number> = {}
  let correctCount = 0
  responses.forEach(r => {
    answers[r.answer] = (answers[r.answer] || 0) + 1
    if (r.isCorrect) correctCount++
  })
  return {
    totalStudents,
    answeredCount: responses.length,
    answers,
    correctCount,
  }
}

export default function TeacherLivePage() {
  const { quizId } = useParams<{ quizId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [quiz, setQuiz] = useState<EngageQuiz | null>(null)
  const [session, setSession] = useState<EngageSession | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [pin, setPin] = useState<string | null>(null)
  const [responses, setResponses] = useState<EngageResponse[]>([])
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)

  const classCode = userProfile?.classCode
  const currentQ = quiz?.questions[session?.currentQuestion ?? 0]
  const stats = quiz && currentQ ? buildStats(
    responses.filter(r => r.questionId === currentQ.id),
    currentQ,
    30, // TODO: 실제 학생 수
  ) : null

  // 퀴즈 로드
  useEffect(() => {
    if (!quizId) return
    getEngageQuiz(quizId as string).then(q => {
      setQuiz(q)
      setLoading(false)
    })
  }, [quizId])

  // 세션 시작
  const startSession = async () => {
    if (!user || !classCode || !quiz) return
    setStarting(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/engage/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ quizId: quiz.id, classCode }),
      })
      const data = await res.json()
      setSessionId(data.sessionId)
      setPin(data.pin)
    } finally {
      setStarting(false)
    }
  }

  // 세션 실시간 구독
  useEffect(() => {
    if (!sessionId) return
    return onSessionChange(sessionId, s => setSession(s))
  }, [sessionId])

  // 응답 실시간 구독
  useEffect(() => {
    if (!sessionId || !currentQ) return
    setResponses([])
    setShowAnswer(false)
    return onResponsesChange(sessionId, currentQ.id, setResponses)
  }, [sessionId, currentQ?.id])

  const patchSession = useCallback(async (data: Partial<EngageSession>) => {
    if (!sessionId) return
    const token = await user!.getIdToken()
    await fetch(`/api/engage/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    })
  }, [sessionId, user])

  const startQuiz = () => patchSession({ status: 'in_progress' })
  const nextQuestion = () => {
    const next = (session?.currentQuestion ?? 0) + 1
    if (next >= (quiz?.questions.length ?? 0)) {
      patchSession({ status: 'ended' })
    } else {
      patchSession({ currentQuestion: next })
    }
  }
  const endQuiz = () => patchSession({ status: 'ended' })

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
        <div className="text-[var(--text-muted)] text-sm">로딩 중...</div>
      </div>
    )
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
        <div className="text-center">
          <div className="text-[var(--text-muted)] text-sm mb-3">퀴즈를 찾을 수 없습니다</div>
          <Link href="/engage" className="text-pink-400 text-xs">← ENGAGE로 돌아가기</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans flex flex-col">
      <Header />
      <main className="flex-1 px-4 py-4 max-w-6xl mx-auto w-full">
        {/* 세션 없음: 시작 대기 화면 */}
        {!sessionId && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
            <div className="text-4xl">⚡</div>
            <div>
              <h1 className="text-xl font-black text-[var(--text-primary)] mb-1">{quiz.title}</h1>
              <p className="text-sm text-[var(--text-muted)]">{quiz.questions.length}문제</p>
            </div>
            <button
              onClick={startSession}
              disabled={starting}
              className="px-8 py-3 bg-pink-500 hover:bg-pink-400 text-white font-bold rounded-2xl text-sm transition-colors disabled:opacity-50"
            >
              {starting ? '세션 생성 중...' : '🎮 수업 시작'}
            </button>
          </div>
        )}

        {/* 세션 있음 */}
        {sessionId && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
            {/* 왼쪽: 현재 문제 + 통계 */}
            <div className="md:col-span-2 flex flex-col gap-4">
              {/* 상단: PIN + 상태 */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div>
                  <div className="text-xs text-[var(--text-muted)] mb-0.5">참여 PIN</div>
                  <div className="text-3xl font-black text-pink-400 tracking-widest">{pin}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[var(--text-muted)] mb-0.5">
                    {session?.status === 'waiting' ? '학생 대기 중' :
                     session?.status === 'in_progress' ? '진행 중' :
                     session?.status === 'paused' ? '일시정지' : '종료'}
                  </div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {(session?.currentQuestion ?? 0) + 1} / {quiz.questions.length} 문제
                  </div>
                </div>
              </div>

              {/* 현재 문제 */}
              {currentQ && (
                <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex-1">
                  <div className="text-xs font-bold text-pink-400 mb-2">
                    Q{(session?.currentQuestion ?? 0) + 1} · {
                      currentQ.type === 'multiple' ? '선택형' :
                      currentQ.type === 'ox' ? 'OX' : '단답형'
                    }
                  </div>
                  <div className="text-base md:text-lg font-bold text-[var(--text-primary)] mb-4">
                    {currentQ.question}
                  </div>

                  {/* 선택형 응답 바 그래프 */}
                  {currentQ.type === 'multiple' && currentQ.options && stats && (
                    <div className="flex flex-col gap-2">
                      {currentQ.options.map(opt => {
                        const count = stats.answers[opt.id] || 0
                        const pct = stats.answeredCount > 0 ? Math.round(count / stats.answeredCount * 100) : 0
                        const isCorrect = opt.id === currentQ.correctAnswer
                        return (
                          <div key={opt.id} className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                              showAnswer && isCorrect ? 'bg-emerald-500 text-white' :
                              showAnswer && !isCorrect ? 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)]' :
                              'bg-pink-500/20 text-pink-300'
                            }`}>{opt.id}</div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-0.5">
                                <span className="text-xs text-[var(--text-primary)]">{opt.text}</span>
                                <span className="text-xs text-[var(--text-muted)]">{count}명 ({pct}%)</span>
                              </div>
                              <div className="h-2 rounded-full bg-[var(--bg-elevated-2)] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    showAnswer && isCorrect ? 'bg-emerald-500' : 'bg-pink-500'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* OX 응답 */}
                  {currentQ.type === 'ox' && stats && (
                    <div className="flex gap-4">
                      {(['O', 'X'] as const).map(v => {
                        const count = stats.answers[v] || 0
                        const pct = stats.answeredCount > 0 ? Math.round(count / stats.answeredCount * 100) : 0
                        const isCorrect = v === currentQ.correctAnswer
                        return (
                          <div key={v} className={`flex-1 rounded-2xl p-4 text-center border transition-all ${
                            showAnswer && isCorrect ? 'border-emerald-500 bg-emerald-500/10' :
                            showAnswer ? 'border-red-500/30 bg-red-500/5' :
                            'border-[var(--border-subtle)] bg-[var(--bg-elevated-2)]'
                          }`}>
                            <div className="text-3xl font-black mb-1">{v}</div>
                            <div className="text-lg font-bold text-[var(--text-primary)]">{count}명</div>
                            <div className="text-xs text-[var(--text-muted)]">{pct}%</div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* 해설 */}
                  {showAnswer && currentQ.explanation && (
                    <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                      💡 {currentQ.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 오른쪽: 컨트롤 패널 */}
            <div className="flex flex-col gap-3">
              {/* 응답 현황 */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center">
                <div className="text-3xl font-black text-[var(--text-primary)] mb-1">
                  {stats?.answeredCount ?? 0}
                </div>
                <div className="text-xs text-[var(--text-muted)]">명 응답</div>
                {stats && stats.answeredCount > 0 && (
                  <div className="text-xs text-emerald-400 mt-1">
                    정답 {stats.correctCount}명 ({Math.round((stats.correctCount || 0) / stats.answeredCount * 100)}%)
                  </div>
                )}
              </div>

              {/* 컨트롤 버튼들 */}
              <div className="flex flex-col gap-2">
                {session?.status === 'waiting' && (
                  <button
                    onClick={startQuiz}
                    className="w-full py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-sm font-bold transition-colors"
                  >
                    ▶ 퀴즈 시작
                  </button>
                )}

                {session?.status === 'in_progress' && (
                  <>
                    <button
                      onClick={() => setShowAnswer(v => !v)}
                      className={`w-full py-3 rounded-xl text-sm font-bold transition-colors ${
                        showAnswer
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-pink-500'
                      }`}
                    >
                      {showAnswer ? '✓ 정답 표시 중' : '정답 공개'}
                    </button>
                    <button
                      onClick={nextQuestion}
                      className="w-full py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-sm font-bold transition-colors"
                    >
                      {(session.currentQuestion ?? 0) + 1 >= quiz.questions.length
                        ? '🏁 퀴즈 종료'
                        : '다음 문제 →'}
                    </button>
                    <button
                      onClick={endQuiz}
                      className="w-full py-2 rounded-xl text-xs text-[var(--text-muted)] hover:text-red-400 transition-colors"
                    >
                      종료하기
                    </button>
                  </>
                )}

                {session?.status === 'ended' && (
                  <div className="text-center">
                    <div className="text-sm text-emerald-400 font-bold mb-2">퀴즈 종료!</div>
                    <Link
                      href={`/engage/quiz/${quiz.id}`}
                      className="text-xs text-[var(--text-muted)] hover:text-white"
                    >
                      결과 리포트 보기
                    </Link>
                  </div>
                )}
              </div>

              {/* 문제 목록 */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div className="text-xs font-bold text-[var(--text-muted)] mb-2">문제 목록</div>
                <div className="flex flex-col gap-1">
                  {quiz.questions.map((q, i) => (
                    <div
                      key={q.id}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        i === (session?.currentQuestion ?? 0)
                          ? 'bg-pink-500/20 text-pink-300'
                          : i < (session?.currentQuestion ?? 0)
                            ? 'text-[var(--text-muted)] line-through opacity-50'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <span className="font-bold">Q{i + 1}</span>
                      <span className="flex-1 truncate">{q.question}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
