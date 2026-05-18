'use client'

import { useState, useMemo } from 'react'
import type { SummarizeResponse } from '@/types/summary'
import type { LearningSummary, EnglishSummary, TipsSummary, SelfDevSummary, RecipeSummary, StorySummary } from '@/types/summary'

interface Flashcard {
  idx: number
  front: string
  back: string
  timestamp?: string
}

function extractFlashcards(data: SummarizeResponse): Flashcard[] {
  const s = data.summary as any
  switch (data.category) {
    case 'learning': {
      const ls = s as LearningSummary
      const cards: Flashcard[] = []
      ls.concepts?.forEach((c, i) => cards.push({ idx: i, front: c.name, back: c.desc, timestamp: c.timestamp }))
      ls.key_points?.forEach((k, i) => cards.push({ idx: ls.concepts.length + i, front: `Q. ${k.point.slice(0, 40)}?`, back: k.point, timestamp: k.timestamp }))
      return cards
    }
    case 'english': {
      const es = s as EnglishSummary
      return (es.vocabulary ?? []).map((v, i) => ({
        idx: i,
        front: v.word,
        back: [v.meaning, v.example ? `예) ${v.example}` : '', v.pronunciation ? `[${v.pronunciation}]` : ''].filter(Boolean).join('\n'),
      }))
    }
    case 'tips': {
      const ts = s as TipsSummary
      return (ts.tips ?? []).map((t, i) => ({ idx: i, front: t.title, back: t.desc, timestamp: t.timestamp }))
    }
    case 'selfdev': {
      const ss = s as SelfDevSummary
      return (ss.insights ?? []).map((ins, i) => ({ idx: i, front: `인사이트 ${i + 1}`, back: ins.point, timestamp: ins.timestamp }))
    }
    case 'recipe': {
      const rs = s as RecipeSummary
      return (rs.steps ?? []).map((st, i) => ({ idx: i, front: `Step ${st.step}`, back: st.desc, timestamp: st.timestamp }))
    }
    case 'story': {
      const ss = s as StorySummary
      return (ss.characters ?? []).map((c, i) => ({ idx: i, front: c.name, back: c.desc }))
    }
    default:
      return []
  }
}

const META_BUTTONS = [
  { level: 'complete' as const, emoji: '✅', label: '완전이해', hint: '7일 후 복습', active: 'bg-emerald-500/20 border-emerald-500 text-emerald-300', idle: 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10' },
  { level: 'confused'  as const, emoji: '🤔', label: '알쏭달쏭', hint: '2일 후 복습', active: 'bg-yellow-500/20 border-yellow-500 text-yellow-300',   idle: 'border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10' },
  { level: 'unknown'   as const, emoji: '❓', label: '전혀모름',  hint: '내일 복습',  active: 'bg-red-500/20 border-red-500 text-red-300',             idle: 'border-red-500/30 text-red-400 hover:bg-red-500/10' },
]

interface Props {
  data: SummarizeResponse
  userId?: string
}

export default function FlashcardTab({ data, userId }: Props) {
  const cards = useMemo(() => extractFlashcards(data), [data])
  const [idx, setIdx]           = useState(0)
  const [flipped, setFlipped]   = useState(false)
  const [rated, setRated]       = useState<Record<number, string>>({})
  const [submitting, setSubmitting] = useState(false)

  if (!cards.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-600 py-16">
        <span className="text-4xl">🃏</span>
        <p className="text-sm text-center">이 영상 유형은<br />퀴즈카드를 지원하지 않아요</p>
      </div>
    )
  }

  const card = cards[idx]
  const total = cards.length
  const myRating = rated[card.idx]

  const handleMeta = async (level: 'complete' | 'confused' | 'unknown') => {
    if (!userId || submitting) return
    setSubmitting(true)
    try {
      await fetch('/api/review-schedule', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: userId,
          sessionId: data.sessionId,
          videoId: data.videoId || '',
          videoTitle: data.title || '',
          questionIdx: card.idx,
          question: card.front,
          metaLevel: level,
          cardType: 'pinboard',
        }),
      })
      setRated(prev => ({ ...prev, [card.idx]: level }))
    } catch { /* fire-and-forget */ }
    finally { setSubmitting(false) }

    // 마지막 카드가 아니면 다음으로
    if (idx + 1 < total) {
      setTimeout(() => { setIdx(i => i + 1); setFlipped(false) }, 500)
    }
  }

  const done = Object.keys(rated).length === total

  return (
    <div className="flex flex-col h-full gap-4">
      {/* 진행 표시 */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-500 transition-all duration-300 rounded-full"
            style={{ width: `${(Object.keys(rated).length / total) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-zinc-500 shrink-0">{Object.keys(rated).length}/{total}</span>
      </div>

      {done ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center">
          <span className="text-5xl">🎉</span>
          <p className="text-white font-bold">모든 카드 완료!</p>
          <p className="text-zinc-500 text-xs">망각곡선에 따라 복습 일정이 잡혔어요.</p>
          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {META_BUTTONS.map(btn => (
              <div key={btn.level} className="flex items-center gap-1.5 text-xs">
                <span>{btn.emoji}</span>
                <span className="text-zinc-400">{Object.values(rated).filter(r => r === btn.level).length}개</span>
                <span className="text-zinc-600">({btn.hint})</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => { setIdx(0); setFlipped(false); setRated({}) }}
            className="mt-2 px-4 py-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white text-xs border border-zinc-700 transition-colors"
          >
            다시 풀기
          </button>
        </div>
      ) : (
        <>
          {/* 카드 탐색 */}
          <div className="flex items-center gap-2">
            <button onClick={() => { setIdx(i => Math.max(0, i - 1)); setFlipped(false) }} disabled={idx === 0} className="text-zinc-600 hover:text-zinc-300 disabled:opacity-20 text-sm">◀</button>
            <span className="flex-1 text-center text-[10px] text-zinc-600">{idx + 1} / {total}</span>
            <button onClick={() => { setIdx(i => Math.min(total - 1, i + 1)); setFlipped(false) }} disabled={idx === total - 1} className="text-zinc-600 hover:text-zinc-300 disabled:opacity-20 text-sm">▶</button>
          </div>

          {/* 플립 카드 */}
          <div
            onClick={() => !flipped && setFlipped(true)}
            className={`flex-1 min-h-[180px] rounded-2xl border flex flex-col items-center justify-center p-5 transition-all duration-200 cursor-pointer text-center relative ${
              myRating
                ? 'border-zinc-700 opacity-70'
                : flipped
                ? 'bg-orange-500/10 border-orange-500/40'
                : 'bg-zinc-800 border-zinc-700 hover:border-orange-500/30'
            }`}
          >
            {myRating && (
              <span className="absolute top-3 right-3 text-lg">
                {META_BUTTONS.find(b => b.level === myRating)?.emoji}
              </span>
            )}
            {!flipped ? (
              <>
                <p className="text-[10px] text-zinc-500 mb-3 uppercase tracking-wider">탭하면 뒤집기</p>
                <p className="text-white text-lg font-bold leading-relaxed">{card.front}</p>
                {card.timestamp && <p className="text-orange-400/60 font-mono text-xs mt-2">{card.timestamp}</p>}
              </>
            ) : (
              <>
                <p className="text-[10px] text-zinc-500 mb-3 uppercase tracking-wider">뒷면</p>
                <p className="text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap">{card.back}</p>
              </>
            )}
          </div>

          {/* 3단계 평가 */}
          {flipped && !myRating && (
            <div className="space-y-1.5">
              <p className="text-center text-[10px] text-zinc-500">이 카드를 얼마나 이해했나요?</p>
              <div className="flex gap-2">
                {META_BUTTONS.map(btn => (
                  <button
                    key={btn.level}
                    onClick={() => handleMeta(btn.level)}
                    disabled={submitting}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-50 ${btn.idle}`}
                  >
                    <span className="block text-lg mb-0.5">{btn.emoji}</span>
                    <span className="block">{btn.label}</span>
                    <span className="block text-[9px] opacity-60 mt-0.5">{btn.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {flipped && myRating && (
            <p className="text-center text-xs text-zinc-500">
              {META_BUTTONS.find(b => b.level === myRating)?.emoji} {META_BUTTONS.find(b => b.level === myRating)?.hint}에 다시 출제돼요
            </p>
          )}

          {!flipped && (
            <p className="text-center text-[10px] text-zinc-600">카드를 탭해서 답 확인 후 평가하세요</p>
          )}
        </>
      )}
    </div>
  )
}
