'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { updateTrackNotice, deleteTrackNotice } from '@/lib/track'
import type { TrackNotice } from '@/types/track'

function formatDate(ts: any): string {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : (ts._seconds ? new Date(ts._seconds * 1000) : new Date(ts))
  return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function NoticeDetailPage() {
  const { noticeId } = useParams<{ noticeId: string }>()
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [notice, setNotice] = useState<TrackNotice | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  const isTeacher = userProfile?.role === 'teacher'

  useEffect(() => {
    import('@/lib/firebase').then(({ db }) => {
      import('firebase/firestore').then(({ doc, getDoc }) => {
        getDoc(doc(db, 'track_notices', noticeId)).then(snap => {
          if (snap.exists()) setNotice({ id: snap.id, ...snap.data() } as TrackNotice)
          setLoading(false)
        })
      })
    })
  }, [noticeId])

  const handleDelete = async () => {
    if (!confirm('공지를 삭제하시겠습니까?')) return
    setDeleting(true)
    await deleteTrackNotice(noticeId)
    router.push('/track')
  }

  const handleTogglePin = async () => {
    if (!notice) return
    const updated = !notice.isPinned
    await updateTrackNotice(noticeId, { isPinned: updated })
    setNotice(n => n ? { ...n, isPinned: updated } : n)
  }

  if (loading) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)] animate-pulse">로딩 중...</div></div>
  if (!notice) return <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center"><div className="text-[var(--text-muted)]">공지를 찾을 수 없습니다</div></div>

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/track" className="hover:text-white transition-colors">TRACK</Link>
          <span>/</span>
          <span className="text-blue-400 font-bold truncate">{notice.title}</span>
        </div>

        <div className="p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {notice.isPinned && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">📌 고정</span>}
              </div>
              <h1 className="text-xl font-black text-[var(--text-primary)]">{notice.title}</h1>
              <div className="text-xs text-[var(--text-muted)] mt-1">{formatDate(notice.createdAt)}</div>
            </div>
            {isTeacher && (
              <div className="flex gap-2 shrink-0">
                <button onClick={handleTogglePin} className="px-3 py-1.5 text-xs border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white rounded-lg transition-colors">
                  {notice.isPinned ? '고정 해제' : '📌 고정'}
                </button>
                <button onClick={handleDelete} disabled={deleting} className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                  삭제
                </button>
              </div>
            )}
          </div>
          <div className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{notice.content}</div>
        </div>
      </main>
    </div>
  )
}
