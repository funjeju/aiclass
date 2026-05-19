'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getLearnSet, getLearnCards } from '@/lib/learn'
import type { LearnSet, LearnCard } from '@/types/learn'

interface DraftCard { front: string; back: string; hint: string }

export default function SetEditPage() {
  const { setId } = useParams<{ setId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [cards, setCards] = useState<DraftCard[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([getLearnSet(setId), getLearnCards(setId)]).then(([s, c]) => {
      if (s) { setTitle(s.title); setDescription(s.description || ''); setSubject(s.subject || ''); setIsPublic(s.isPublic) }
      setCards(c.map(card => ({ front: card.front, back: card.back, hint: card.hint || '' })))
      if (c.length === 0) setCards([{ front: '', back: '', hint: '' }])
      setLoading(false)
    })
  }, [setId])

  const addCard = () => setCards(c => [...c, { front: '', back: '', hint: '' }])
  const removeCard = (i: number) => setCards(c => c.filter((_, idx) => idx !== i))
  const updateCard = (i: number, field: keyof DraftCard, value: string) =>
    setCards(c => c.map((card, idx) => idx === i ? { ...card, [field]: value } : card))

  const save = async () => {
    if (!title.trim() || !user) return
    const validCards = cards.filter(c => c.front.trim() && c.back.trim())
    if (validCards.length === 0) return
    setSaving(true)
    try {
      const token = await user.getIdToken()
      await fetch(`/api/learn/sets/${setId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, description, subject, isPublic, cards: validCards }),
      })
      router.push(`/learn/${setId}`)
    } finally { setSaving(false) }
  }

  if (loading) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)] animate-pulse">로딩 중...</div></div>

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/learn" className="hover:text-white transition-colors">LEARN</Link>
          <span>/</span>
          <Link href={`/learn/${setId}`} className="hover:text-white transition-colors truncate max-w-[120px]">{title}</Link>
          <span>/</span>
          <span className="text-emerald-400 font-bold">편집</span>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mb-5">
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="세트 제목"
            className="w-full text-lg font-black bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none mb-3" />
          <div className="flex flex-wrap gap-3">
            <input type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="교과"
              className="flex-1 min-w-[120px] text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500" />
            <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="설명 (선택)"
              className="flex-[2] min-w-[200px] text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500" />
            <button onClick={() => setIsPublic(p => !p)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors border ${isPublic ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-[var(--bg-elevated-2)] border-[var(--border-subtle)] text-[var(--text-muted)]'}`}>
              {isPublic ? '🌐 공개' : '🔒 비공개'}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 mb-4">
          {cards.map((card, i) => (
            <div key={i} className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-xs font-black text-emerald-400 mt-3 w-5 shrink-0 text-center">{i + 1}</div>
              <div className="flex-1 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1 font-bold">앞면</div>
                  <textarea value={card.front} onChange={e => updateCard(i, 'front', e.target.value)} placeholder="단어 / 용어" rows={2}
                    className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500 resize-none" />
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1 font-bold">뒷면</div>
                  <textarea value={card.back} onChange={e => updateCard(i, 'back', e.target.value)} placeholder="뜻 / 정답" rows={2}
                    className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500 resize-none" />
                </div>
                <div className="col-span-2">
                  <input type="text" value={card.hint} onChange={e => updateCard(i, 'hint', e.target.value)} placeholder="힌트 (선택)"
                    className="w-full text-xs bg-[var(--bg-elevated-2)] text-[var(--text-muted)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-1.5 outline-none border border-[var(--border-subtle)]" />
                </div>
              </div>
              {cards.length > 1 && (
                <button onClick={() => removeCard(i)} className="text-[var(--text-muted)] hover:text-red-400 text-xs mt-2 shrink-0">✕</button>
              )}
            </div>
          ))}
        </div>

        <button onClick={addCard} className="w-full py-3 rounded-2xl border-2 border-dashed border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-emerald-500/40 hover:text-emerald-400 text-sm font-bold transition-all mb-6">
          + 카드 추가
        </button>

        <div className="flex items-center justify-between">
          <Link href={`/learn/${setId}`} className="text-xs text-[var(--text-muted)] hover:text-white transition-colors">취소</Link>
          <button onClick={save} disabled={saving || !title.trim()} className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-2xl text-sm disabled:opacity-50">
            {saving ? '저장 중...' : '✅ 저장'}
          </button>
        </div>
      </main>
    </div>
  )
}
