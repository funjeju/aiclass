'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getEngageQuizzes } from '@/lib/engage'
import type { EngageQuiz } from '@/types/engage'

const TABS = [
  { id: 'quiz', label: '⚡ 퀴즈', desc: '선택형·OX·단답' },
  { id: 'discussion', label: '🗳️ 토론', desc: '찬반·신호등' },
  { id: 'tools', label: '🛠️ 수업 도구', desc: '뽑기·모둠·타이머' },
] as const
type Tab = typeof TABS[number]['id']

const STATUS_LABEL: Record<EngageQuiz['status'], string> = {
  draft: '초안',
  ready: '준비됨',
  live: '진행 중',
  ended: '종료',
}
const STATUS_CLS: Record<EngageQuiz['status'], string> = {
  draft: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
  ready: 'bg-blue-500/20 text-blue-300',
  live: 'bg-emerald-500/20 text-emerald-300 animate-pulse',
  ended: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
}

export default function EngagePage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('quiz')
  const [quizzes, setQuizzes] = useState<EngageQuiz[]>([])
  const [loading, setLoading] = useState(true)

  const classCode = userProfile?.classCode
  const isTeacher = userProfile?.role === 'teacher'

  useEffect(() => {
    if (!classCode) { setLoading(false); return }
    getEngageQuizzes(classCode)
      .then(setQuizzes)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [classCode])

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 md:py-8 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-pink-500/8 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-rose-500/6 rounded-full blur-[130px]" />
        </div>

        <div className="max-w-5xl mx-auto relative z-10">
          {/* Breadcrumb + 헤더 */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Link href="/" className="hover:text-white transition-colors">도구함</Link>
              <span>/</span>
              <span className="text-pink-400 font-bold">ENGAGE</span>
            </div>
            {isTeacher && tab === 'quiz' && (
              <Link
                href="/engage/quiz/create"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold rounded-xl transition-colors"
              >
                + 퀴즈 만들기
              </Link>
            )}
          </div>

          {/* 타이틀 */}
          <div className="mb-6">
            <h1 className="text-xl md:text-2xl font-black text-[var(--text-primary)]">
              <span className="text-pink-400">ENGAGE</span> — 퀴즈·토론·수업 도구
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              실시간 퀴즈, 찬반투표, 발표자 뽑기까지 수업 참여를 높이는 모든 도구
            </p>
          </div>

          {/* 클래스 없는 경우 */}
          {!classCode && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 text-center">
              <div className="text-3xl mb-3">🏫</div>
              <div className="text-sm font-bold text-[var(--text-primary)] mb-1">클래스가 필요합니다</div>
              <div className="text-xs text-[var(--text-muted)] mb-4">ENGAGE는 클래스룸 기반 도구입니다</div>
              <Link
                href="/classroom/setup"
                className="inline-flex items-center gap-1 px-4 py-2 bg-pink-500 text-white text-xs font-bold rounded-xl"
              >
                클래스 만들기
              </Link>
            </div>
          )}

          {classCode && (
            <>
              {/* 탭 */}
              <div className="flex gap-1 mb-6 bg-[var(--bg-elevated)] rounded-xl p-1 w-fit">
                {TABS.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                      tab === t.id
                        ? 'bg-pink-500 text-white shadow'
                        : 'text-[var(--text-muted)] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* ── 퀴즈 탭 ── */}
              {tab === 'quiz' && (
                <div>
                  {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-32 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
                      ))}
                    </div>
                  ) : quizzes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
                      <div className="text-4xl mb-3">⚡</div>
                      <div className="text-sm font-bold text-[var(--text-primary)] mb-1">퀴즈가 없습니다</div>
                      <div className="text-xs text-[var(--text-muted)] mb-4">첫 번째 퀴즈를 만들어보세요</div>
                      {isTeacher && (
                        <Link
                          href="/engage/quiz/create"
                          className="inline-flex items-center gap-1 px-4 py-2 bg-pink-500 text-white text-xs font-bold rounded-xl"
                        >
                          + 퀴즈 만들기
                        </Link>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {quizzes.map(quiz => (
                        <Link
                          key={quiz.id}
                          href={`/engage/quiz/${quiz.id}`}
                          className="group flex flex-col gap-3 p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-pink-500/40 transition-all hover:-translate-y-0.5"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="text-sm font-bold text-[var(--text-primary)] group-hover:text-pink-300 transition-colors line-clamp-1">
                                {quiz.title}
                              </div>
                              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                                {quiz.questions.length}문제 · {quiz.settings.mode === 'live' ? '실시간' : '과제'}
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_CLS[quiz.status]}`}>
                              {STATUS_LABEL[quiz.status]}
                            </span>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {quiz.questions.slice(0, 3).map((q, i) => (
                              <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-300 border border-pink-500/20">
                                {q.type === 'multiple' ? '선택형' : q.type === 'ox' ? 'OX' : '단답형'}
                              </span>
                            ))}
                            {quiz.questions.length > 3 && (
                              <span className="text-[10px] text-[var(--text-muted)]">+{quiz.questions.length - 3}</span>
                            )}
                          </div>
                          {isTeacher && (
                            <div className="flex gap-2 mt-auto">
                              <Link
                                href={`/engage/quiz/${quiz.id}/live`}
                                onClick={e => e.stopPropagation()}
                                className="flex-1 text-center py-1.5 rounded-lg bg-pink-500/20 hover:bg-pink-500/40 text-pink-300 text-xs font-bold transition-colors border border-pink-500/30"
                              >
                                ▶ 시작하기
                              </Link>
                            </div>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── 토론 탭 ── */}
              {tab === 'discussion' && (
                <DiscussionTab classCode={classCode} isTeacher={isTeacher} />
              )}

              {/* ── 수업 도구 탭 ── */}
              {tab === 'tools' && (
                <ToolsTab classCode={classCode} isTeacher={isTeacher} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

// ── 토론 탭 (인라인 컴포넌트) ────────────────────────────────────────────────
function DiscussionTab({ classCode, isTeacher }: { classCode: string; isTeacher: boolean }) {
  const DISCUSSION_TYPES = [
    { id: 'vote', icon: '🗳️', label: '찬반 투표', desc: '찬성 / 반대 / 중립 선택 + 의견 한 줄' },
    { id: 'traffic_light', icon: '🚦', label: '신호등', desc: '🟢완전이해 / 🟡보통 / 🔴모름' },
    { id: 'slider', icon: '📊', label: '가치 수직선', desc: '0~100 슬라이더로 의견 표현' },
    { id: 'pmi', icon: '💡', label: 'PMI', desc: 'Plus(좋은점) / Minus(나쁜점) / Interesting' },
  ] as const

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {DISCUSSION_TYPES.map(dt => (
        <Link
          key={dt.id}
          href={`/engage/discussion/${dt.id}?classCode=${classCode}`}
          className="flex items-start gap-4 p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-pink-500/40 transition-all hover:-translate-y-0.5 group"
        >
          <div className="w-10 h-10 rounded-xl bg-pink-500/15 flex items-center justify-center text-xl shrink-0">
            {dt.icon}
          </div>
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)] group-hover:text-pink-300 transition-colors mb-0.5">
              {dt.label}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{dt.desc}</div>
          </div>
        </Link>
      ))}
    </div>
  )
}

// ── 수업 도구 탭 (인라인 컴포넌트) ──────────────────────────────────────────
function ToolsTab({ classCode, isTeacher }: { classCode: string; isTeacher: boolean }) {
  const TOOLS = [
    { icon: '🎯', label: '발표자 뽑기', desc: '룰렛으로 랜덤 학생 선택', href: `/engage/tools/picker?classCode=${classCode}` },
    { icon: '👥', label: '모둠 편성기', desc: 'N명씩 자동 모둠 배정', href: `/engage/tools/groups?classCode=${classCode}` },
    { icon: '⏱️', label: '수업 타이머', desc: '카운트다운 + 카운트업 + 알람', href: `/engage/tools/timer` },
    { icon: '✅', label: '이해도 체크', desc: '수업 중 실시간 ✅⚠️❌', href: `/engage/tools/understand?classCode=${classCode}` },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {TOOLS.map(tool => (
        <Link
          key={tool.label}
          href={tool.href}
          className="flex items-start gap-4 p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-pink-500/40 transition-all hover:-translate-y-0.5 group"
        >
          <div className="w-10 h-10 rounded-xl bg-pink-500/15 flex items-center justify-center text-xl shrink-0">
            {tool.icon}
          </div>
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)] group-hover:text-pink-300 transition-colors mb-0.5">
              {tool.label}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{tool.desc}</div>
          </div>
        </Link>
      ))}
    </div>
  )
}
