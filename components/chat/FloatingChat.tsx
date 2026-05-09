'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { SavedSummary } from '@/lib/db'

interface ChatMsg {
  role: 'user' | 'model'
  content: string
  relatedIds?: string[]
}

interface SummaryMeta {
  id: string
  sessionId: string
  title: string
  channel?: string
  category: string
  tags: string[]
  shortText?: string
  savedDate?: string
}

interface FloatingChatProps {
  summaries: SavedSummary[]
  source: 'mypage' | 'square'
  userId?: string
}

// ── 카테고리 라벨 / 동의어 ─────────────────────────────
const CATEGORY_LABEL: Record<string, string> = {
  recipe: '🍳 요리', english: '🔤 영어', learning: '📐 학습', news: '🗞️ 뉴스',
  selfdev: '💪 자기계발', travel: '🧳 여행', story: '🍿 스토리', tips: '💡 팁',
  voice: '🎙 녹음메모', report: '📋 보고서',
}

// 카테고리별 한국어 동의어 — 검색어 매칭에 사용
const CAT_SYNONYMS: Record<string, string[]> = {
  recipe:  ['요리', '레시피', '음식', '쿠킹', '조리', '밥', '반찬', '요리법', '식재료', '재료'],
  english: ['영어', '영문', '영어학습', '영어공부', '영어표현', '영단어', '영어회화'],
  learning:['학습', '공부', '강의', '수업', '교육', '학교', '과학', '수학', '역사', '지식'],
  news:    ['뉴스', '시사', '소식', '이슈', '사건', '보도', '최신'],
  selfdev: ['자기계발', '동기부여', '성장', '습관', '성공', '멘탈', '마인드셋', '목표'],
  travel:  ['여행', '관광', '여행지', '트래블', '해외', '국내여행', '투어'],
  story:   ['스토리', '영화', '드라마', '애니', '소설', '이야기', '리뷰', '줄거리'],
  tips:    ['팁', '꿀팁', '방법', '노하우', '비법', '하우투', '활용법'],
  voice:   ['녹음', '음성', '메모', '보이스'],
  report:  ['보고서', '리포트', '분석', '연구'],
}

// 한국어 조사·어미 제거 (검색 정규화용)
function stripKoreanParticles(word: string): string {
  return word.replace(/(에서|에게|이라고|이라는|이라|라는|라고|에는|에도|에서|부터|까지|처럼|보다|만큼|은|는|이|가|을|를|의|에|도|로|으로|와|과|나|이나|랑|이랑|한테)$/u, '')
}

// createdAt (Firestore Timestamp or Date) → 'YYYY.MM.DD'
function formatSavedDate(createdAt: any): string {
  if (!createdAt) return ''
  try {
    const d: Date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt)
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  } catch {
    return ''
  }
}

// 카테고리별 핵심 텍스트 추출 (contextSummary 없을 때 폴백)
function extractShortText(category: string, summary: any): string {
  if (!summary) return ''
  try {
    let parts: string[] = []
    switch (category) {
      case 'recipe':
        parts = [summary.dish_name, summary.key_tips?.slice(0, 2).join(' '), summary.steps?.slice(0, 2).map((s: any) => s.desc).join(' ')]
        break
      case 'english':
        parts = [summary.song_or_title, summary.expressions?.slice(0, 3).map((e: any) => e.text).join(' '), summary.patterns?.slice(0, 2).join(' ')]
        break
      case 'learning':
        parts = [summary.subject, summary.concepts?.slice(0, 2).map((c: any) => c.name + ' ' + c.desc).join(' '), summary.key_points?.slice(0, 2).map((k: any) => k.point).join(' ')]
        break
      case 'news':
        parts = [summary.headline, summary.three_line_summary, summary.five_w?.what]
        break
      case 'selfdev':
        parts = [summary.core_message?.text, summary.insights?.slice(0, 2).map((i: any) => i.point).join(' '), summary.checklist?.slice(0, 2).join(' ')]
        break
      case 'travel':
        parts = [summary.destination, summary.places?.slice(0, 2).map((p: any) => p.name + ' ' + p.desc).join(' '), summary.route]
        break
      case 'story':
        parts = [summary.title, summary.genre, summary.conclusion]
        break
      case 'tips':
        parts = [summary.topic, summary.key_message, summary.top3?.join(' ')]
        break
      default:
        parts = [JSON.stringify(summary).slice(0, 400)]
    }
    return parts.filter(Boolean).join(' ').slice(0, 400)
  } catch {
    return ''
  }
}

// ── 1단계: 클라이언트 키워드 필터 ─────────────────────
// 조사 제거 + 동의어 매칭으로 전체 영상에서 상위 50개 후보 선별
function buildCandidates(summaries: SavedSummary[], query: string, limit = 50): SummaryMeta[] {
  // 최신순으로 기본 정렬
  const sorted = [...summaries].sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() ?? a.createdAt?.getTime?.() ?? 0
    const bTime = b.createdAt?.toMillis?.() ?? b.createdAt?.getTime?.() ?? 0
    return bTime - aTime
  })

  const allMeta: SummaryMeta[] = sorted.map(s => ({
    id: s.id,
    sessionId: s.sessionId,
    title: s.title,
    channel: s.channel ?? '',
    category: s.category,
    tags: s.square_meta?.tags ?? [],
    shortText: s.contextSummary || extractShortText(s.category, s.summary),
    savedDate: formatSavedDate(s.createdAt),
  }))

  // 쿼리 없으면 최신 limit개
  const q = query.trim().toLowerCase()
  if (!q) return allMeta.slice(0, limit)

  // 쿼리 토큰화 + 조사 제거
  const words = q.split(/\s+/)
    .map(stripKoreanParticles)
    .filter(w => w.length >= 2)

  if (words.length === 0) return allMeta.slice(0, limit)

  // 스코어 계산
  const scored = allMeta.map(m => {
    const catLabel = (CATEGORY_LABEL[m.category] ?? m.category).replace(/[^\w가-힣]/g, '')
    const catSyns = CAT_SYNONYMS[m.category] ?? []

    let score = 0
    for (const w of words) {
      // 제목 매칭 (가중치 3)
      if (m.title.toLowerCase().includes(w)) score += 3
      // 카테고리 라벨 + 동의어 (가중치 2)
      if (catLabel.includes(w) || catSyns.some(syn => syn.includes(w) || w.includes(syn))) score += 2
      // 태그 (가중치 2)
      if (m.tags.some(t => t.toLowerCase().includes(w))) score += 2
      // 채널 (가중치 1)
      if ((m.channel ?? '').toLowerCase().includes(w)) score += 1
      // 내용 (가중치 1)
      if ((m.shortText ?? '').toLowerCase().includes(w)) score += 1
    }
    return { m, score }
  })

  const matched = scored
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.m)

  // 매칭 결과가 limit에 못 미치면 최신 항목으로 채움
  if (matched.length < limit) {
    const matchedIds = new Set(matched.map(m => m.id))
    const filler = allMeta
      .filter(m => !matchedIds.has(m.id))
      .slice(0, limit - matched.length)
    return [...matched, ...filler]
  }

  return matched
}

const QUICK_QUESTIONS: Record<'mypage' | 'square', string[]> = {
  mypage: ['저장한 요리 영상 있어?', '영어 공부 관련된 거 찾아줘', '최근에 저장한 거 뭐야?'],
  square: ['초보자용 영어 콘텐츠 추천해줘', '최근 올라온 팁 영상 뭐 있어?', '요리 영상 인기 있는 거 뭐야?'],
}

export default function FloatingChat({ summaries, source }: FloatingChatProps) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // 직전 검색에서 사용한 후보 목록 — 대화 이어가기 시 재활용
  const lastCandidatesRef = useRef<SummaryMeta[]>([])

  const contextLabel = source === 'mypage' ? '내 라이브러리' : '스퀘어'

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
        inputRef.current?.focus()
      }, 100)
    }
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const getSummaryById = (id: string) =>
    summaries.find(s => s.id === id || s.sessionId === id)

  const handleSend = async (text?: string) => {
    const query = (text ?? input).trim()
    if (!query || loading) return

    const userMsg: ChatMsg = { role: 'user', content: query }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      // ── 1단계: 클라이언트 키워드 필터 (전체 → 50개 후보) ──
      const fresh = buildCandidates(summaries, query, 50)
      // 후속 질문(대화 이어가기)일 때 이전 후보와 병합 — 새 검색 의도가 없어도 맥락 유지
      let summaryMeta = fresh
      if (messages.length > 0 && lastCandidatesRef.current.length > 0) {
        const freshIds = new Set(fresh.map(m => m.id))
        const merged = [
          ...fresh,
          ...lastCandidatesRef.current.filter(m => !freshIds.has(m.id)),
        ].slice(0, 50)
        summaryMeta = merged
      }
      lastCandidatesRef.current = summaryMeta

      // ── 2단계: Gemini 시맨틱 랭킹 ──
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          source,
          summaryMeta,
        }),
      })

      const data = await res.json()
      setMessages(prev => [...prev, {
        role: 'model',
        content: data.text ?? '오류가 발생했습니다.',
        relatedIds: data.relatedIds ?? [],
      }])
    } catch {
      setMessages(prev => [...prev, {
        role: 'model',
        content: '죄송해요, 오류가 발생했어요. 다시 시도해 주세요.',
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* 플로팅 버튼 */}
      <button
        onClick={() => setOpen(v => !v)}
        className={`fixed bottom-6 right-6 z-50 shadow-2xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 ${
          open
            ? 'w-14 h-14 rounded-full bg-[var(--bg-elevated-2)] text-white text-xl'
            : 'h-12 rounded-full bg-orange-500 hover:bg-orange-600 text-white px-4 gap-2'
        }`}
        title={`${contextLabel} AI 검색`}
      >
        {open ? (
          <span className="text-xl">✕</span>
        ) : (
          <>
            <span className="text-lg leading-none">🔍</span>
            <span className="hidden md:inline text-sm font-bold whitespace-nowrap">AI 맞춤검색</span>
          </>
        )}
      </button>

      {/* 채팅 패널 */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-[380px] h-[500px] bg-[var(--bg-base)] rounded-2xl flex flex-col shadow-2xl border border-[var(--border-default)] overflow-hidden">

          {/* 헤더 */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] shrink-0">
            <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-sm">🔍</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold">AI 검색 어시스턴트</p>
              <p className="text-[var(--text-subtle)] text-[11px]">{contextLabel} · {summaries.length}개 영상</p>
            </div>
            {messages.length > 0 && (
              <button
                onClick={() => { setMessages([]); lastCandidatesRef.current = [] }}
                className="text-[var(--text-subtle)] hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-[var(--overlay-subtle)] transition-colors"
              >
                초기화
              </button>
            )}
          </div>

          {/* 메시지 목록 */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-[var(--text-subtle)] text-sm text-center pt-2">
                  자연어로 영상을 검색해보세요.
                </p>
                <div className="space-y-1.5">
                  {QUICK_QUESTIONS[source].map(q => (
                    <button
                      key={q}
                      onClick={() => handleSend(q)}
                      className="w-full text-left text-xs px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-elevated-2)] transition-colors border border-[var(--border-subtle)]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[88%] space-y-1.5">
                  <div className={`px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-orange-500 text-white rounded-br-sm'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] rounded-bl-sm'
                  }`}>
                    {msg.content}
                  </div>

                  {/* 관련 영상 카드 */}
                  {msg.relatedIds && msg.relatedIds.length > 0 && (
                    <div className="space-y-1">
                      {msg.relatedIds.map(id => {
                        const item = getSummaryById(id)
                        if (!item) return null
                        return (
                          <Link
                            key={id}
                            href={`/result/${item.sessionId}`}
                            className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] hover:border-orange-500/40 transition-colors group"
                          >
                            {item.thumbnail ? (
                              <img src={item.thumbnail} alt="" className="w-12 h-8 object-cover rounded-md shrink-0 bg-[var(--bg-elevated)]" />
                            ) : (
                              <div className="w-12 h-8 rounded-md bg-[var(--bg-elevated)] shrink-0 flex items-center justify-center text-base">📄</div>
                            )}
                            <div className="min-w-0">
                              <p className="text-white text-xs font-medium truncate group-hover:text-orange-400 transition-colors">
                                {item.title}
                              </p>
                              <p className="text-[var(--text-subtle)] text-[10px]">
                                {CATEGORY_LABEL[item.category] ?? item.category}
                                {item.channel ? ` · ${item.channel}` : ''}
                              </p>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-[var(--bg-elevated)] text-[var(--text-subtle)] text-sm">
                  <span className="inline-flex gap-1 items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)] animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)] animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)] animate-bounce [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* 입력창 */}
          <div className="px-3 py-3 border-t border-[var(--border-default)] bg-[var(--bg-surface)] shrink-0">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                placeholder="찾고 싶은 영상을 자연어로 검색..."
                disabled={loading}
                className="flex-1 h-9 px-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-sm text-white placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-orange-500/50 transition-colors disabled:opacity-60"
              />
              <button
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="w-9 h-9 rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center disabled:opacity-40 transition-colors shrink-0"
              >
                <svg className="w-4 h-4 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
