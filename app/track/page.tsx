'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getTrackTasks, getTrackNotices } from '@/lib/track'
import type { TrackTask, TrackNotice } from '@/types/track'

const TABS = ['과제', '공지'] as const
type Tab = typeof TABS[number]

function formatDate(ts: any): string {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

function isOverdue(ts: any): boolean {
  if (!ts) return false
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d < new Date()
}

const STATUS_CLS: Record<TrackTask['status'], string> = {
  draft: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
  published: 'bg-blue-500/20 text-blue-300',
  closed: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
}
const STATUS_LABEL: Record<TrackTask['status'], string> = {
  draft: '초안',
  published: '게시됨',
  closed: '마감',
}

export default function TrackPage() {
  const { userProfile } = useAuth()
  const [tab, setTab] = useState<Tab>('과제')
  const [tasks, setTasks] = useState<TrackTask[]>([])
  const [notices, setNotices] = useState<TrackNotice[]>([])
  const [loading, setLoading] = useState(true)

  const classCode = userProfile?.classCode
  const isTeacher = userProfile?.role === 'teacher'

  useEffect(() => {
    if (!classCode) { setLoading(false); return }
    Promise.all([getTrackTasks(classCode), getTrackNotices(classCode)])
      .then(([t, n]) => { setTasks(t); setNotices(n) })
      .finally(() => setLoading(false))
  }, [classCode])

  const visibleTasks = isTeacher ? tasks : tasks.filter(t => t.status === 'published')

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 md:py-8 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/8 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-sky-500/6 rounded-full blur-[130px]" />
        </div>

        <div className="max-w-4xl mx-auto relative z-10">
          {/* 헤더 */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                <Link href="/" className="hover:text-white transition-colors">도구함</Link>
                <span>/</span>
                <span className="text-blue-400 font-bold">TRACK</span>
              </div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">📋 과제 관리</h1>
              <p className="text-sm text-[var(--text-muted)] mt-1">과제 배포 · 제출 현황 · 피드백</p>
            </div>
            {isTeacher && (
              <div className="flex gap-2">
                <Link href="/track/notice/create" className="px-3 py-2 text-xs border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white rounded-xl transition-colors">
                  + 공지
                </Link>
                <Link href="/track/create" className="px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-blue-500/20">
                  + 과제
                </Link>
              </div>
            )}
          </div>

          {/* 클래스 없음 */}
          {!classCode && !loading && (
            <div className="text-center py-20 text-[var(--text-muted)] text-sm">
              <div className="text-4xl mb-3">🏫</div>클래스에 참여하면 과제를 볼 수 있습니다
            </div>
          )}

          {classCode && (
            <>
              {/* 탭 */}
              <div className="flex gap-1 bg-[var(--bg-elevated)] rounded-xl p-1 mb-6 w-fit">
                {TABS.map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${tab === t ? 'bg-blue-500 text-white' : 'text-[var(--text-muted)] hover:text-white'}`}>
                    {t === '과제' ? `📋 ${t}` : `📢 ${t}`}
                    {t === '과제' && visibleTasks.length > 0 && <span className="ml-1.5 text-[10px]">({visibleTasks.length})</span>}
                  </button>
                ))}
              </div>

              {loading && (
                <div className="flex flex-col gap-3">
                  {[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />)}
                </div>
              )}

              {/* 과제 탭 */}
              {!loading && tab === '과제' && (
                <>
                  {visibleTasks.length === 0 ? (
                    <div className="text-center py-20">
                      <div className="text-5xl mb-4">📋</div>
                      <div className="text-[var(--text-muted)] text-sm mb-6">{isTeacher ? '아직 과제가 없습니다' : '등록된 과제가 없습니다'}</div>
                      {isTeacher && <Link href="/track/create" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-2xl text-sm transition-colors">첫 번째 과제 만들기</Link>}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {visibleTasks.map(task => {
                        const overdue = task.status !== 'closed' && isOverdue(task.dueDate)
                        return (
                          <Link key={task.id} href={`/track/${task.id}`}
                            className="group flex items-start gap-4 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-blue-500/40 transition-all">
                            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center text-lg shrink-0">📋</div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-black text-[var(--text-primary)] group-hover:text-blue-300 transition-colors truncate">{task.title}</div>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${STATUS_CLS[task.status]}`}>{STATUS_LABEL[task.status]}</span>
                              </div>
                              {task.description && <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">{task.description}</div>}
                              <div className="flex items-center gap-3 mt-1.5 text-xs">
                                {task.dueDate && (
                                  <span className={overdue ? 'text-red-400 font-bold' : 'text-[var(--text-muted)]'}>
                                    {overdue ? '⚠️ 마감 지남' : '📅'} {formatDate(task.dueDate)}
                                  </span>
                                )}
                                {task.points && <span className="text-[var(--text-muted)]">{task.points}점</span>}
                              </div>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </>
              )}

              {/* 공지 탭 */}
              {!loading && tab === '공지' && (
                <>
                  {notices.length === 0 ? (
                    <div className="text-center py-20">
                      <div className="text-5xl mb-4">📢</div>
                      <div className="text-[var(--text-muted)] text-sm mb-6">{isTeacher ? '아직 공지가 없습니다' : '공지사항이 없습니다'}</div>
                      {isTeacher && <Link href="/track/notice/create" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-2xl text-sm transition-colors">첫 번째 공지 작성</Link>}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {notices.map(notice => (
                        <Link key={notice.id} href={`/track/notice/${notice.id}`}
                          className="group flex items-start gap-4 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-blue-500/40 transition-all">
                          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center text-lg shrink-0">
                            {notice.isPinned ? '📌' : '📢'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              {notice.isPinned && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">고정</span>}
                              <div className="font-black text-[var(--text-primary)] group-hover:text-blue-300 transition-colors truncate">{notice.title}</div>
                            </div>
                            <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">{notice.content}</div>
                            <div className="text-xs text-[var(--text-muted)] mt-1">{formatDate(notice.createdAt)}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
