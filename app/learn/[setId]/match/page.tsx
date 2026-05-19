'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { getLearnCards, getLearnSet } from '@/lib/learn'
import type { LearnCard, LearnSet, MatchTile } from '@/types/learn'

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

function buildTiles(cards: LearnCard[]): MatchTile[] {
  const picked = shuffle(cards).slice(0, 8)
  const tiles: MatchTile[] = []
  picked.forEach(card => {
    tiles.push({ id: `f-${card.id}`, cardId: card.id, side: 'front', text: card.front, matched: false, selected: false })
    tiles.push({ id: `b-${card.id}`, cardId: card.id, side: 'back', text: card.back, matched: false, selected: false })
  })
  return shuffle(tiles)
}

export default function MatchPage() {
  const { setId } = useParams<{ setId: string }>()
  const [set, setSet] = useState<LearnSet | null>(null)
  const [cards, setCards] = useState<LearnCard[]>([])
  const [tiles, setTiles] = useState<MatchTile[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string[]>([])
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(true)
  const [matchCount, setMatchCount] = useState(0)

  useEffect(() => {
    Promise.all([getLearnSet(setId), getLearnCards(setId)]).then(([s, c]) => {
      setSet(s)
      setCards(c)
      const t = buildTiles(c)
      setTiles(t)
      setLoading(false)
      setStartTime(Date.now())
    })
  }, [setId])

  // 타이머
  useEffect(() => {
    if (!startTime || done) return
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 500)
    return () => clearInterval(id)
  }, [startTime, done])

  const handleSelect = (tileId: string) => {
    const tile = tiles.find(t => t.id === tileId)
    if (!tile || tile.matched) return

    if (!selected) {
      setSelected(tileId)
      setTiles(prev => prev.map(t => t.id === tileId ? { ...t, selected: true } : t))
      return
    }

    if (selected === tileId) {
      setSelected(null)
      setTiles(prev => prev.map(t => t.id === tileId ? { ...t, selected: false } : t))
      return
    }

    const selTile = tiles.find(t => t.id === selected)!
    const isMatch = tile.cardId === selTile.cardId && tile.side !== selTile.side

    if (isMatch) {
      const newCount = matchCount + 1
      setMatchCount(newCount)
      setTiles(prev => prev.map(t =>
        t.id === tileId || t.id === selected
          ? { ...t, matched: true, selected: false }
          : t
      ))
      setSelected(null)
      if (newCount >= tiles.length / 2) {
        setDone(true)
      }
    } else {
      setWrong([tileId, selected])
      setTimeout(() => {
        setTiles(prev => prev.map(t =>
          t.id === tileId || t.id === selected
            ? { ...t, selected: false }
            : t
        ))
        setWrong([])
        setSelected(null)
      }, 600)
    }
  }

  const restart = () => {
    const t = buildTiles(cards)
    setTiles(t)
    setSelected(null)
    setWrong([])
    setDone(false)
    setMatchCount(0)
    setStartTime(Date.now())
    setElapsed(0)
  }

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  if (loading) return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
      <div className="text-[var(--text-muted)] animate-pulse">카드 불러오는 중...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans flex flex-col">
      {/* 헤더 */}
      <div className="px-4 py-4 flex items-center justify-between">
        <Link href={`/learn/${setId}`} className="text-[var(--text-muted)] hover:text-white text-xs transition-colors">← 돌아가기</Link>
        <div className="text-center">
          <div className="text-xs text-[var(--text-muted)]">{set?.title}</div>
          <div className="text-lg font-black text-[var(--text-primary)] tabular-nums">{formatTime(elapsed)}</div>
        </div>
        <div className="text-xs text-emerald-400 font-bold">{matchCount}/{tiles.length / 2} 매치</div>
      </div>

      {/* 완료 오버레이 */}
      {done && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-6 z-50">
          <div className="text-5xl">🎉</div>
          <div className="text-2xl font-black text-[var(--text-primary)]">완성!</div>
          <div className="text-3xl font-black text-emerald-400">{formatTime(elapsed)}</div>
          <div className="flex gap-3">
            <button onClick={restart} className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl text-sm">
              다시 하기
            </button>
            <Link href={`/learn/${setId}`} className="px-6 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] font-bold rounded-2xl text-sm hover:text-white transition-colors">
              돌아가기
            </Link>
          </div>
        </div>
      )}

      {/* 타일 그리드 */}
      <div className="flex-1 px-4 pb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto">
          {tiles.map(tile => {
            const isWrong = wrong.includes(tile.id)
            const isSelected = tile.selected
            return (
              <button
                key={tile.id}
                onClick={() => !tile.matched && handleSelect(tile.id)}
                disabled={tile.matched}
                className={`
                  min-h-[80px] p-3 rounded-2xl border text-sm font-bold text-center transition-all duration-200
                  ${tile.matched
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 opacity-60 cursor-default'
                    : isWrong
                    ? 'bg-red-500/20 border-red-500/40 text-red-300 scale-95'
                    : isSelected
                    ? 'bg-purple-500/20 border-purple-500/60 text-purple-300 scale-105 shadow-lg shadow-purple-500/20'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-purple-500/40 hover:bg-purple-500/10 active:scale-95'
                  }
                `}
              >
                {tile.text}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
