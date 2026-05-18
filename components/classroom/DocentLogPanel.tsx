'use client'

import { useState, useEffect } from 'react'
import { getDocentLogsByClass, type DocentLog, type DocentQuestion } from '@/lib/docentLog'

interface SessionGroup {
  sessionId: string
  questions: { t: string | null; q: string; userName: string }[]
}

function tsToSec(t: string | null): number {
  if (!t) return -1
  const parts = t.split(':').map(Number)
  return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + (parts[2] ?? 0)
}

/** 30초 윈도우 내 타임스탬프를 동일 그룹으로 묶어 막힌 지점 TOP 3 반환 */
function getStuckPoints(questions: { t: string | null; q: string; userName: string }[]): {
  label: string; count: number; items: { q: string; userName: string }[]
}[] {
  const withTs = questions.filter(q => q.t)
  if (!withTs.length) return []

  const sorted = [...withTs].sort((a, b) => tsToSec(a.t) - tsToSec(b.t))
  const groups: { label: string; items: { q: string; userName: string }[] }[] = []

  for (const item of sorted) {
    const sec = tsToSec(item.t)
    const last = groups[groups.length - 1]
    if (last && Math.abs(tsToSec(last.label) - sec) <= 30) {
      last.items.push({ q: item.q, userName: item.userName })
    } else {
      groups.push({ label: item.t!, items: [{ q: item.q, userName: item.userName }] })
    }
  }

  return groups
    .map(g => ({ label: g.label, count: g.items.length, items: g.items }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
}

interface Props {
  classCode: string
}

export default function DocentLogPanel({ classCode }: Props) {
  const [logs, setLogs]       = useState<DocentLog[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    getDocentLogsByClass(classCode)
      .then(setLogs)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [classCode])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-500 gap-2 text-sm">
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        도슨트 질문 로그 불러오는 중...
      </div>
    )
  }

  if (!logs.length) {
    return (
      <div className="text-center py-20">
        <p className="text-4xl mb-3">🎓</p>
        <p className="text-gray-400 text-sm">아직 도슨트 질문 기록이 없습니다.</p>
        <p className="text-gray-600 text-xs mt-1">학생들이 AI 도슨트에게 질문하면 여기에 집계됩니다.</p>
      </div>
    )
  }

  // sessionId 기준으로 집계
  const sessionMap: Record<string, SessionGroup> = {}
  for (const log of logs) {
    if (!sessionMap[log.sessionId]) {
      sessionMap[log.sessionId] = { sessionId: log.sessionId, questions: [] }
    }
    for (const q of (log.questions ?? [])) {
      sessionMap[log.sessionId].questions.push({
        t: q.t,
        q: q.q,
        userName: log.userDisplayName,
      })
    }
  }

  const sessions = Object.values(sessionMap).sort((a, b) => b.questions.length - a.questions.length)

  // 전체 통계
  const totalQ  = logs.reduce((s, l) => s + (l.questions?.length ?? 0), 0)
  const students = new Set(logs.map(l => l.userId)).size

  return (
    <div className="space-y-6">
      {/* 요약 카드 */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: '총 질문 수',   value: totalQ,          icon: '💬' },
          { label: '질문한 학생', value: `${students}명`,  icon: '👤' },
          { label: '영상 수',     value: `${sessions.length}개`, icon: '🎬' },
        ].map(card => (
          <div key={card.label} className="bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-default)] p-4 text-center">
            <p className="text-2xl mb-1">{card.icon}</p>
            <p className="text-white font-bold text-xl">{card.value}</p>
            <p className="text-gray-500 text-xs mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* 영상별 질문 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-gray-300">📹 영상별 질문 분석</h3>
        {sessions.map(session => {
          const stuckPoints = getStuckPoints(session.questions)
          const isExpanded  = expanded === session.sessionId

          return (
            <div key={session.sessionId} className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-default)] overflow-hidden">
              {/* 세션 헤더 */}
              <button
                onClick={() => setExpanded(isExpanded ? null : session.sessionId)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--overlay-subtle)] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-base shrink-0">🎬</span>
                  <div className="min-w-0">
                    <p className="text-white text-sm font-semibold truncate">세션 {session.sessionId.slice(0, 8)}...</p>
                    <p className="text-gray-500 text-xs">{session.questions.length}개 질문 · {new Set(session.questions.map(q => q.userName)).size}명</p>
                  </div>
                </div>
                <span className="text-gray-500 text-xs shrink-0 ml-2">{isExpanded ? '▲' : '▼'}</span>
              </button>

              {isExpanded && (
                <div className="px-5 pb-5 space-y-4 border-t border-[var(--border-default)]">
                  {/* 막힌 지점 TOP 3 */}
                  {stuckPoints.length > 0 && (
                    <div className="pt-4">
                      <p className="text-xs font-bold text-orange-400 mb-2">🚧 막힌 지점 TOP {stuckPoints.length}</p>
                      <div className="space-y-2">
                        {stuckPoints.map((sp, i) => (
                          <div key={i} className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="font-mono text-orange-400 text-xs font-bold">{sp.label}</span>
                              <span className="text-[10px] bg-orange-500/20 text-orange-300 rounded-full px-2 py-0.5">{sp.count}명 질문</span>
                              <span className="text-gray-600 text-[10px] ml-auto">#{i + 1}</span>
                            </div>
                            <div className="space-y-1">
                              {sp.items.map((item, j) => (
                                <p key={j} className="text-gray-300 text-xs leading-relaxed">
                                  <span className="text-gray-500">{item.userName}: </span>{item.q}
                                </p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 전체 질문 목록 */}
                  <div>
                    <p className="text-xs font-bold text-gray-400 mb-2">전체 질문 ({session.questions.length})</p>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {session.questions.map((q, i) => (
                        <div key={i} className="flex gap-2 text-xs">
                          {q.t ? (
                            <span className="shrink-0 font-mono text-orange-400/70 w-10 text-right">{q.t}</span>
                          ) : (
                            <span className="shrink-0 w-10 text-gray-700 text-right">—</span>
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="text-gray-500">{q.userName}: </span>
                            <span className="text-gray-300">{q.q}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
