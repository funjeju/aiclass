'use client'

import { useState } from 'react'
import Link from 'next/link'
import QuizHeatmap from './QuizHeatmap'
import type { VideoHeatmap } from '@/lib/classroom'
import type { CardSessionData } from '@/app/api/classroom/quiz-dashboard/route'

// ── 메타인지 색상 ──────────────────────────────────────────────────────────────
function metaBar(complete: number, confused: number, unknown: number, total: number) {
  if (!total) return null
  const cp = Math.round((complete / total) * 100)
  const fp = Math.round((confused / total) * 100)
  const up = Math.round((unknown / total) * 100)
  return (
    <div className="flex h-2 rounded-full overflow-hidden w-full gap-px">
      {cp > 0 && <div className="bg-emerald-500 rounded-l-full" style={{ width: `${cp}%` }} title={`완전이해 ${cp}%`} />}
      {fp > 0 && <div className="bg-yellow-500" style={{ width: `${fp}%` }} title={`알쏭달쏭 ${fp}%`} />}
      {up > 0 && <div className="bg-red-500 rounded-r-full" style={{ width: `${up}%` }} title={`전혀모름 ${up}%`} />}
    </div>
  )
}

// ── 퀴즈카드 섹션 (review_schedule 집계) ──────────────────────────────────────
function CardSection({ session }: { session: CardSessionData }) {
  const totalResponses = session.questions.reduce((s, q) => s + q.total, 0)
  const needHelp = session.questions.filter(q => q.unknown / Math.max(q.total, 1) >= 0.4)

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[var(--bg-base)] border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm">🃏</span>
          <p className="text-sm font-bold text-white truncate">{session.videoTitle || '(제목 없음)'}</p>
          <span className="text-[10px] text-zinc-500 shrink-0">퀴즈카드</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {needHelp.length > 0 && (
            <span className="text-[10px] text-red-400 font-bold">⚠ {needHelp.length}개 이해 부족</span>
          )}
          <span className="text-[10px] text-zinc-600">{totalResponses}회 응답</span>
          {session.sessionId && (
            <Link href={`/result/${session.sessionId}`} className="text-[10px] text-orange-400 hover:text-orange-300">
              영상 보기 →
            </Link>
          )}
        </div>
      </div>
      <div className="divide-y divide-[var(--border-subtle)]">
        {session.questions.map(q => {
          const t = q.total || 1
          const unknownRate = q.unknown / t
          return (
            <div key={q.questionIdx} className="px-4 py-3 flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 w-10 shrink-0 font-mono">Q{q.questionIdx + 1}</span>
                <p className="text-xs text-white flex-1 truncate">{q.question}</p>
                <div className="flex items-center gap-2 shrink-0 text-[10px]">
                  <span className="text-emerald-400">✅ {q.complete}</span>
                  <span className="text-yellow-400">🤔 {q.confused}</span>
                  <span className="text-red-400">❓ {q.unknown}</span>
                  <span className="text-zinc-600">/ {q.total}명</span>
                </div>
              </div>
              <div className="pl-10 flex items-center gap-2">
                <div className="flex-1">{metaBar(q.complete, q.confused, q.unknown, q.total)}</div>
                {unknownRate >= 0.4 && (
                  <span className="text-[9px] text-red-400 font-bold shrink-0">집중 복습 필요</span>
                )}
              </div>
            </div>
          )
        })}
        {session.questions.length === 0 && (
          <p className="px-4 py-3 text-xs text-zinc-600">아직 응답 없음</p>
        )}
      </div>
    </div>
  )
}

// ── 영상 퀴즈 섹션 (heatmap 데이터) ───────────────────────────────────────────
function VideoQuizSection({ video }: { video: VideoHeatmap }) {
  const total = video.questions.reduce((s, q) => s + q.attempts, 0)
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[var(--bg-base)] border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm">🎯</span>
          <p className="text-sm font-bold text-white truncate">{video.videoTitle || '(제목 없음)'}</p>
          <span className="text-[10px] text-zinc-500 shrink-0">영상 퀴즈</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {video.questions.filter(q => q.wrongRate >= 0.6).length > 0 && (
            <span className="text-[10px] text-red-400 font-bold">⚠ 오답 집중 {video.questions.filter(q => q.wrongRate >= 0.6).length}문제</span>
          )}
          <span className="text-[10px] text-zinc-600">{total}회 응시</span>
          {video.sessionId && (
            <Link href={`/result/${video.sessionId}`} className="text-[10px] text-orange-400 hover:text-orange-300">
              영상 보기 →
            </Link>
          )}
        </div>
      </div>
      <div className="divide-y divide-[var(--border-subtle)]">
        {video.questions.map(q => (
          <div key={q.questionIdx} className="px-4 py-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-500 w-10 shrink-0 font-mono">Q{q.questionIdx + 1}</span>
              <p className="text-xs text-white flex-1 truncate">{q.question || `문제 ${q.questionIdx + 1}`}</p>
              <div className="flex items-center gap-2 shrink-0 text-[10px]">
                <span className="text-emerald-400">✓ {q.attempts - q.wrong}</span>
                <span className="text-red-400">✗ {q.wrong}</span>
                {(q.confusedCount + q.unknownCount) > 0 && (
                  <span className="text-yellow-400">🤔 {q.confusedCount + q.unknownCount}</span>
                )}
                <span className="text-zinc-600">/ {q.attempts}명</span>
              </div>
            </div>
            <div className="pl-10 flex items-center gap-2">
              <div className="flex-1 h-2 bg-[var(--overlay-subtle)] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${q.wrongRate === 0 ? 'bg-emerald-500' : q.wrongRate < 0.3 ? 'bg-yellow-500' : q.wrongRate < 0.6 ? 'bg-orange-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.max(q.wrongRate * 100, 3)}%` }}
                />
              </div>
              <span className={`text-[9px] font-bold shrink-0 ${q.wrongRate >= 0.6 ? 'text-red-400' : q.wrongRate >= 0.3 ? 'text-orange-400' : 'text-emerald-400'}`}>
                오답 {Math.round(q.wrongRate * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── 종합 요약 카드 ─────────────────────────────────────────────────────────────
function SummaryBar({ heatmaps, cardSessions }: { heatmaps: VideoHeatmap[]; cardSessions: CardSessionData[] }) {
  const totalVideoAttempts = heatmaps.flatMap(h => h.questions).reduce((s, q) => s + q.attempts, 0)
  const totalVideoWrong    = heatmaps.flatMap(h => h.questions).reduce((s, q) => s + q.wrong, 0)
  const totalCardResponses = cardSessions.flatMap(s => s.questions).reduce((s, q) => s + q.total, 0)
  const totalCardUnknown   = cardSessions.flatMap(s => s.questions).reduce((s, q) => s + q.unknown, 0)
  const totalCardComplete  = cardSessions.flatMap(s => s.questions).reduce((s, q) => s + q.complete, 0)

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      {[
        { label: '영상 퀴즈 응시', value: totalVideoAttempts, unit: '회', color: 'text-white' },
        { label: '영상 퀴즈 오답률', value: totalVideoAttempts ? Math.round((totalVideoWrong / totalVideoAttempts) * 100) : 0, unit: '%', color: (totalVideoWrong / Math.max(totalVideoAttempts, 1)) >= 0.4 ? 'text-red-400' : 'text-emerald-400' },
        { label: '퀴즈카드 응답', value: totalCardResponses, unit: '회', color: 'text-blue-400' },
        { label: '퀴즈카드 완전이해', value: totalCardResponses ? Math.round((totalCardComplete / totalCardResponses) * 100) : 0, unit: '%', color: 'text-emerald-400' },
      ].map(s => (
        <div key={s.label} className="bg-[var(--bg-base)] rounded-2xl border border-[var(--border-subtle)] px-4 py-3">
          <p className="text-[10px] text-zinc-500 mb-1">{s.label}</p>
          <p className={`text-2xl font-black ${s.color}`}>{s.value}<span className="text-sm font-normal ml-0.5">{s.unit}</span></p>
        </div>
      ))}
    </div>
  )
}

// ── 메인 컴포넌트 ──────────────────────────────────────────────────────────────
interface Props {
  heatmaps: VideoHeatmap[]
  cardSessions: CardSessionData[]
  folders?: { id: string; name: string; depth?: number; parentId?: string | null }[]
  folderVideos?: Record<string, { videoId: string; sessionId?: string; title: string }[]>
  loadingCards?: boolean
}

export default function QuizDashboard({ heatmaps, cardSessions, folders = [], folderVideos = {}, loadingCards }: Props) {
  const [view, setView] = useState<'dashboard' | 'heatmap'>('dashboard')

  // 영상별 히트맵과 카드를 sessionId 기준으로 매칭
  const heatmapBySessionId = Object.fromEntries(heatmaps.map(h => [h.sessionId, h]))
  const cardBySessionId    = Object.fromEntries(cardSessions.map(s => [s.sessionId, s]))

  // 등장한 모든 sessionId 수집
  const allSessionIds = [...new Set([
    ...heatmaps.map(h => h.sessionId).filter(Boolean),
    ...cardSessions.map(s => s.sessionId).filter(Boolean),
  ])]

  const hasAnyData = heatmaps.length > 0 || cardSessions.length > 0

  return (
    <div>
      {/* 헤더 + 뷰 전환 */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-2">
          <button
            onClick={() => setView('dashboard')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${view === 'dashboard' ? 'bg-orange-500 text-white' : 'bg-[var(--overlay-subtle)] text-gray-400 hover:bg-[var(--overlay-default)]'}`}
          >
            📊 대시보드
          </button>
          <button
            onClick={() => setView('heatmap')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${view === 'heatmap' ? 'bg-orange-500 text-white' : 'bg-[var(--overlay-subtle)] text-gray-400 hover:bg-[var(--overlay-default)]'}`}
          >
            🔥 히트맵
          </button>
        </div>
        {loadingCards && (
          <span className="text-[10px] text-zinc-500 animate-pulse">퀴즈카드 데이터 로딩 중...</span>
        )}
      </div>

      {!hasAnyData ? (
        <div className="text-center py-16 text-zinc-500 text-sm">
          아직 퀴즈 데이터가 없습니다.
        </div>
      ) : view === 'heatmap' ? (
        <QuizHeatmap heatmaps={heatmaps} folders={folders} folderVideos={folderVideos} />
      ) : (
        <>
          <SummaryBar heatmaps={heatmaps} cardSessions={cardSessions} />

          {allSessionIds.length === 0 ? (
            <div className="text-center py-10 text-zinc-600 text-sm">데이터 없음</div>
          ) : (
            <div className="space-y-4">
              {allSessionIds.map(sid => {
                const hm = heatmapBySessionId[sid]
                const cs = cardBySessionId[sid]
                return (
                  <div key={sid} className="space-y-2">
                    {hm && <VideoQuizSection video={hm} />}
                    {cs && <CardSection session={cs} />}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
