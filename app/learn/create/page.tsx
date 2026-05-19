'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'

interface DraftCard {
  front: string
  back: string
  hint: string
}

const EMPTY_CARD: DraftCard = { front: '', back: '', hint: '' }

export default function LearnCreatePage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [cards, setCards] = useState<DraftCard[]>([{ ...EMPTY_CARD }, { ...EMPTY_CARD }])
  const [saving, setSaving] = useState(false)

  const classCode = userProfile?.classCode

  const addCard = () => setCards(c => [...c, { ...EMPTY_CARD }])

  const removeCard = (i: number) => setCards(c => c.filter((_, idx) => idx !== i))

  const updateCard = (i: number, field: keyof DraftCard, value: string) =>
    setCards(c => c.map((card, idx) => idx === i ? { ...card, [field]: value } : card))

  const handlePaste = (i: number, field: keyof DraftCard, e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text')
    // 탭·줄바꿈 구분 bulk paste: "front\tback\nfront2\tback2..."
    if (text.includes('\n')) {
      e.preventDefault()
      const lines = text.trim().split('\n').map(l => l.split('\t'))
      const newCards: DraftCard[] = lines.map(parts => ({
        front: parts[0]?.trim() || '',
        back: parts[1]?.trim() || '',
        hint: parts[2]?.trim() || '',
      })).filter(c => c.front || c.back)
      if (newCards.length > 0) {
        setCards(prev => {
          const updated = [...prev]
          updated.splice(i, 1, ...newCards)
          return updated
        })
      }
    }
  }

  const save = async () => {
    if (!title.trim() || !user || !classCode) return
    const validCards = cards.filter(c => c.front.trim() && c.back.trim())
    if (validCards.length === 0) return
    setSaving(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/learn/sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classCode, title, description, subject, isPublic, cards: validCards }),
      })
      const data = await res.json()
      router.push(`/learn/${data.setId}`)
    } finally {
      setSaving(false)
    }
  }

  const validCardCount = cards.filter(c => c.front.trim() && c.back.trim()).length

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/learn" className="hover:text-white transition-colors">LEARN</Link>
          <span>/</span>
          <span className="text-emerald-400 font-bold">새 세트 만들기</span>
        </div>

        {/* 세트 정보 */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mb-5">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="세트 제목 (예: 영어 교과서 3단원 단어)"
            className="w-full text-lg font-black bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none mb-3"
          />
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="교과 (예: 영어, 사회)"
              className="flex-1 min-w-[120px] text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500"
            />
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="설명 (선택)"
              className="flex-[2] min-w-[200px] text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500"
            />
            <button
              onClick={() => setIsPublic(p => !p)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors border ${isPublic ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-[var(--bg-elevated-2)] border-[var(--border-subtle)] text-[var(--text-muted)]'}`}
            >
              {isPublic ? '🌐 공개' : '🔒 비공개'}
            </button>
          </div>
        </div>

        {/* 카드 목록 */}
        <div className="text-xs text-[var(--text-muted)] mb-3">
          💡 앞면·뒷면을 탭(Tab)으로 구분해서 여러 줄 붙여넣기 가능
        </div>
        <div className="flex flex-col gap-3 mb-4">
          {cards.map((card, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-emerald-500/30 transition-all"
            >
              <div className="text-xs font-black text-emerald-400 mt-3 w-5 shrink-0 text-center">{i + 1}</div>
              <div className="flex-1 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1 font-bold">앞면</div>
                  <textarea
                    value={card.front}
                    onChange={e => updateCard(i, 'front', e.target.value)}
                    onPaste={e => handlePaste(i, 'front', e)}
                    placeholder="단어 / 용어 / 질문"
                    rows={2}
                    className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500 resize-none"
                  />
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)] mb-1 font-bold">뒷면</div>
                  <textarea
                    value={card.back}
                    onChange={e => updateCard(i, 'back', e.target.value)}
                    placeholder="뜻 / 설명 / 정답"
                    rows={2}
                    className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-emerald-500 resize-none"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="text"
                    value={card.hint}
                    onChange={e => updateCard(i, 'hint', e.target.value)}
                    placeholder="힌트 (선택)"
                    className="w-full text-xs bg-[var(--bg-elevated-2)] text-[var(--text-muted)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-1.5 outline-none border border-[var(--border-subtle)] focus:border-emerald-500/50"
                  />
                </div>
              </div>
              {cards.length > 2 && (
                <button
                  onClick={() => removeCard(i)}
                  className="text-[var(--text-muted)] hover:text-red-400 transition-colors mt-2 text-xs shrink-0"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 카드 추가 */}
        <button
          onClick={addCard}
          className="w-full py-3 rounded-2xl border-2 border-dashed border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-emerald-500/40 hover:text-emerald-400 text-sm font-bold transition-all mb-6"
        >
          + 카드 추가
        </button>

        {/* 저장 */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">유효한 카드 {validCardCount}장</span>
          <button
            onClick={save}
            disabled={saving || !title.trim() || validCardCount === 0}
            className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50 shadow-lg shadow-emerald-500/20"
          >
            {saving ? '저장 중...' : '✅ 세트 저장'}
          </button>
        </div>
      </main>
    </div>
  )
}
