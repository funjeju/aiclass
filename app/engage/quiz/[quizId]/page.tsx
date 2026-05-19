'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getEngageQuiz, updateEngageQuiz, deleteEngageQuiz } from '@/lib/engage'
import type { EngageQuiz } from '@/types/engage'

const TYPE_LABEL = { multiple: '선택형', ox: 'OX', short: '단답형' }

export default function QuizDetailPage() {
  const { quizId } = useParams<{ quizId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const [quiz, setQuiz] = useState<EngageQuiz | null>(null)
  const [loading, setLoading] = useState(true)

  const isTeacher = userProfile?.role === 'teacher'

  useEffect(() => {
    getEngageQuiz(quizId as string).then(q => { setQuiz(q); setLoading(false) })
  }, [quizId])

  const handleDelete = async () => {
    if (!confirm('퀴즈를 삭제하시겠습니까?')) return
    await deleteEngageQuiz(quizId as string)
    router.push('/engage')
  }

  if (loading) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] text-sm animate-pulse">로딩 중...</div>
    </div>
  )
  if (!quiz) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] text-sm">퀴즈를 찾을 수 없습니다</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold truncate">{quiz.title}</span>
        </div>

        {/* 헤더 */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-black text-[var(--text-primary)]">{quiz.title}</h1>
            <div className="text-sm text-[var(--text-muted)] mt-1">
              {quiz.questions.length}문제 · {quiz.settings.mode === 'live' ? '실시간' : '과제'} 모드
            </div>
          </div>
          {isTeacher && (
            <div className="flex gap-2">
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                삭제
              </button>
              <Link
                href={`/engage/quiz/${quizId}/live`}
                className="px-4 py-1.5 bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold rounded-xl transition-colors"
              >
                ▶ 수업 시작
              </Link>
            </div>
          )}
        </div>

        {/* 문제 목록 */}
        <div className="flex flex-col gap-3">
          {quiz.questions.map((q, i) => (
            <div key={q.id} className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <div className="flex items-start gap-3">
                <div className="text-xs font-black text-pink-400 shrink-0 mt-0.5">Q{i + 1}</div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-[var(--text-primary)] mb-2">{q.question}</div>
                  {q.type === 'multiple' && q.options && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map(opt => (
                        <div
                          key={opt.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs ${
                            opt.id === q.correctAnswer
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                              : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)]'
                          }`}
                        >
                          <span className="font-bold">{opt.id}</span>
                          <span>{opt.text}</span>
                          {opt.id === q.correctAnswer && <span className="ml-auto">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  {q.type === 'ox' && (
                    <div className="flex gap-2">
                      {(['O', 'X'] as const).map(v => (
                        <span
                          key={v}
                          className={`px-4 py-1 rounded-lg text-sm font-black ${
                            v === q.correctAnswer
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)]'
                          }`}
                        >
                          {v} {v === q.correctAnswer && '✓'}
                        </span>
                      ))}
                    </div>
                  )}
                  {q.type === 'short' && (
                    <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 w-fit">
                      정답: {q.correctAnswer}
                    </div>
                  )}
                  {q.explanation && (
                    <div className="text-xs text-[var(--text-muted)] mt-2">💡 {q.explanation}</div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-300 border border-pink-500/20">
                    {TYPE_LABEL[q.type]}
                  </span>
                  {q.timeLimit && (
                    <span className="text-[10px] text-[var(--text-muted)]">{q.timeLimit}초</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 수업 시작 플로팅 버튼 */}
        {isTeacher && (
          <div className="fixed bottom-6 left-0 right-0 flex justify-center pointer-events-none">
            <Link
              href={`/engage/quiz/${quizId}/live`}
              className="pointer-events-auto flex items-center gap-2 px-6 py-3 bg-pink-500 hover:bg-pink-400 text-white font-black rounded-2xl shadow-2xl shadow-pink-500/30 transition-all hover:scale-105"
            >
              ▶ 수업 시작하기
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}
