'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Header from '@/components/common/Header'

type Mode = 'countdown' | 'stopwatch'

const PRESETS = [
  { label: '1분', seconds: 60 },
  { label: '3분', seconds: 180 },
  { label: '5분', seconds: 300 },
  { label: '10분', seconds: 600 },
  { label: '15분', seconds: 900 },
  { label: '30분', seconds: 1800 },
]

function formatTime(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export default function ClassTimerPage() {
  const [mode, setMode] = useState<Mode>('countdown')
  const [initialSeconds, setInitialSeconds] = useState(300)
  const [elapsed, setElapsed] = useState(0)         // stopwatch용
  const [remaining, setRemaining] = useState(300)   // countdown용
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [customMin, setCustomMin] = useState('5')
  const [customSec, setCustomSec] = useState('0')
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const clear = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
  }, [])

  const start = useCallback(() => {
    setRunning(true)
    setFinished(false)
    intervalRef.current = setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsed(e => e + 1)
      } else {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current!)
            setRunning(false)
            setFinished(true)
            return 0
          }
          return r - 1
        })
      }
    }, 1000)
  }, [mode])

  const pause = useCallback(() => {
    clear()
    setRunning(false)
  }, [clear])

  const reset = useCallback(() => {
    clear()
    setRunning(false)
    setFinished(false)
    setElapsed(0)
    setRemaining(initialSeconds)
  }, [clear, initialSeconds])

  const applyPreset = (seconds: number) => {
    setInitialSeconds(seconds)
    setRemaining(seconds)
    setRunning(false)
    setFinished(false)
    clear()
  }

  const applyCustom = () => {
    const secs = (parseInt(customMin) || 0) * 60 + (parseInt(customSec) || 0)
    if (secs > 0) applyPreset(secs)
  }

  useEffect(() => { return () => clear() }, [clear])

  const pct = mode === 'countdown'
    ? initialSeconds > 0 ? (remaining / initialSeconds) * 100 : 0
    : 0

  const isUrgent = mode === 'countdown' && remaining <= 10 && remaining > 0 && running

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-md mx-auto flex flex-col items-center gap-6">
        {/* Breadcrumb */}
        <div className="self-start flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">수업 타이머</span>
        </div>

        {/* 모드 전환 */}
        <div className="flex gap-1 bg-[var(--bg-elevated)] rounded-xl p-1">
          {(['countdown', 'stopwatch'] as Mode[]).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); reset() }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === m ? 'bg-pink-500 text-white' : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              {m === 'countdown' ? '⏳ 카운트다운' : '⏱ 스톱워치'}
            </button>
          ))}
        </div>

        {/* 타이머 디스플레이 */}
        <div className="relative w-56 h-56">
          {/* SVG 원형 진행 */}
          {mode === 'countdown' && (
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="var(--bg-elevated)" strokeWidth="6" />
              <circle
                cx="50" cy="50" r="45" fill="none"
                stroke={isUrgent ? '#ef4444' : finished ? '#10b981' : '#ec4899'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 45}`}
                strokeDashoffset={`${2 * Math.PI * 45 * (1 - pct / 100)}`}
                className="transition-all duration-1000"
              />
            </svg>
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className={`text-4xl font-black tabular-nums transition-colors ${
              isUrgent ? 'text-red-400 animate-pulse' :
              finished ? 'text-emerald-400' :
              'text-[var(--text-primary)]'
            }`}>
              {mode === 'countdown' ? formatTime(remaining) : formatTime(elapsed)}
            </div>
            {finished && <div className="text-xs text-emerald-400 font-bold mt-1">종료!</div>}
          </div>
        </div>

        {/* 컨트롤 버튼 */}
        <div className="flex gap-3">
          {!running ? (
            <button
              onClick={start}
              disabled={mode === 'countdown' && remaining === 0}
              className="px-8 py-3 bg-pink-500 hover:bg-pink-400 text-white font-black rounded-2xl transition-colors disabled:opacity-50"
            >
              {elapsed > 0 || remaining < initialSeconds ? '▶ 계속' : '▶ 시작'}
            </button>
          ) : (
            <button
              onClick={pause}
              className="px-8 py-3 bg-[var(--bg-elevated)] hover:bg-[var(--bg-elevated-2)] text-[var(--text-primary)] font-black rounded-2xl border border-[var(--border-default)] transition-colors"
            >
              ⏸ 일시정지
            </button>
          )}
          <button
            onClick={reset}
            className="px-4 py-3 bg-[var(--bg-elevated)] hover:bg-[var(--bg-elevated-2)] text-[var(--text-muted)] font-bold rounded-2xl border border-[var(--border-subtle)] transition-colors"
          >
            ↺
          </button>
        </div>

        {/* 프리셋 (카운트다운 전용) */}
        {mode === 'countdown' && (
          <div className="w-full">
            <div className="text-xs text-[var(--text-muted)] mb-2">빠른 설정</div>
            <div className="flex flex-wrap gap-2 mb-3">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  onClick={() => applyPreset(p.seconds)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    initialSeconds === p.seconds && !running
                      ? 'bg-pink-500 text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-white border border-[var(--border-subtle)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={customMin}
                onChange={e => setCustomMin(e.target.value)}
                min="0"
                className="w-16 text-center text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-2 py-1.5 outline-none text-[var(--text-primary)] focus:border-pink-500"
              />
              <span className="text-[var(--text-muted)] text-xs">분</span>
              <input
                type="number"
                value={customSec}
                onChange={e => setCustomSec(e.target.value)}
                min="0" max="59"
                className="w-16 text-center text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-2 py-1.5 outline-none text-[var(--text-primary)] focus:border-pink-500"
              />
              <span className="text-[var(--text-muted)] text-xs">초</span>
              <button
                onClick={applyCustom}
                className="px-3 py-1.5 bg-pink-500/20 hover:bg-pink-500/30 text-pink-300 text-xs font-bold rounded-xl border border-pink-500/30 transition-colors"
              >
                적용
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
