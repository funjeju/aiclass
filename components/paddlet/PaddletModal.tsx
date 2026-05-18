'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/providers/AuthProvider'
import { db } from '@/lib/firebase'
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore'
import type { Comment } from '@/lib/comments'
import PaddletCard from './PaddletCard'
import type { SummarizeResponse } from '@/types/summary'

const CARD_COLORS = [
  { id: 'orange', dot: 'bg-orange-400' },
  { id: 'yellow', dot: 'bg-yellow-400' },
  { id: 'green',  dot: 'bg-emerald-400' },
  { id: 'blue',   dot: 'bg-blue-400' },
  { id: 'purple', dot: 'bg-purple-400' },
  { id: 'pink',   dot: 'bg-pink-400' },
]

const CARD_ICONS = ['✨', '🎯', '💡', '🔥', '💬', '🌟', '👍', '📌']

function summaryToText(summary: unknown): string {
  if (!summary) return ''
  if (typeof summary === 'string') return summary
  const s = summary as Record<string, any>
  const parts: string[] = []

  // learning: subject + concepts + key_points
  if (s.subject) {
    parts.push(`📌 ${s.subject}`)
    if (Array.isArray(s.concepts) && s.concepts.length) {
      parts.push('─ 핵심 개념')
      s.concepts.forEach((c: any) => parts.push(`• ${c.name}: ${c.desc}`))
    }
    if (Array.isArray(s.key_points) && s.key_points.length) {
      parts.push('─ 주요 포인트')
      s.key_points.forEach((k: any) => parts.push(`• ${k.point || k}`))
    }
    if (Array.isArray(s.examples) && s.examples.length) {
      parts.push('─ 예시')
      s.examples.forEach((e: any) => parts.push(`• ${e.desc || e}`))
    }
  }
  // news: headline + three_line_summary + key_moments
  else if (s.headline) {
    parts.push(`📰 ${s.headline}`)
    if (s.three_line_summary) parts.push(s.three_line_summary)
    if (Array.isArray(s.key_moments) && s.key_moments.length) {
      parts.push('─ 주요 내용')
      s.key_moments.forEach((k: any) => parts.push(`• ${k.point || k}`))
    }
  }
  // selfdev: core_message + insights + quotes
  else if (s.core_message) {
    parts.push(`💡 ${s.core_message.text || s.core_message}`)
    if (Array.isArray(s.insights) && s.insights.length) {
      parts.push('─ 인사이트')
      s.insights.forEach((i: any) => parts.push(`• ${i.point || i}`))
    }
    if (Array.isArray(s.quotes) && s.quotes.length) {
      parts.push('─ 명언')
      s.quotes.forEach((q: any) => parts.push(`"${q.text || q}"`))
    }
  }
  // recipe: dish_name + steps + key_tips
  else if (s.dish_name) {
    parts.push(`🍳 ${s.dish_name}`)
    if (Array.isArray(s.steps) && s.steps.length) {
      parts.push('─ 조리 순서')
      s.steps.forEach((st: any, i: number) => parts.push(`${i + 1}. ${st.desc || st.title || st}`))
    }
    if (Array.isArray(s.key_tips) && s.key_tips.length) {
      parts.push('─ 핵심 팁')
      s.key_tips.forEach((t: any) => parts.push(`• ${t}`))
    }
  }
  // travel: destination + places
  else if (s.destination) {
    parts.push(`✈️ ${s.destination}`)
    if (Array.isArray(s.places) && s.places.length) {
      s.places.forEach((p: any) => parts.push(`📍 ${p.name}: ${p.desc}`))
    }
    if (Array.isArray(s.practical_info) && s.practical_info.length) {
      parts.push('─ 실용 정보')
      s.practical_info.forEach((t: any) => parts.push(`• ${t}`))
    }
  }
  // tips: topic + tips
  else if (s.topic && Array.isArray(s.tips)) {
    parts.push(`🎯 ${s.topic}`)
    s.tips.forEach((t: any) => parts.push(`${t.number || '•'}. ${t.title}: ${t.desc}`))
    if (Array.isArray(s.top3) && s.top3.length) {
      parts.push('─ TOP 3')
      s.top3.forEach((t: any) => parts.push(`★ ${t}`))
    }
  }
  // story: title + characters + timeline
  else if (s.genre) {
    parts.push(`📖 ${s.title || ''} (${s.genre})`)
    if (Array.isArray(s.characters) && s.characters.length) {
      parts.push('─ 등장인물')
      s.characters.forEach((c: any) => parts.push(`• ${c.name}: ${c.desc}`))
    }
    if (Array.isArray(s.timeline) && s.timeline.length) {
      parts.push('─ 줄거리')
      s.timeline.forEach((t: any) => parts.push(`• ${t.event || t}`))
    }
    if (s.conclusion) parts.push(`결말: ${s.conclusion}`)
  }
  // report: context_summary + sections
  else if (s.context_summary) {
    parts.push(s.context_summary)
    if (Array.isArray(s.sections) && s.sections.length) {
      s.sections.forEach((sec: any) => {
        if (sec.heading) parts.push(`▸ ${sec.heading}`)
        if (sec.body) parts.push(sec.body)
      })
    }
    if (s.conclusion) parts.push(`결론: ${s.conclusion}`)
  }
  // english: key_message + expressions
  else if (Array.isArray(s.expressions)) {
    if (s.key_message) parts.push(`📌 ${s.key_message}`)
    parts.push('─ 핵심 표현')
    s.expressions.forEach((e: any) => parts.push(`• "${e.text}" → ${e.meaning}`))
    if (Array.isArray(s.vocabulary) && s.vocabulary.length) {
      parts.push('─ 주요 단어')
      s.vocabulary.forEach((v: any) => parts.push(`• ${v.word}: ${v.meaning}`))
    }
  }
  // voice: main_topic + key_points
  else if (s.main_topic) {
    parts.push(`🎙️ ${s.main_topic}`)
    if (Array.isArray(s.key_points) && s.key_points.length) {
      s.key_points.forEach((k: any) => parts.push(`• ${k.point || k}`))
    }
    if (Array.isArray(s.action_items) && s.action_items.length) {
      parts.push('─ 액션 아이템')
      s.action_items.forEach((a: any) => parts.push(`☑ ${a}`))
    }
  }

  return parts.join('\n\n') || (s.title ? s.title : '')
}

function randomColor() {
  return CARD_COLORS[Math.floor(Math.random() * CARD_COLORS.length)].id
}

interface Props {
  sessionId: string
  data: SummarizeResponse
  onClose: () => void
}

export default function PaddletModal({ sessionId, data, onClose }: Props) {
  const { user, userProfile } = useAuth()

  const isTeacher = userProfile?.role === 'teacher'

  const [comments, setComments]         = useState<Comment[]>([])
  const [text, setText]                 = useState('')
  const [selectedColor, setSelectedColor] = useState(randomColor)
  const [selectedIcon, setSelectedIcon]   = useState('✨')
  const [isPinned, setIsPinned]         = useState(false)
  const [submitting, setSubmitting]     = useState(false)
  const [activeTab, setActiveTab]       = useState<'summary' | 'transcript'>('summary')
  const cardsEndRef = useRef<HTMLDivElement>(null)

  // Real-time subscription
  useEffect(() => {
    const q = query(collection(db, 'comments'), where('sessionId', '==', sessionId))
    const unsub = onSnapshot(q, snap => {
      const items = snap.docs
        .map(d => ({ id: d.id, ...d.data() }) as Comment)
        .filter(c => !c.parentId)
        .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0))
      setComments(items)
    })
    return () => unsub()
  }, [sessionId])

  // Scroll to latest card on new comment
  useEffect(() => {
    cardsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [comments.length])

  // Escape key closes modal
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const handleSubmit = async () => {
    if (!text.trim() || !user) return
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'comments'), {
        sessionId,
        segmentId: null,
        segmentLabel: null,
        parentId: null,
        userId: user.uid,
        userDisplayName: userProfile?.displayName || user.displayName || '익명',
        userPhotoURL: user.photoURL || '',
        text: text.trim(),
        paddletColor: selectedColor,
        paddletIcon: selectedIcon,
        pinned: isPinned,
        createdAt: serverTimestamp(),
      })
      if (isPinned) setIsPinned(false)
      setText('')
      // Emit event so CommentSection in background also updates its count
      window.dispatchEvent(new CustomEvent('segment-comment-added', {
        detail: {
          id: `_paddlet_${Date.now()}_${Math.random()}`,
          sessionId,
          segmentId: null,
          segmentLabel: null,
          parentId: null,
          userId: user.uid,
          userDisplayName: userProfile?.displayName || user.displayName || '익명',
          userPhotoURL: user.photoURL || '',
          text: text.trim(),
          createdAt: new Date(),
          paddletColor: selectedColor,
          paddletIcon: selectedIcon,
          pinned: isPinned,
        },
      }))
    } catch {
      alert('제출에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  const summaryText = summaryToText(data.summary)
  const pinnedComments  = comments.filter(c => c.pinned)
  const regularComments = comments.filter(c => !c.pinned)

  return (
    <div className="fixed inset-0 z-[70] bg-zinc-950 flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 shrink-0 bg-zinc-950">
        <span className="text-lg leading-none">📋</span>
        <h2 className="font-bold text-white text-sm flex-1 truncate">{data.title}</h2>
        <span className="text-xs text-zinc-500 shrink-0">{comments.length}개의 카드</span>
        <button
          onClick={onClose}
          className="shrink-0 px-3 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-xs font-semibold transition-colors"
        >
          닫기
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* LEFT — 40% */}
        <div className="w-[40%] flex flex-col border-r border-zinc-800 min-h-0">
          {/* Player */}
          {data.videoId ? (
            <div className="aspect-video bg-black shrink-0">
              <iframe
                src={`https://www.youtube.com/embed/${data.videoId}?autoplay=0&rel=0`}
                className="w-full h-full"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video bg-zinc-900 flex items-center justify-center shrink-0">
              <span className="text-zinc-600 text-sm">영상 없음</span>
            </div>
          )}

          {/* Mini tab bar */}
          <div className="flex border-b border-zinc-800 shrink-0 bg-zinc-900">
            {(['summary', 'transcript'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-semibold transition-colors ${
                  activeTab === tab
                    ? 'text-white border-b-2 border-orange-500'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tab === 'summary' ? '요약' : '전체 자막'}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-4 text-sm text-zinc-300 leading-relaxed">
            {activeTab === 'summary' ? (
              <div className="whitespace-pre-wrap">{summaryText}</div>
            ) : (
              <div className="space-y-3">
                {data.transcript
                  ? data.transcript.split('\n').map((line, i) => {
                      const m = line.match(/^\[([\d:]+)\]\s(.*)/)
                      if (m) {
                        return (
                          <div key={i} className="flex gap-2">
                            <span className="text-orange-400 font-mono text-xs shrink-0 mt-0.5">{m[1]}</span>
                            <span className="text-zinc-300">{m[2]}</span>
                          </div>
                        )
                      }
                      return line.trim() ? <p key={i} className="text-zinc-400">{line}</p> : null
                    })
                  : <p className="text-zinc-600 text-center py-10">자막 없음</p>
                }
              </div>
            )}
          </div>
        </div>

        {/* RIGHT — 60% */}
        <div className="flex-1 flex flex-col min-h-0 bg-zinc-950">
          {/* Cards area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 📢 공지 섹션 */}
            {pinnedComments.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-400">📢 선생님 공지</span>
                  <div className="flex-1 h-px bg-amber-500/20" />
                </div>
                {pinnedComments.map(c => (
                  <div
                    key={c.id}
                    className="w-full rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">📢</span>
                      <span className="text-amber-300 text-xs font-bold">{c.userDisplayName}</span>
                      <span className="ml-auto text-[10px] text-zinc-600">
                        {c.createdAt?.toDate?.()?.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) ?? ''}
                      </span>
                      {c.userId === user?.uid && (
                        <span className="text-[10px] text-amber-600 cursor-default">공지</span>
                      )}
                    </div>
                    <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">{c.text}</p>
                  </div>
                ))}
              </div>
            )}

            {/* 일반 카드 섹션 */}
            {regularComments.length === 0 && pinnedComments.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-zinc-600 gap-4">
                <span className="text-5xl">📌</span>
                <p className="text-sm text-center">
                  첫 번째 카드를 올려보세요!<br />
                  <span className="text-xs opacity-60">의견, 질문, 느낀 점을 자유롭게 공유하세요</span>
                </p>
              </div>
            ) : regularComments.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 auto-rows-min">
                {regularComments.map(c => (
                  <PaddletCard
                    key={c.id}
                    comment={c}
                    isOwn={c.userId === user?.uid}
                  />
                ))}
                <div ref={cardsEndRef} />
              </div>
            ) : null}
          </div>

          {/* Input area */}
          <div className="shrink-0 border-t border-zinc-800 p-4 flex flex-col gap-3 bg-zinc-900/50">
            {/* Pickers row */}
            <div className="flex items-center gap-4">
              {/* Color swatches */}
              <div className="flex gap-1.5 items-center">
                <span className="text-[10px] text-zinc-600 mr-0.5">색상</span>
                {CARD_COLORS.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedColor(c.id)}
                    className={`w-4 h-4 rounded-full border-2 transition-all ${c.dot} ${
                      selectedColor === c.id ? 'border-white scale-125' : 'border-transparent opacity-50'
                    }`}
                  />
                ))}
              </div>
              {/* Icon picker */}
              <div className="flex gap-0.5 items-center">
                <span className="text-[10px] text-zinc-600 mr-0.5">아이콘</span>
                {CARD_ICONS.map(ic => (
                  <button
                    key={ic}
                    onClick={() => setSelectedIcon(ic)}
                    className={`text-sm w-6 h-6 flex items-center justify-center rounded transition-colors ${
                      selectedIcon === ic ? 'bg-white/20' : 'hover:bg-white/10 opacity-50'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            {/* 선생님 공지 고정 토글 */}
            {isTeacher && (
              <button
                onClick={() => setIsPinned(v => !v)}
                className={`self-start flex items-center gap-1.5 px-3 h-7 rounded-full text-xs font-semibold border transition-all ${
                  isPinned
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-amber-400 hover:border-amber-500/40'
                }`}
              >
                📢 {isPinned ? '공지로 고정됨' : '공지로 고정'}
              </button>
            )}

            {/* Text + submit */}
            <div className="flex gap-2">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
                rows={2}
                placeholder={user ? '의견을 입력하세요... (Enter로 제출, Shift+Enter 줄바꿈)' : '로그인 후 참여할 수 있습니다'}
                disabled={!user || submitting}
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm p-3 resize-none focus:outline-none focus:border-orange-500/50 disabled:opacity-50 placeholder-zinc-400"
              />
              <button
                onClick={handleSubmit}
                disabled={!user || !text.trim() || submitting}
                className="shrink-0 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed self-stretch"
              >
                {submitting ? '...' : '올리기'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
