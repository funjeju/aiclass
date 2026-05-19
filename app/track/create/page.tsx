'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'

export default function TrackCreatePage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [points, setPoints] = useState('')
  const [allowLate, setAllowLate] = useState(false)
  const [status, setStatus] = useState<'draft' | 'published'>('draft')
  const [saving, setSaving] = useState(false)

  const classCode = userProfile?.classCode

  const save = async () => {
    if (!title.trim() || !user || !classCode) return
    setSaving(true)
    try {
      const token = await user.getIdToken()
      const res = await fetch('/api/track/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          classCode, title, description,
          dueDate: dueDate || null,
          points: points ? Number(points) : null,
          allowLate, status,
        }),
      })
      const data = await res.json()
      router.push(`/track/${data.taskId}`)
    } finally { setSaving(false) }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/track" className="hover:text-white transition-colors">TRACK</Link>
          <span>/</span>
          <span className="text-blue-400 font-bold">과제 만들기</span>
        </div>

        <div className="flex flex-col gap-4">
          {/* 제목 */}
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="과제 제목"
              className="w-full text-lg font-black bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none mb-4"
            />
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="과제 설명 · 안내사항 · 유의사항"
              rows={5}
              className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-4 py-3 outline-none border border-[var(--border-subtle)] focus:border-blue-500 resize-none"
            />
          </div>

          {/* 설정 */}
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="text-xs font-bold text-[var(--text-muted)] mb-3">설정</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">마감 일시</label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">배점 (선택)</label>
                <input
                  type="number"
                  value={points}
                  onChange={e => setPoints(e.target.value)}
                  placeholder="100"
                  min="0"
                  className="w-full text-sm bg-[var(--bg-elevated-2)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl px-3 py-2 outline-none border border-[var(--border-subtle)] focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-muted)]">늦은 제출 허용</div>
              <button
                onClick={() => setAllowLate(p => !p)}
                className={`relative w-10 h-6 rounded-full transition-colors ${allowLate ? 'bg-blue-500' : 'bg-[var(--bg-elevated-2)]'}`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${allowLate ? 'left-5' : 'left-1'}`} />
              </button>
            </div>
          </div>

          {/* 게시 상태 선택 */}
          <div className="flex gap-3">
            <button
              onClick={() => setStatus('draft')}
              className={`flex-1 py-3 rounded-2xl border text-sm font-bold transition-colors ${status === 'draft' ? 'border-blue-500/40 bg-blue-500/10 text-blue-300' : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'}`}
            >
              초안 저장
            </button>
            <button
              onClick={() => setStatus('published')}
              className={`flex-1 py-3 rounded-2xl border text-sm font-bold transition-colors ${status === 'published' ? 'border-blue-500/40 bg-blue-500/10 text-blue-300' : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'}`}
            >
              즉시 게시
            </button>
          </div>

          <button
            onClick={save}
            disabled={saving || !title.trim()}
            className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl text-sm transition-colors disabled:opacity-50 shadow-lg shadow-blue-500/20"
          >
            {saving ? '저장 중...' : status === 'published' ? '📢 과제 게시하기' : '💾 초안 저장'}
          </button>
        </div>
      </main>
    </div>
  )
}
