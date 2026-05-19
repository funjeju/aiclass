'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'

interface Student { id: string; name: string; number: number }

export default function RandomPickerPage() {
  const searchParams = useSearchParams()
  const classCode = searchParams.get('classCode') || ''
  const { user, userProfile } = useAuth()

  const [students, setStudents] = useState<Student[]>([])
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [picked, setPicked] = useState<Student | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [spinName, setSpinName] = useState('')
  const [history, setHistory] = useState<Student[]>([])
  const spinRef = useRef<NodeJS.Timeout | null>(null)

  // 클래스 학생 목록 로드 (Firestore에서)
  useEffect(() => {
    if (!classCode) return
    import('@/lib/firebase').then(({ db }) => {
      import('firebase/firestore').then(({ doc, getDoc }) => {
        getDoc(doc(db, 'classes', classCode)).then(snap => {
          if (snap.exists()) {
            const data = snap.data()
            setStudents((data.students || []) as Student[])
          }
        })
      })
    })
  }, [classCode])

  const candidates = students.filter(s => !excluded.has(s.id))

  const spin = async () => {
    if (candidates.length === 0 || spinning) return
    setSpinning(true)
    setPicked(null)

    let count = 0
    const total = 20
    const interval = setInterval(() => {
      const rand = candidates[Math.floor(Math.random() * candidates.length)]
      setSpinName(rand.name)
      count++
      if (count >= total) {
        clearInterval(interval)
        // 실제 결과
        const result = candidates[Math.floor(Math.random() * candidates.length)]
        setSpinName(result.name)
        setPicked(result)
        setHistory(h => [result, ...h.slice(0, 9)])
        setSpinning(false)
      }
    }, 80)

    spinRef.current = interval as unknown as NodeJS.Timeout
  }

  const toggleExclude = (id: string) => {
    setExcluded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const reset = () => {
    setExcluded(new Set())
    setPicked(null)
    setHistory([])
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">발표자 뽑기</span>
        </div>

        <div className="flex flex-col items-center gap-6">
          {/* 룰렛 디스플레이 */}
          <div
            className={`w-64 h-64 rounded-full border-4 flex items-center justify-center transition-all duration-300 ${
              spinning
                ? 'border-pink-500 shadow-[0_0_40px_rgba(236,72,153,0.4)] animate-pulse'
                : picked
                  ? 'border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.3)]'
                  : 'border-[var(--border-default)]'
            } bg-[var(--bg-elevated)]`}
          >
            {spinning ? (
              <div className="text-2xl font-black text-pink-400 text-center px-4">{spinName}</div>
            ) : picked ? (
              <div className="text-center">
                <div className="text-4xl mb-2">🎯</div>
                <div className="text-lg font-black text-emerald-400">{picked.name}</div>
                {picked.number && (
                  <div className="text-xs text-[var(--text-muted)] mt-1">{picked.number}번</div>
                )}
              </div>
            ) : (
              <div className="text-[var(--text-muted)] text-sm">
                {candidates.length > 0 ? '버튼을 눌러 뽑기' : '학생이 없습니다'}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>대상: {candidates.length}명</span>
            {excluded.size > 0 && <span>· 제외: {excluded.size}명</span>}
          </div>

          {/* 버튼 */}
          <div className="flex gap-3">
            <button
              onClick={spin}
              disabled={spinning || candidates.length === 0}
              className="px-8 py-3 bg-pink-500 hover:bg-pink-400 text-white font-black text-lg rounded-2xl transition-colors disabled:opacity-50"
            >
              {spinning ? '🎡 뽑는 중...' : '🎯 뽑기'}
            </button>
            {picked && (
              <button
                onClick={() => { setExcluded(prev => new Set([...prev, picked.id])); setPicked(null) }}
                className="px-4 py-3 border border-[var(--border-default)] text-[var(--text-muted)] hover:text-white text-sm rounded-2xl transition-colors"
              >
                제외하고 다시
              </button>
            )}
          </div>

          {/* 학생 목록 */}
          {students.length > 0 && (
            <div className="w-full">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold text-[var(--text-muted)]">학생 목록 (클릭해서 제외)</div>
                <button onClick={reset} className="text-xs text-[var(--text-muted)] hover:text-white">초기화</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {students.map(s => (
                  <button
                    key={s.id}
                    onClick={() => toggleExclude(s.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      excluded.has(s.id)
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] line-through opacity-40'
                        : 'bg-pink-500/20 text-pink-300 border border-pink-500/30 hover:bg-pink-500/30'
                    }`}
                  >
                    {s.number ? `${s.number}. ` : ''}{s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 뽑기 이력 */}
          {history.length > 0 && (
            <div className="w-full">
              <div className="text-xs font-bold text-[var(--text-muted)] mb-2">최근 뽑기 이력</div>
              <div className="flex flex-wrap gap-2">
                {history.map((s, i) => (
                  <span key={i} className="text-xs px-2 py-1 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                    {i + 1}. {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
