'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/providers/AuthProvider'
import { db } from '@/lib/firebase'
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore'
import type { Comment } from '@/lib/comments'
import ClassWallCard from './ClassWallCard'
import type { SummarizeResponse } from '@/types/summary'
import SummaryShell from '@/components/summary/SummaryShell'
import FlashcardTab from '@/components/pinboard/FlashcardTab'
import { activateVote, deactivateVote, onVoteSessionChange, type VoteSession } from '@/lib/voteSession'

// ── 선생님 전용: 퀴즈카드 AI 생성 ──────────────────────────────────────────────
function QuizCardGenerator({ sessionId, data }: { sessionId: string; data: SummarizeResponse }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  const handleGenerate = async () => {
    setStatus('loading')
    setMsg('')
    try {
      const res = await fetch('/api/quiz/auto-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
      const json = await res.json()
      if (json.success) {
        setStatus('done')
        setMsg(`${json.questionCount}개 퀴즈 생성 완료`)
      } else if (json.skipped) {
        setStatus('done')
        setMsg(json.reason === 'quiz already exists' ? '이미 퀴즈가 있습니다' : `건너뜀: ${json.reason}`)
      } else {
        setStatus('error')
        setMsg('생성 실패')
      }
    } catch {
      setStatus('error')
      setMsg('서버 오류')
    }
  }

  const handleRegenerate = async () => {
    setStatus('loading')
    setMsg('')
    try {
      // quiz_sets 삭제 후 재생성
      const { getFirestore, deleteDoc, doc: fsDoc } = await import('firebase/firestore')
      const { app } = await import('@/lib/firebase')
      const fs = getFirestore(app)
      const cacheKey = data.videoId || sessionId
      await deleteDoc(fsDoc(fs, 'quiz_sets', cacheKey))
      const res = await fetch('/api/quiz/auto-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
      const json = await res.json()
      setStatus(json.success ? 'done' : 'error')
      setMsg(json.success ? `${json.questionCount}개 재생성 완료` : '재생성 실패')
    } catch {
      setStatus('error')
      setMsg('서버 오류')
    }
  }

  return (
    <div className="mb-4 p-3 rounded-xl border border-zinc-700 bg-zinc-900 flex items-center gap-3">
      <span className="text-xs text-zinc-400 flex-1">
        {status === 'idle' && 'AI 퀴즈카드가 없으면 자동 생성합니다.'}
        {status === 'loading' && <span className="animate-pulse">생성 중...</span>}
        {(status === 'done' || status === 'error') && (
          <span className={status === 'done' ? 'text-emerald-400' : 'text-red-400'}>{msg}</span>
        )}
      </span>
      {status !== 'loading' && (
        <>
          <button
            onClick={handleGenerate}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 text-xs font-bold transition-colors"
          >
            🤖 AI 퀴즈 생성
          </button>
          {status === 'done' && msg.includes('완료') && (
            <button
              onClick={handleRegenerate}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-400 text-xs transition-colors"
            >
              재생성
            </button>
          )}
        </>
      )}
    </div>
  )
}

const CARD_COLORS = [
  { id: 'orange', dot: 'bg-orange-400' },
  { id: 'yellow', dot: 'bg-yellow-400' },
  { id: 'green',  dot: 'bg-emerald-400' },
  { id: 'blue',   dot: 'bg-blue-400' },
  { id: 'purple', dot: 'bg-purple-400' },
  { id: 'pink',   dot: 'bg-pink-400' },
]
const CARD_ICONS = ['✨', '🎯', '💡', '🔥', '💬', '🌟', '👍', '📌']

function randomColor() {
  return CARD_COLORS[Math.floor(Math.random() * CARD_COLORS.length)].id
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function DonutChart({ agree, disagree, neutral }: { agree: number; disagree: number; neutral: number }) {
  const total = agree + disagree + neutral || 1
  const r = 36, cx = 44, cy = 44, circ = 2 * Math.PI * r
  const pct = { agree: agree / total, disagree: disagree / total, neutral: neutral / total }
  let offset = 0
  const slices = [
    { pct: pct.agree,    color: '#22c55e', label: '찬성' },
    { pct: pct.disagree, color: '#ef4444', label: '반대' },
    { pct: pct.neutral,  color: '#71717a', label: '중립' },
  ]
  return (
    <svg width={88} height={88}>
      {slices.map((s, i) => {
        const dash = s.pct * circ
        const el = (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none" stroke={s.color} strokeWidth={12}
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeDashoffset={-offset * circ}
            transform={`rotate(-90 ${cx} ${cy})`}
            className="transition-all duration-500"
          />
        )
        offset += s.pct
        return el
      })}
      <text x={cx} y={cy + 5} textAnchor="middle" style={{ fontSize: 14, fill: 'white', fontWeight: 700 }}>
        {total}표
      </text>
    </svg>
  )
}

interface Props {
  sessionId: string
  data: SummarizeResponse
  onClose: () => void
  getCurrentTime?: () => number | null
  onSeekTo?: (sec: number) => void
  isDebate?: boolean
}

export default function ClassWallModal({ sessionId, data, onClose, getCurrentTime, onSeekTo, isDebate }: Props) {
  const { user, userProfile } = useAuth()
  const isTeacher = userProfile?.role === 'teacher'

  const [comments, setComments]   = useState<Comment[]>([])
  const [cardMode, setCardMode]   = useState<'memo' | 'quiz' | 'vote'>('memo')
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript'>('summary')
  const cardsEndRef = useRef<HTMLDivElement>(null)

  const [text, setText]               = useState('')
  const [selectedColor, setSelectedColor] = useState(randomColor)
  const [selectedIcon, setSelectedIcon]   = useState('✨')
  const [isPinned, setIsPinned]       = useState(false)
  const [useTimestamp, setUseTimestamp] = useState(false)
  const [capturedSec, setCapturedSec]   = useState<number | null>(null)
  const [submitting, setSubmitting]     = useState(false)

  const iframeRef = useRef<HTMLIFrameElement>(null)

  // isDebate를 prop이 아닌 Firestore에서 실시간으로 읽어옴
  // (summaries 컬렉션 로드 시 isDebate 필드가 없는 경우 대비)
  const [liveIsDebate, setLiveIsDebate] = useState(isDebate ?? false)
  useEffect(() => {
    const q = query(collection(db, 'saved_summaries'), where('sessionId', '==', sessionId))
    return onSnapshot(q, snap => {
      if (!snap.empty) setLiveIsDebate(snap.docs[0].data().isDebate ?? false)
    })
  }, [sessionId])

  const [voteSession, setVoteSession]   = useState<VoteSession | null>(null)
  const [voteTopicInput, setVoteTopicInput] = useState('')
  const [myStance, setMyStance]         = useState<string | null>(null)
  const [voteComment, setVoteComment]   = useState('')
  const [votingSubmitting, setVotingSubmitting] = useState(false)

  const handleSeekTo = (sec: number) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func: 'seekTo', args: [sec, true] }),
      '*'
    )
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
      '*'
    )
  }

  useEffect(() => {
    const q = query(collection(db, 'comments'), where('sessionId', '==', sessionId))
    return onSnapshot(q, snap => {
      setComments(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }) as Comment)
          .filter(c => !c.parentId)
          .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0))
      )
    })
  }, [sessionId])

  useEffect(() => onVoteSessionChange(sessionId, setVoteSession), [sessionId])
  useEffect(() => { cardsEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [comments.length])
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleTimestampToggle = () => {
    if (!useTimestamp) {
      const sec = getCurrentTime?.() ?? null
      setCapturedSec(sec)
      setUseTimestamp(true)
    } else {
      setUseTimestamp(false)
      setCapturedSec(null)
    }
  }

  const handleSubmit = async () => {
    if (!text.trim() || !user) return
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'comments'), {
        sessionId,
        segmentId: null, segmentLabel: null, parentId: null,
        userId: user.uid,
        userDisplayName: userProfile?.displayName || user.displayName || '익명',
        userPhotoURL: user.photoURL || '',
        text: text.trim(),
        paddletColor: selectedColor,
        paddletIcon: selectedIcon,
        pinned: isPinned,
        cardType: 'memo',
        ...(useTimestamp && capturedSec != null ? { timestamp: capturedSec } : {}),
        createdAt: serverTimestamp(),
      })
      if (isPinned) setIsPinned(false)
      if (useTimestamp) { setUseTimestamp(false); setCapturedSec(null) }
      setText('')
      window.dispatchEvent(new CustomEvent('segment-comment-added', {
        detail: {
          id: `_classwall_${Date.now()}_${Math.random()}`,
          sessionId, segmentId: null, segmentLabel: null, parentId: null,
          userId: user.uid,
          userDisplayName: userProfile?.displayName || user.displayName || '익명',
          userPhotoURL: user.photoURL || '',
          text: text.trim(),
          createdAt: new Date(),
          paddletColor: selectedColor, paddletIcon: selectedIcon,
          pinned: isPinned, cardType: 'memo',
        },
      }))
    } catch { alert('제출에 실패했습니다.') }
    finally { setSubmitting(false) }
  }

  const handleVoteSubmit = async (stance: 'agree' | 'disagree' | 'neutral') => {
    if (!user || votingSubmitting) return
    setVotingSubmitting(true)
    setMyStance(stance)
    try {
      await addDoc(collection(db, 'comments'), {
        sessionId, segmentId: null, segmentLabel: null, parentId: null,
        userId: user.uid,
        userDisplayName: userProfile?.displayName || user.displayName || '익명',
        userPhotoURL: user.photoURL || '',
        text: voteComment.trim() || (stance === 'agree' ? '찬성합니다' : stance === 'disagree' ? '반대합니다' : '중립입니다'),
        cardType: 'vote',
        stance,
        createdAt: serverTimestamp(),
      })
      setVoteComment('')
    } catch { alert('투표에 실패했습니다.') }
    finally { setVotingSubmitting(false) }
  }

  const memoComments = comments.filter(c => c.cardType !== 'vote')
  const voteComments = comments.filter(c => c.cardType === 'vote')
  const pinnedComments  = memoComments.filter(c => c.pinned)
  const regularComments = memoComments.filter(c => !c.pinned)

  const voteCounts = {
    agree:    voteComments.filter(c => c.stance === 'agree').length,
    disagree: voteComments.filter(c => c.stance === 'disagree').length,
    neutral:  voteComments.filter(c => c.stance === 'neutral').length,
  }
  const myVote = voteComments.find(c => c.userId === user?.uid)

  const STANCE_CONFIG = {
    agree:    { label: '찬성', emoji: '👍', color: 'bg-green-500/20 border-green-500/50 text-green-300', dot: 'bg-green-500' },
    disagree: { label: '반대', emoji: '👎', color: 'bg-red-500/20 border-red-500/50 text-red-300',       dot: 'bg-red-500' },
    neutral:  { label: '중립', emoji: '🤝', color: 'bg-zinc-500/20 border-zinc-500/50 text-zinc-300',   dot: 'bg-zinc-500' },
  }

  // 토론용이면 퀴즈카드 탭 숨김
  const visibleTabs = ([
    { id: 'memo', label: '📝 메모잇' },
    ...(!liveIsDebate ? [{ id: 'quiz', label: '🃏 퀴즈카드' }] : []),
    { id: 'vote', label: `📊 찬반${voteSession?.isActive ? ' 🔴' : ''}` },
  ] as const)

  return (
    <div className="fixed inset-0 z-[70] bg-zinc-950 flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 shrink-0 bg-zinc-950">
        <span className="text-lg leading-none">🧱</span>
        <h2 className="font-bold text-white text-sm flex-1 truncate">ClassWall — {data.title}</h2>
        <span className="text-xs text-zinc-500 shrink-0">{memoComments.length}개의 카드</span>
        <button onClick={onClose} className="shrink-0 px-3 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-xs font-semibold transition-colors">닫기</button>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* LEFT — 40% */}
        <div className="w-[40%] flex flex-col border-r border-zinc-800 min-h-0">
          {data.videoId ? (
            <div className="aspect-video bg-black shrink-0">
              <iframe
                ref={iframeRef}
                src={`https://www.youtube.com/embed/${data.videoId}?autoplay=0&rel=0&enablejsapi=1`}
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
          <div className="flex border-b border-zinc-800 shrink-0 bg-zinc-900">
            {(['summary', 'transcript'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-semibold transition-colors ${activeTab === tab ? 'text-white border-b-2 border-orange-500' : 'text-zinc-500 hover:text-zinc-300'}`}>
                {tab === 'summary' ? '요약' : '전체 자막'}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {activeTab === 'summary' ? (
              <SummaryShell category={data.category} summary={data.summary} onSeek={() => {}} transcriptSource={data.transcriptSource} />
            ) : (
              <div className="space-y-2 text-sm">
                {data.transcript
                  ? data.transcript.split('\n').map((line, i) => {
                      const m = line.match(/^\[([\d:]+)\]\s(.*)/)
                      if (m) return (
                        <div key={i} className="flex gap-2">
                          <span className="text-orange-400 font-mono text-xs shrink-0 mt-0.5 w-10 text-right">{m[1]}</span>
                          <span className="text-zinc-300 leading-relaxed">{m[2]}</span>
                        </div>
                      )
                      return line.trim() ? <p key={i} className="text-zinc-400 ml-12">{line}</p> : null
                    })
                  : <p className="text-zinc-600 text-center py-10">자막 없음</p>
                }
              </div>
            )}
          </div>
        </div>

        {/* RIGHT — 60% */}
        <div className="flex-1 flex flex-col min-h-0 bg-zinc-950">
          {/* 카드 모드 탭 */}
          <div className="flex border-b border-zinc-800 shrink-0">
            {visibleTabs.map(t => (
              <button key={t.id} onClick={() => setCardMode(t.id as any)}
                className={`px-4 py-2.5 text-xs font-semibold transition-colors ${cardMode === t.id ? 'text-white border-b-2 border-orange-500' : 'text-zinc-500 hover:text-zinc-300'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── 퀴즈카드 탭 ── */}
          {cardMode === 'quiz' && !liveIsDebate && (
            <div className="flex-1 overflow-y-auto p-4">
              {isTeacher && (
                <QuizCardGenerator sessionId={sessionId} data={data} />
              )}
              <FlashcardTab data={data} userId={user?.uid} />
            </div>
          )}

          {/* ── 찬반 탭 ── */}
          {cardMode === 'vote' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {isTeacher ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      {!voteSession?.isActive ? (
                        <>
                          <input
                            value={voteTopicInput}
                            onChange={e => setVoteTopicInput(e.target.value)}
                            placeholder="투표 주제 입력 (예: 선의의 거짓말은 허용해야 한다)"
                            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-orange-500/50 placeholder-zinc-500"
                          />
                          <button
                            onClick={() => user && activateVote(sessionId, voteTopicInput, user.uid)}
                            className="shrink-0 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors"
                          >
                            투표 시작
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-3 w-full">
                          <span className="text-xs text-orange-300 font-semibold flex-1">🔴 투표 진행중: {voteSession.topic}</span>
                          <button
                            onClick={() => deactivateVote(sessionId)}
                            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs font-bold rounded-xl transition-colors"
                          >
                            투표 종료
                          </button>
                        </div>
                      )}
                    </div>

                    {voteComments.length > 0 && (
                      <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
                        <div className="flex items-center gap-6">
                          <DonutChart {...voteCounts} />
                          <div className="space-y-2 flex-1">
                            {(Object.entries(voteCounts) as [string, number][]).map(([k, v]) => {
                              const cfg = STANCE_CONFIG[k as keyof typeof STANCE_CONFIG]
                              const pct = Math.round((v / (voteComments.length || 1)) * 100)
                              return (
                                <div key={k} className="flex items-center gap-2">
                                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg.dot}`} />
                                  <span className="text-xs text-zinc-400 w-10">{cfg.emoji} {cfg.label}</span>
                                  <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full transition-all ${cfg.dot}`} style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="text-[10px] text-zinc-500 w-12 text-right">{v}명 ({pct}%)</span>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {(['agree', 'disagree', 'neutral'] as const).map(s => {
                      const group = voteComments.filter(c => c.stance === s)
                      if (!group.length) return null
                      const cfg = STANCE_CONFIG[s]
                      return (
                        <div key={s} className="space-y-1.5">
                          <p className="text-xs font-bold text-zinc-400">{cfg.emoji} {cfg.label} ({group.length}명)</p>
                          <div className="space-y-1">
                            {group.map(c => (
                              <div key={c.id} className="flex items-start gap-2 bg-zinc-900 rounded-xl px-3 py-2 text-xs">
                                <span className="font-semibold text-zinc-300 shrink-0">{c.userDisplayName}</span>
                                <span className="text-zinc-500">{c.text}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}

                    {voteComments.length === 0 && <p className="text-center text-zinc-600 py-8 text-sm">아직 투표 참여자가 없습니다</p>}
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {!voteSession?.isActive ? (
                      <div className="flex flex-col items-center justify-center h-48 gap-3 text-zinc-600">
                        <span className="text-4xl">📊</span>
                        <p className="text-sm">선생님이 투표를 시작하면 참여할 수 있어요</p>
                      </div>
                    ) : myVote ? (
                      <div className="space-y-4">
                        <p className="text-xs text-zinc-400 text-center">내 투표: <span className="font-bold text-white">{STANCE_CONFIG[myVote.stance as keyof typeof STANCE_CONFIG]?.label}</span> ✓</p>
                        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
                          <div className="flex items-center gap-6">
                            <DonutChart {...voteCounts} />
                            <div className="space-y-2 flex-1">
                              {(Object.entries(voteCounts) as [string, number][]).map(([k, v]) => {
                                const cfg = STANCE_CONFIG[k as keyof typeof STANCE_CONFIG]
                                const pct = Math.round((v / (voteComments.length || 1)) * 100)
                                return (
                                  <div key={k} className="flex items-center gap-2">
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg.dot}`} />
                                    <span className="text-xs text-zinc-400 w-10">{cfg.label}</span>
                                    <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                      <div className={`h-full rounded-full ${cfg.dot}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className="text-[10px] text-zinc-500 w-12 text-right">{v}명 ({pct}%)</span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="text-center">
                          <p className="text-[10px] text-orange-400 font-bold">🔴 투표 진행중</p>
                          <p className="text-white font-semibold text-sm mt-1">{voteSession.topic}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(['agree', 'disagree', 'neutral'] as const).map(s => {
                            const cfg = STANCE_CONFIG[s]
                            return (
                              <button
                                key={s}
                                onClick={() => setMyStance(s)}
                                className={`py-4 rounded-2xl border text-center transition-all ${myStance === s ? cfg.color : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-600'}`}
                              >
                                <span className="text-2xl block mb-1">{cfg.emoji}</span>
                                <span className="text-xs font-bold">{cfg.label}</span>
                              </button>
                            )
                          })}
                        </div>
                        {myStance && (
                          <div className="space-y-2">
                            <textarea
                              value={voteComment}
                              onChange={e => setVoteComment(e.target.value)}
                              placeholder="한 줄 의견 (선택)"
                              rows={2}
                              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm p-3 resize-none focus:outline-none focus:border-orange-500/50 placeholder-zinc-500"
                            />
                            <button
                              onClick={() => myStance && handleVoteSubmit(myStance as any)}
                              disabled={votingSubmitting}
                              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-colors disabled:opacity-40"
                            >
                              {votingSubmitting ? '제출 중...' : `${STANCE_CONFIG[myStance as keyof typeof STANCE_CONFIG]?.label}으로 제출`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 메모잇 탭 ── */}
          {cardMode === 'memo' && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {pinnedComments.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-400">📢 선생님 공지</span>
                      <div className="flex-1 h-px bg-amber-500/20" />
                    </div>
                    {pinnedComments.map(c => (
                      <div key={c.id} className="w-full rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base">📢</span>
                          <span className="text-amber-300 text-xs font-bold">{c.userDisplayName}</span>
                          {c.timestamp != null && (
                            <button onClick={() => handleSeekTo(c.timestamp!)} className="ml-1 text-orange-400/70 font-mono text-[10px] hover:text-orange-400">▶ {fmtSec(c.timestamp)}</button>
                          )}
                          <span className="ml-auto text-[10px] text-zinc-600">
                            {c.createdAt?.toDate?.()?.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) ?? ''}
                          </span>
                        </div>
                        <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {regularComments.length === 0 && pinnedComments.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-zinc-600 gap-4">
                    <span className="text-5xl">🧱</span>
                    <p className="text-sm text-center">첫 번째 카드를 올려보세요!<br /><span className="text-xs opacity-60">의견, 질문, 느낀 점을 자유롭게 공유하세요</span></p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 auto-rows-min">
                    {regularComments.map(c => (
                      <ClassWallCard key={c.id} comment={c} isOwn={c.userId === user?.uid} onSeekTo={handleSeekTo} />
                    ))}
                    <div ref={cardsEndRef} />
                  </div>
                )}
              </div>

              {/* 입력 영역 */}
              <div className="shrink-0 border-t border-zinc-800 p-4 flex flex-col gap-2.5 bg-zinc-900/50">
                <div className="flex items-center gap-4">
                  <div className="flex gap-1.5 items-center">
                    <span className="text-[10px] text-zinc-600 mr-0.5">색상</span>
                    {CARD_COLORS.map(c => (
                      <button key={c.id} onClick={() => setSelectedColor(c.id)}
                        className={`w-4 h-4 rounded-full border-2 transition-all ${c.dot} ${selectedColor === c.id ? 'border-white scale-125' : 'border-transparent opacity-50'}`} />
                    ))}
                  </div>
                  <div className="flex gap-0.5 items-center">
                    <span className="text-[10px] text-zinc-600 mr-0.5">아이콘</span>
                    {CARD_ICONS.map(ic => (
                      <button key={ic} onClick={() => setSelectedIcon(ic)}
                        className={`text-sm w-6 h-6 flex items-center justify-center rounded transition-colors ${selectedIcon === ic ? 'bg-white/20' : 'hover:bg-white/10 opacity-50'}`}>
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleTimestampToggle}
                    className={`flex items-center gap-1.5 px-3 h-7 rounded-full text-xs font-semibold border transition-all ${
                      useTimestamp
                        ? 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-orange-400 hover:border-orange-500/40'
                    }`}
                  >
                    ⏱ {useTimestamp && capturedSec != null ? fmtSec(capturedSec) : '특정 시간대 의견'}
                  </button>

                  {isTeacher && (
                    <button
                      onClick={() => setIsPinned(v => !v)}
                      className={`flex items-center gap-1.5 px-3 h-7 rounded-full text-xs font-semibold border transition-all ${
                        isPinned
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-amber-400 hover:border-amber-500/40'
                      }`}
                    >
                      📢 {isPinned ? '공지로 고정됨' : '공지로 고정'}
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <textarea
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() } }}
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
            </>
          )}
        </div>
      </div>
    </div>
  )
}
