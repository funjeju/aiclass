'use client'

import { useState, useMemo, useEffect } from 'react'
import type { SummarizeResponse, QuizData } from '@/types/summary'
import type { LearningSummary, EnglishSummary, TipsSummary, SelfDevSummary, RecipeSummary, StorySummary } from '@/types/summary'
import type { VideoQuiz } from '@/lib/videoQuiz'
import { db } from '@/lib/firebase'
import { collection, doc, getDocs, getDoc, query, where } from 'firebase/firestore'

interface Flashcard {
  idx: number
  front: string
  back: string
  timestamp?: string
}

function tsLabelToSec(ts: string): number {
  const parts = ts.split(':').map(Number)
  return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + (parts[1] ?? 0)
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

const META_CONFIG = {
  complete: { emoji: '✅', label: '완전이해', hint: '7일 후 복습', cardBg: 'bg-emerald-100', cardBorder: 'border-emerald-300', badgeBg: 'bg-emerald-200 text-emerald-800', btn: 'border-emerald-400 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
  confused:  { emoji: '🤔', label: '알쏭달쏭',  hint: '2일 후 복습', cardBg: 'bg-amber-100',   cardBorder: 'border-amber-300',   badgeBg: 'bg-amber-200 text-amber-800',   btn: 'border-amber-400 bg-amber-50 text-amber-700 hover:bg-amber-100' },
  unknown:   { emoji: '❓', label: '전혀모름',   hint: '내일 복습',   cardBg: 'bg-rose-100',    cardBorder: 'border-rose-300',    badgeBg: 'bg-rose-200 text-rose-800',     btn: 'border-rose-400 bg-rose-50 text-rose-700 hover:bg-rose-100' },
} as const

const CARD_PASTEL = [
  'bg-sky-100 border-sky-200',
  'bg-violet-100 border-violet-200',
  'bg-rose-100 border-rose-200',
  'bg-amber-100 border-amber-200',
  'bg-emerald-100 border-emerald-200',
  'bg-pink-100 border-pink-200',
  'bg-teal-100 border-teal-200',
  'bg-orange-100 border-orange-200',
]

type MetaLevel = keyof typeof META_CONFIG

interface Props {
  data: SummarizeResponse
  userId?: string
}

export default function FlashcardTab({ data, userId }: Props) {
  const [quizSetCards, setQuizSetCards]   = useState<Flashcard[]>([])
  const [videoQuizCards, setVideoQuizCards] = useState<Flashcard[]>([])
  const [externalLoaded, setExternalLoaded] = useState(false)

  useEffect(() => {
    if (!data.sessionId) { setExternalLoaded(true); return }
    let cancelled = false
    const load = async () => {
      // 1. quiz_sets 로드
      const qsCards: Flashcard[] = []
      try {
        const cacheKey = data.videoId || data.sessionId
        let qsData: QuizData | null = null
        if (cacheKey) {
          const snap = await getDoc(doc(db, 'quiz_sets', cacheKey))
          if (snap.exists()) qsData = snap.data() as QuizData
        }
        if (!qsData) {
          const q = await getDocs(query(collection(db, 'quiz_sets'), where('sessionId', '==', data.sessionId)))
          if (!q.empty) qsData = q.docs[0].data() as QuizData
        }
        qsData?.questions?.forEach((q, i) => {
          qsCards.push({
            idx: 1000 + i,
            front: q.question,
            back: q.type === 'multiple_choice' && q.options
              ? `정답: ${q.answer}\n\n보기\n${q.options.map((o, j) => `${j + 1}. ${o}`).join('\n')}`
              : q.answer,
            timestamp: q.timestamp,
          })
        })
      } catch {}

      // 2. video_quizzes 로드
      const vqCards: Flashcard[] = []
      try {
        const snap = await getDocs(query(collection(db, 'video_quizzes'), where('sessionId', '==', data.sessionId)))
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }) as VideoQuiz)
          .sort((a, b) => a.timestampSec - b.timestampSec)
          .forEach((q, i) => {
            let back = ''
            if (q.quizType === 'ox') {
              back = `정답: ${q.oxAnswer}${q.oxExplanation ? '\n\n' + q.oxExplanation : ''}`
            } else if (q.quizType === 'multiple_choice') {
              const correct = q.options?.[q.correctOptionIndex ?? 0] ?? ''
              back = `정답: ${correct}${q.options ? '\n\n보기\n' + q.options.map((o, j) => `${j + 1}. ${o}`).join('\n') : ''}`
            } else {
              back = q.sampleAnswer ? `예시 답안:\n${q.sampleAnswer}` : ''
            }
            vqCards.push({ idx: 2000 + i, front: q.question, back, timestamp: q.timestampLabel })
          })
      } catch {}

      if (!cancelled) {
        setQuizSetCards(qsCards)
        setVideoQuizCards(vqCards)
        setExternalLoaded(true)
      }
    }
    load()
    return () => { cancelled = true }
  }, [data.sessionId, data.videoId])

  const summaryCards = useMemo(() => extractFlashcards(data), [data])

  // 병합: quiz_sets 우선 > 요약 파생 / video_quizzes 항상 추가 (중복 제외)
  const cards = useMemo(() => {
    if (!externalLoaded) return summaryCards
    const primary = quizSetCards.length > 0 ? quizSetCards : summaryCards
    const existingFronts = new Set(primary.map(c => c.front))
    const extra = videoQuizCards.filter(c => !existingFronts.has(c.front))
    return [...primary, ...extra]
  }, [externalLoaded, quizSetCards, summaryCards, videoQuizCards])

  const [rated, setRated]           = useState<Record<number, MetaLevel>>({})
  const [activeIdx, setActiveIdx]   = useState<number | null>(null)  // null = grid view
  const [flipped, setFlipped]       = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!externalLoaded) {
    return (
      <div className="flex items-center justify-center h-full py-16 text-zinc-400 text-sm animate-pulse">
        퀴즈 불러오는 중...
      </div>
    )
  }

  if (!cards.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-400 py-16">
        <span className="text-4xl">🃏</span>
        <p className="text-sm text-center">이 영상 유형은<br />퀴즈카드를 지원하지 않아요</p>
      </div>
    )
  }

  const total = cards.length
  const ratedCount = Object.keys(rated).length
  const done = ratedCount === total

  const openCard = (idx: number) => {
    setActiveIdx(idx)
    setFlipped(false)
  }

  const closeCard = () => {
    setActiveIdx(null)
    setFlipped(false)
  }

  const handleMeta = async (level: MetaLevel) => {
    if (!userId || submitting || activeIdx === null) return
    const card = cards[activeIdx]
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

      // 다음 미완료 카드로 자동 이동 (없으면 그리드로)
      setTimeout(() => {
        const nextIdx = cards.findIndex((c, i) => i > activeIdx && !rated[c.idx] && c.idx !== card.idx)
        if (nextIdx !== -1) {
          setActiveIdx(nextIdx)
          setFlipped(false)
        } else {
          closeCard()
        }
      }, 400)
    } catch { /* fire-and-forget */ }
    finally { setSubmitting(false) }
  }

  const activeCard = activeIdx !== null ? cards[activeIdx] : null

  return (
    <div className="flex flex-col h-full gap-3">
      {/* 진행 표시 */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex-1 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-400 transition-all duration-300 rounded-full"
            style={{ width: `${(ratedCount / total) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-zinc-300 shrink-0">{ratedCount}/{total}</span>
      </div>

      {done && !activeCard ? (
        /* 완료 화면 */
        <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center">
          <span className="text-5xl">🎉</span>
          <p className="text-white font-bold">모든 카드 완료!</p>
          <p className="text-zinc-300 text-xs">망각곡선에 따라 복습 일정이 잡혔어요.</p>
          <div className="flex flex-wrap gap-3 justify-center mt-1">
            {(Object.entries(META_CONFIG) as [MetaLevel, typeof META_CONFIG[MetaLevel]][]).map(([level, cfg]) => (
              <div key={level} className="flex items-center gap-1.5 text-xs">
                <span>{cfg.emoji}</span>
                <span className="text-zinc-300">{Object.values(rated).filter(r => r === level).length}개</span>
                <span className="text-zinc-400">({cfg.hint})</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => { setRated({}); setActiveIdx(null); setFlipped(false) }}
            className="mt-2 px-4 py-2 rounded-xl bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs border border-amber-200 font-semibold transition-colors"
          >
            다시 풀기
          </button>
        </div>
      ) : activeCard ? (
        /* 전체화면 카드 뷰 */
        <div className="flex flex-col flex-1 gap-3 min-h-0">
          {/* 상단 바 */}
          <div className="flex items-center justify-between shrink-0">
            <button
              onClick={closeCard}
              className="flex items-center gap-1 text-xs text-zinc-300 hover:text-white transition-colors"
            >
              ← 목록으로
            </button>
            <span className="text-[10px] text-zinc-400">{activeIdx! + 1} / {total}</span>
            <div className="flex gap-1">
              <button
                onClick={() => activeIdx! > 0 && openCard(activeIdx! - 1)}
                disabled={activeIdx === 0}
                className="text-xs text-zinc-400 hover:text-white disabled:opacity-20 px-1"
              >◀</button>
              <button
                onClick={() => activeIdx! < total - 1 && openCard(activeIdx! + 1)}
                disabled={activeIdx === total - 1}
                className="text-xs text-zinc-400 hover:text-white disabled:opacity-20 px-1"
              >▶</button>
            </div>
          </div>

          {/* 플립 카드 */}
          <div
            onClick={() => !flipped && setFlipped(true)}
            className={`flex-1 min-h-[200px] rounded-2xl border flex flex-col items-center justify-center p-6 transition-all duration-200 cursor-pointer text-center relative ${
              rated[activeCard.idx]
                ? `${META_CONFIG[rated[activeCard.idx]].cardBg} ${META_CONFIG[rated[activeCard.idx]].cardBorder}`
                : flipped
                ? 'bg-sky-50 border-sky-200'
                : 'bg-amber-50 border-amber-200 hover:border-amber-300'
            }`}
          >
            {rated[activeCard.idx] && (
              <span className="absolute top-3 right-3 text-xl">
                {META_CONFIG[rated[activeCard.idx]].emoji}
              </span>
            )}
            {!flipped ? (
              <>
                <p className="text-[10px] text-amber-500 mb-4 uppercase tracking-wider font-semibold">탭하면 뒤집기</p>
                <p className="text-zinc-800 text-xl font-bold leading-relaxed">{activeCard.front}</p>
                {activeCard.timestamp && <p className="text-orange-500/70 font-mono text-xs mt-3">{activeCard.timestamp}</p>}
              </>
            ) : (
              <>
                <p className="text-[10px] text-sky-500 mb-4 uppercase tracking-wider font-semibold">정답</p>
                <p className="text-zinc-700 text-base leading-relaxed whitespace-pre-wrap">{activeCard.back}</p>
              </>
            )}
          </div>

          {/* 3단계 평가 */}
          {flipped && !rated[activeCard.idx] && (
            <div className="space-y-2 shrink-0">
              <p className="text-center text-[10px] text-zinc-400">이 카드를 얼마나 이해했나요?</p>
              <div className="flex gap-2">
                {(Object.entries(META_CONFIG) as [MetaLevel, typeof META_CONFIG[MetaLevel]][]).map(([level, cfg]) => (
                  <button
                    key={level}
                    onClick={() => handleMeta(level)}
                    disabled={submitting}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-50 ${cfg.btn}`}
                  >
                    <span className="block text-lg mb-0.5">{cfg.emoji}</span>
                    <span className="block">{cfg.label}</span>
                    <span className="block text-[9px] opacity-70 mt-0.5">{cfg.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {flipped && rated[activeCard.idx] && (
            <p className="text-center text-xs text-zinc-400 shrink-0">
              {META_CONFIG[rated[activeCard.idx]].emoji} {META_CONFIG[rated[activeCard.idx]].hint}에 다시 출제돼요
            </p>
          )}

          {!flipped && (
            <p className="text-center text-[10px] text-zinc-400 shrink-0">카드를 탭해서 답 확인 후 평가하세요</p>
          )}
        </div>
      ) : (
        /* 그리드 뷰 */
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 auto-rows-min">
            {cards.map((card, i) => {
              const rating = rated[card.idx]
              const cfg = rating ? META_CONFIG[rating] : null
              const pastel = CARD_PASTEL[i % CARD_PASTEL.length]
              return (
                <button
                  key={card.idx}
                  onClick={() => openCard(i)}
                  className={`rounded-xl border p-3 text-left flex flex-col gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98] relative ${
                    cfg ? `${cfg.cardBg} ${cfg.cardBorder}` : pastel
                  }`}
                >
                  {/* 상태 뱃지 */}
                  {cfg ? (
                    <span className={`self-start text-[9px] font-bold px-1.5 py-0.5 rounded-full ${cfg.badgeBg}`}>
                      {cfg.emoji} {cfg.label}
                    </span>
                  ) : (
                    <span className="self-start text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white/60 text-zinc-600">
                      미완료
                    </span>
                  )}
                  <p className="text-xs font-semibold leading-snug line-clamp-3 text-zinc-800">
                    {card.front}
                  </p>
                  {card.timestamp && (
                    <p className="text-orange-600/60 font-mono text-[9px]">{card.timestamp}</p>
                  )}
                </button>
              )
            })}
          </div>
          {!done && (
            <p className="text-center text-[10px] text-zinc-400 mt-4 mb-2">카드를 클릭해서 풀어보세요</p>
          )}
        </div>
      )}
    </div>
  )
}
