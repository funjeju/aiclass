'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'

export default function NoticeCreatePage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isPinned, setIsPinned] = useState(false)
  const [saving, setSaving] = useState(false)

  const classCode = userProfile?.classCode

  const save = async () => {
    if (!title.trim() || !user || !classCode) return
    setSaving(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/track/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classCode, title, content, isPinned }),
      })
      const data = await res.json()
      router.push(`/track/notice/${data.noticeId}`)
    } finally { setSaving(false) }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/track" className="hover:text-white transition-colors">TRACK</Link>
          <span>/</span>
          <span className="text-blue-400 font-bold">공지 작성</span>
        </div>

        <div className="flex flex-col gap-4">
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="공지 제목"
              className="w-full text-lg font-black bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none mb-4"
            />
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="공지 내용"
              rows={8}
              className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-4 py-3 outline-none border border-[var(--border-subtle)] focus:border-blue-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)]">상단 고정</div>
              <div className="text-xs text-[var(--text-muted)]">중요 공지를 목록 최상단에 고정</div>
            </div>
            <button
              onClick={() => setIsPinned(p => !p)}
              className={`relative w-10 h-6 rounded-full transition-colors ${isPinned ? 'bg-blue-500' : 'bg-[var(--bg-elevated-2)]'}`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${isPinned ? 'left-5' : 'left-1'}`} />
            </button>
          </div>

          <button
            onClick={save}
            disabled={saving || !title.trim()}
            className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50"
          >
            {saving ? '게시 중...' : '📢 공지 게시'}
          </button>
        </div>
      </main>
    </div>
  )
}
