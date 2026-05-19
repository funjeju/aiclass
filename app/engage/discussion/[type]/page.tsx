'use client'

import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import {
  createDiscussion, onDiscussionChange, submitDiscussionResponse, closeDiscussion,
} from '@/lib/engage'
import type { DiscussionSession, DiscussionType } from '@/types/engage'

const TYPE_META: Record<string, { label: string; icon: string }> = {
  vote: { label: '찬반 투표', icon: '🗳️' },
  traffic_light: { label: '신호등 이해도', icon: '🚦' },
  slider: { label: '가치 수직선', icon: '📊' },
  pmi: { label: 'PMI 분석', icon: '💡' },
}

export default function DiscussionPage() {
  const { type } = useParams<{ type: string }>()
  const searchParams = useSearchParams()
  const classCode = searchParams.get('classCode') || ''
  const { user, userProfile } = useAuth()

  const isTeacher = userProfile?.role === 'teacher'
  const studentId = user?.uid || 'anonymous'
  const studentName = userProfile?.studentName || userProfile?.displayName || '익명'

  const [topic, setTopic] = useState('')
  const [comment, setComment] = useState('')
  const [discussion, setDiscussion] = useState<DiscussionSession | null>(null)
  const [discussionId, setDiscussionId] = useState<string | null>(null)
  const [myValue, setMyValue] = useState<string | number | null>(null)
  const [sliderVal, setSliderVal] = useState(50)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const meta = TYPE_META[type] || { label: '토론', icon: '💬' }

  // 기존 활성 토론 구독
  useEffect(() => {
    if (!classCode) return
    import('@/lib/engage').then(({ getActiveDiscussion }) => {
      getActiveDiscussion(classCode).then(d => {
        if (d && d.type === type) {
          setDiscussion(d)
          setDiscussionId(d.id)
        }
      })
    })
  }, [classCode, type])

  useEffect(() => {
    if (!discussionId) return
    return onDiscussionChange(discussionId, d => setDiscussion(d))
  }, [discussionId])

  const startDiscussion = async () => {
    if (!topic.trim() || !user) return
    setStarting(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/engage/discussions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classCode, type, topic, title: topic }),
      })
      const data = await res.json()
      setDiscussionId(data.discussionId)
    } finally {
      setStarting(false)
    }
  }

  const submitResponse = async (value: string | number) => {
    if (!discussionId || submitting || myValue !== null) return
    setSubmitting(true)
    setMyValue(value)
    try {
      await submitDiscussionResponse(discussionId, studentId, {
        value,
        comment,
        studentName,
        answeredAt: null,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const endDiscussion = async () => {
    if (!discussionId) return
    await closeDiscussion(discussionId)
  }

  const responses = discussion ? Object.values(discussion.responses) : []
  const total = responses.length

  // 집계
  const counts: Record<string, number> = {}
  responses.forEach(r => {
    const key = String(r.value)
    counts[key] = (counts[key] || 0) + 1
  })

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">{meta.label}</span>
        </div>

        {/* 토론 없음: 교사 시작 UI */}
        {!discussion && isTeacher && (
          <div className="flex flex-col gap-4">
            <div className="text-2xl text-center">{meta.icon}</div>
            <h1 className="text-lg font-black text-[var(--text-primary)] text-center">{meta.label}</h1>
            <textarea
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="토론 주제를 입력하세요"
              rows={3}
              className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-pink-500 text-sm resize-none"
            />
            <button
              onClick={startDiscussion}
              disabled={!topic.trim() || starting}
              className="w-full py-3 bg-pink-500 hover:bg-pink-400 text-white font-bold rounded-2xl text-sm transition-colors disabled:opacity-50"
            >
              {starting ? '시작 중...' : '🎙️ 토론 시작'}
            </button>
          </div>
        )}

        {!discussion && !isTeacher && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
            <div className="text-4xl animate-pulse">{meta.icon}</div>
            <div className="text-[var(--text-muted)] text-sm">선생님이 토론을 시작하면 참여할 수 있습니다</div>
          </div>
        )}

        {/* 토론 진행 중 */}
        {discussion && (
          <div className="flex flex-col gap-5">
            {/* 주제 */}
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-pink-500/30">
              <div className="text-xs font-bold text-pink-400 mb-1">{meta.icon} {meta.label}</div>
              <div className="text-base font-bold text-[var(--text-primary)]">{discussion.topic}</div>
              <div className="text-xs text-[var(--text-muted)] mt-1">{total}명 응답</div>
            </div>

            {/* 학생 참여 UI */}
            {discussion.status === 'active' && !isTeacher && myValue === null && (
              <div className="flex flex-col gap-3">
                {/* 찬반 투표 */}
                {type === 'vote' && (
                  <>
                    <div className="flex gap-3">
                      {[
                        { value: 'agree', label: '찬성', color: 'bg-blue-500', emoji: '👍' },
                        { value: 'disagree', label: '반대', color: 'bg-red-500', emoji: '👎' },
                        { value: 'neutral', label: '중립', color: 'bg-gray-500', emoji: '🤔' },
                      ].map(v => (
                        <button
                          key={v.value}
                          onClick={() => submitResponse(v.value)}
                          className={`flex-1 py-4 rounded-2xl ${v.color} hover:opacity-90 text-white font-black flex flex-col items-center gap-1 text-sm`}
                        >
                          <span className="text-2xl">{v.emoji}</span>
                          {v.label}
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder="한 줄 의견 (선택)"
                      rows={2}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none resize-none"
                    />
                  </>
                )}

                {/* 신호등 */}
                {type === 'traffic_light' && (
                  <div className="flex gap-4 justify-center">
                    {[
                      { value: 'green', emoji: '🟢', label: '완전 이해' },
                      { value: 'yellow', emoji: '🟡', label: '보통' },
                      { value: 'red', emoji: '🔴', label: '잘 모름' },
                    ].map(v => (
                      <button
                        key={v.value}
                        onClick={() => submitResponse(v.value)}
                        className="flex flex-col items-center gap-2 p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-pink-500 text-center transition-all"
                      >
                        <span className="text-4xl">{v.emoji}</span>
                        <span className="text-xs text-[var(--text-muted)] font-bold">{v.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 가치 수직선 */}
                {type === 'slider' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>0 — 완전 반대</span>
                      <span className="text-xl font-black text-pink-400">{sliderVal}</span>
                      <span>100 — 완전 찬성</span>
                    </div>
                    <input
                      type="range" min="0" max="100"
                      value={sliderVal}
                      onChange={e => setSliderVal(Number(e.target.value))}
                      className="w-full accent-pink-500"
                    />
                    <button
                      onClick={() => submitResponse(sliderVal)}
                      className="w-full py-3 bg-pink-500 hover:bg-pink-400 text-white font-bold rounded-2xl text-sm"
                    >
                      제출 ({sliderVal}점)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 제출 완료 */}
            {discussion.status === 'active' && !isTeacher && myValue !== null && (
              <div className="text-center py-8">
                <div className="text-3xl mb-2">✅</div>
                <div className="text-sm text-emerald-400 font-bold">응답 완료!</div>
                <div className="text-xs text-[var(--text-muted)] mt-1">선생님이 결과를 공개할 때까지 기다려주세요</div>
              </div>
            )}

            {/* 교사 결과 대시보드 */}
            {isTeacher && (
              <div className="flex flex-col gap-3">
                {type === 'vote' && (
                  <div className="flex gap-3">
                    {[
                      { value: 'agree', label: '찬성', color: 'bg-blue-500/20 border-blue-500/30 text-blue-300' },
                      { value: 'disagree', label: '반대', color: 'bg-red-500/20 border-red-500/30 text-red-300' },
                      { value: 'neutral', label: '중립', color: 'bg-gray-500/20 border-gray-500/30 text-gray-300' },
                    ].map(v => (
                      <div key={v.value} className={`flex-1 p-3 rounded-2xl border text-center ${v.color}`}>
                        <div className="text-2xl font-black">{counts[v.value] || 0}</div>
                        <div className="text-xs font-bold">{v.label}</div>
                        <div className="text-[10px] opacity-60">
                          {total > 0 ? Math.round((counts[v.value] || 0) / total * 100) : 0}%
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {type === 'traffic_light' && (
                  <div className="flex gap-3">
                    {[
                      { value: 'green', emoji: '🟢', label: '완전 이해' },
                      { value: 'yellow', emoji: '🟡', label: '보통' },
                      { value: 'red', emoji: '🔴', label: '잘 모름' },
                    ].map(v => (
                      <div key={v.value} className="flex-1 p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center">
                        <div className="text-2xl mb-1">{v.emoji}</div>
                        <div className="text-xl font-black text-[var(--text-primary)]">{counts[v.value] || 0}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">{v.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 의견 목록 */}
                {responses.filter(r => r.comment).length > 0 && (
                  <div>
                    <div className="text-xs font-bold text-[var(--text-muted)] mb-2">학생 의견</div>
                    <div className="flex flex-col gap-2">
                      {responses.filter(r => r.comment).map((r, i) => (
                        <div key={i} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                          <span className="text-[var(--text-muted)] mr-2">{r.studentName}</span>
                          {r.comment}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {discussion.status === 'active' && (
                  <button
                    onClick={endDiscussion}
                    className="w-full py-2.5 rounded-xl border border-[var(--border-default)] text-sm text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/30 transition-colors"
                  >
                    토론 종료
                  </button>
                )}
                {discussion.status === 'closed' && (
                  <div className="text-center text-xs text-[var(--text-muted)] py-2">토론 종료됨</div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
