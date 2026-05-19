'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getLearnSet, getLearnCards, getLearnProgress, getClassProgress } from '@/lib/learn'
import type { LearnSet, LearnCard, LearnProgress } from '@/types/learn'

const MODES = [
  { id: 'study', icon: '🃏', label: '플래시카드', desc: '넘기며 외우기', color: 'border-blue-500/30 hover:border-blue-500/60 hover:bg-blue-500/10' },
  { id: 'match', icon: '🎮', label: '매치 게임', desc: '앞뒤 연결하기', color: 'border-purple-500/30 hover:border-purple-500/60 hover:bg-purple-500/10' },
  { id: 'test', icon: '📝', label: '테스트', desc: '자동 채점', color: 'border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/10' },
]

export default function SetDetailPage() {
  const { setId } = useParams<{ setId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [set, setSet] = useState<LearnSet | null>(null)
  const [cards, setCards] = useState<LearnCard[]>([])
  const [myProgress, setMyProgress] = useState<LearnProgress | null>(null)
  const [classProgress, setClassProgress] = useState<LearnProgress[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  const isTeacher = userProfile?.role === 'teacher'
  const studentId = user?.uid || ''
  const classCode = userProfile?.classCode || ''

  useEffect(() => {
    Promise.all([
      getLearnSet(setId),
      getLearnCards(setId),
    ]).then(([s, c]) => {
      setSet(s)
      setCards(c)
    }).finally(() => setLoading(false))
  }, [setId])

  useEffect(() => {
    if (!studentId || !classCode || !set) return
    if (isTeacher) {
      getClassProgress(setId, classCode).then(setClassProgress)
    } else {
      getLearnProgress(setId, studentId).then(setMyProgress)
    }
  }, [setId, studentId, classCode, isTeacher, set])

  const handleDelete = async () => {
    if (!confirm('세트와 카드를 모두 삭제합니까?')) return
    setDeleting(true)
    const token = await user!.getIdToken()
    await fetch(`/api/learn/sets/${setId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    router.push('/learn')
  }

  if (loading) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] text-sm animate-pulse">로딩 중...</div>
    </div>
  )
  if (!set) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] text-sm">세트를 찾을 수 없습니다</div>
    </div>
  )

  const mastered = myProgress?.masteredCount || 0
  const total = cards.length
  const pct = total > 0 ? Math.round(mastered / total * 100) : 0

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/learn" className="hover:text-white transition-colors">LEARN</Link>
          <span>/</span>
          <span className="text-emerald-400 font-bold truncate">{set.title}</span>
        </div>

        {/* 헤더 */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-black text-[var(--text-primary)]">{set.title}</h1>
            <div className="flex items-center gap-3 text-sm text-[var(--text-muted)] mt-1">
              <span className="font-bold text-emerald-400">{total}장</span>
              {set.subject && <span>{set.subject}</span>}
              {set.description && <span className="hidden sm:inline">· {set.description}</span>}
            </div>
          </div>
          {isTeacher && (
            <div className="flex gap-2">
              <Link
                href={`/learn/${setId}/edit`}
                className="px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-white border border-[var(--border-subtle)] rounded-lg transition-colors"
              >
                편집
              </Link>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                삭제
              </button>
            </div>
          )}
        </div>

        {/* 학생 진도 */}
        {!isTeacher && (
          <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--text-muted)]">내 진도</span>
              <span className="text-xs font-black text-emerald-400">{mastered}/{total} 마스터</span>
            </div>
            <div className="h-2 bg-[var(--bg-elevated-2)] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-right text-[10px] text-[var(--text-muted)] mt-1">{pct}%</div>
          </div>
        )}

        {/* 학습 모드 선택 */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {MODES.map(m => (
            <Link
              key={m.id}
              href={`/learn/${setId}/${m.id}`}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border bg-[var(--bg-elevated)] transition-all ${m.color}`}
            >
              <span className="text-3xl">{m.icon}</span>
              <span className="text-xs font-black text-[var(--text-primary)]">{m.label}</span>
              <span className="text-[10px] text-[var(--text-muted)]">{m.desc}</span>
            </Link>
          ))}
        </div>

        {/* 교사: 학급 진도 */}
        {isTeacher && classProgress.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-black text-[var(--text-muted)] mb-3">학급 진도</h2>
            <div className="flex flex-col gap-2">
              {classProgress.map(p => {
                const pct = total > 0 ? Math.round(p.masteredCount / total * 100) : 0
                return (
                  <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <span className="text-xs font-bold text-[var(--text-primary)] w-24 shrink-0 truncate">{p.studentName}</span>
                    <div className="flex-1 h-1.5 bg-[var(--bg-elevated-2)] rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-emerald-400 font-bold w-12 text-right">{p.masteredCount}/{total}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 카드 미리보기 */}
        <div>
          <h2 className="text-sm font-black text-[var(--text-muted)] mb-3">카드 목록</h2>
          <div className="flex flex-col gap-2">
            {cards.map((card, i) => (
              <div key={card.id} className="flex items-start gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-xs text-emerald-400 font-black shrink-0 mt-0.5">{i + 1}</span>
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{card.front}</div>
                  <div className="text-sm text-[var(--text-muted)]">{card.back}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
