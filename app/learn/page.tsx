'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getLearnSets } from '@/lib/learn'
import type { LearnSet } from '@/types/learn'

export default function LearnPage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const [sets, setSets] = useState<LearnSet[]>([])
  const [loading, setLoading] = useState(true)

  const classCode = userProfile?.classCode
  const isTeacher = userProfile?.role === 'teacher'

  useEffect(() => {
    if (!classCode) { setLoading(false); return }
    getLearnSets(classCode)
      .then(setSets)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [classCode])

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 md:py-8 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/8 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-teal-500/6 rounded-full blur-[130px]" />
        </div>

        <div className="max-w-5xl mx-auto relative z-10">
          {/* 헤더 */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                <Link href="/" className="hover:text-white transition-colors">도구함</Link>
                <span>/</span>
                <span className="text-emerald-400 font-bold">LEARN</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-[var(--text-primary)]">
                🃏 암기 학습
              </h1>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                플래시카드 · 매치 게임 · 자동 채점 테스트
              </p>
            </div>
            {isTeacher && (
              <Link
                href="/learn/create"
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl text-sm transition-colors shadow-lg shadow-emerald-500/20"
              >
                + 세트 만들기
              </Link>
            )}
          </div>

          {/* 클래스 없음 */}
          {!classCode && !loading && (
            <div className="text-center py-20 text-[var(--text-muted)] text-sm">
              <div className="text-4xl mb-3">🏫</div>
              <div>클래스에 참여하면 학습 세트를 볼 수 있습니다</div>
            </div>
          )}

          {/* 로딩 */}
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-40 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
              ))}
            </div>
          )}

          {/* 세트 목록 */}
          {!loading && sets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sets.map(set => (
                <Link
                  key={set.id}
                  href={`/learn/${set.id}`}
                  className="group p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-emerald-500/40 transition-all hover:shadow-lg hover:shadow-emerald-500/10"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center text-xl">
                      🃏
                    </div>
                    {set.subject && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-elevated-2)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                        {set.subject}
                      </span>
                    )}
                  </div>
                  <div className="font-black text-[var(--text-primary)] mb-1 group-hover:text-emerald-300 transition-colors line-clamp-2">
                    {set.title}
                  </div>
                  {set.description && (
                    <div className="text-xs text-[var(--text-muted)] mb-3 line-clamp-2">{set.description}</div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="font-bold text-emerald-400">{set.cardCount}장</span>
                    {isTeacher && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${set.isPublic ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)]'}`}>
                        {set.isPublic ? '공개' : '비공개'}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* 빈 상태 */}
          {!loading && classCode && sets.length === 0 && (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🃏</div>
              <div className="text-[var(--text-muted)] text-sm mb-6">
                {isTeacher ? '아직 학습 세트가 없습니다' : '선생님이 세트를 만들면 여기에 표시됩니다'}
              </div>
              {isTeacher && (
                <Link
                  href="/learn/create"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl text-sm transition-colors"
                >
                  첫 번째 세트 만들기
                </Link>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
