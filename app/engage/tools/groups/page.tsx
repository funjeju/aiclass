'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'

interface Student { id: string; name: string; number: number }
interface Group { id: string; name: string; members: { id: string; name: string; number: number }[] }

const GROUP_COLORS = [
  'border-blue-500/40 bg-blue-500/10 text-blue-300',
  'border-orange-500/40 bg-orange-500/10 text-orange-300',
  'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'border-purple-500/40 bg-purple-500/10 text-purple-300',
  'border-pink-500/40 bg-pink-500/10 text-pink-300',
  'border-yellow-500/40 bg-yellow-500/10 text-yellow-300',
]

export default function GroupMakerPage() {
  const searchParams = useSearchParams()
  const classCode = searchParams.get('classCode') || ''

  const [students, setStudents] = useState<Student[]>([])
  const [groupCount, setGroupCount] = useState(4)
  const [method, setMethod] = useState<'random' | 'number'>('random')
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!classCode) return
    import('@/lib/firebase').then(({ db }) => {
      import('firebase/firestore').then(({ doc, getDoc }) => {
        getDoc(doc(db, 'classes', classCode)).then(snap => {
          if (snap.exists()) setStudents((snap.data().students || []) as Student[])
        })
      })
    })
  }, [classCode])

  const makeGroups = async () => {
    if (students.length === 0) return
    setLoading(true)
    try {
      const res = await fetch('/api/engage/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classCode, groupCount, method }),
      })
      const data = await res.json()
      setGroups(data.groups || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">모둠 편성기</span>
        </div>

        {/* 설정 */}
        <div className="flex flex-wrap items-center gap-4 mb-6 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">모둠 수</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setGroupCount(n => Math.max(2, n - 1))}
                className="w-7 h-7 rounded-lg bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white transition-colors"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-bold text-[var(--text-primary)]">{groupCount}</span>
              <button
                onClick={() => setGroupCount(n => Math.min(10, n + 1))}
                className="w-7 h-7 rounded-lg bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">방식</span>
            <div className="flex gap-1">
              {(['random', 'number'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    method === m
                      ? 'bg-pink-500 text-white'
                      : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white'
                  }`}
                >
                  {m === 'random' ? '🎲 랜덤' : '🔢 번호순'}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">총 {students.length}명</span>
            <button
              onClick={makeGroups}
              disabled={loading || students.length === 0}
              className="px-4 py-2 bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-50"
            >
              {loading ? '편성 중...' : '👥 모둠 편성'}
            </button>
          </div>
        </div>

        {/* 결과 */}
        {groups.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groups.map((group, idx) => (
                <div
                  key={group.id}
                  className={`p-4 rounded-2xl border ${GROUP_COLORS[idx % GROUP_COLORS.length]}`}
                >
                  <div className="font-black text-base mb-3">{group.name}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.members.map(m => (
                      <span
                        key={m.id}
                        className="px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold"
                      >
                        {m.number ? `${m.number}번 ` : ''}{m.name}
                      </span>
                    ))}
                  </div>
                  <div className="text-[10px] opacity-60 mt-2">{group.members.length}명</div>
                </div>
              ))}
            </div>

            <div className="flex justify-center mt-4">
              <button
                onClick={makeGroups}
                className="text-xs text-[var(--text-muted)] hover:text-white transition-colors"
              >
                🔄 다시 편성하기
              </button>
            </div>
          </>
        )}

        {groups.length === 0 && students.length === 0 && (
          <div className="text-center py-12 text-[var(--text-muted)] text-sm">
            클래스 학생 정보가 없습니다
          </div>
        )}
      </main>
    </div>
  )
}
