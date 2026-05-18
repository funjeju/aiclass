'use client'

import { useState } from 'react'
import { db } from '@/lib/firebase'
import { doc, updateDoc } from 'firebase/firestore'
import type { Comment } from '@/lib/comments'

const CARD_COLORS: { id: string; bg: string; border: string; dot: string }[] = [
  { id: 'orange', bg: 'bg-orange-500/20', border: 'border-orange-500/40', dot: 'bg-orange-400' },
  { id: 'yellow', bg: 'bg-yellow-500/20', border: 'border-yellow-500/40', dot: 'bg-yellow-400' },
  { id: 'green',  bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', dot: 'bg-emerald-400' },
  { id: 'blue',   bg: 'bg-blue-500/20', border: 'border-blue-500/40', dot: 'bg-blue-400' },
  { id: 'purple', bg: 'bg-purple-500/20', border: 'border-purple-500/40', dot: 'bg-purple-400' },
  { id: 'pink',   bg: 'bg-pink-500/20', border: 'border-pink-500/40', dot: 'bg-pink-400' },
]

const CARD_ICONS = ['✨', '🎯', '💡', '🔥', '💬', '🌟', '👍', '📌']

function getColorConfig(id?: string) {
  return CARD_COLORS.find(c => c.id === id) ?? CARD_COLORS[0]
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

interface Props {
  comment: Comment
  isOwn: boolean
  onSeekTo?: (sec: number) => void
}

export default function ClassWallCard({ comment, isOwn, onSeekTo }: Props) {
  const colorId  = comment.paddletColor ?? 'orange'
  const icon     = comment.paddletIcon ?? '✨'
  const color    = getColorConfig(colorId)

  const [editing,     setEditing]     = useState(false)
  const [editText,    setEditText]    = useState(comment.text)
  const [editColorId, setEditColorId] = useState(colorId)
  const [editIcon,    setEditIcon]    = useState(icon)
  const [saving,      setSaving]      = useState(false)

  const handleSave = async () => {
    if (!editText.trim()) return
    setSaving(true)
    try {
      await updateDoc(doc(db, 'comments', comment.id), {
        text: editText.trim(),
        paddletColor: editColorId,
        paddletIcon: editIcon,
      })
      setEditing(false)
    } catch {
      alert('수정에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditing(false)
    setEditText(comment.text)
    setEditColorId(colorId)
    setEditIcon(icon)
  }

  const editColor = getColorConfig(editColorId)

  const timeStr = (() => {
    try {
      const d = comment.createdAt?.toDate?.() ?? (comment.createdAt instanceof Date ? comment.createdAt : null)
      return d?.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) ?? ''
    } catch { return '' }
  })()

  return (
    <div className={`rounded-2xl border p-3 flex flex-col gap-2 ${editing ? editColor.bg + ' ' + editColor.border : color.bg + ' ' + color.border}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm leading-none">{editing ? editIcon : icon}</span>
          <span className="text-xs font-semibold text-white/80 truncate">{comment.userDisplayName}</span>
        </div>
        {isOwn && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="shrink-0 text-[10px] text-white/30 hover:text-white/60 transition-colors"
          >
            수정
          </button>
        )}
      </div>

      {/* Content */}
      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            value={editText}
            onChange={e => setEditText(e.target.value)}
            rows={3}
            autoFocus
            className="w-full bg-black/30 rounded-xl border border-white/20 text-white text-xs p-2 resize-none focus:outline-none focus:border-white/40"
          />
          {/* Color picker */}
          <div className="flex gap-1.5 flex-wrap">
            {CARD_COLORS.map(c => (
              <button
                key={c.id}
                onClick={() => setEditColorId(c.id)}
                className={`w-5 h-5 rounded-full border-2 transition-all ${c.dot} ${editColorId === c.id ? 'border-white scale-110' : 'border-transparent opacity-60'}`}
              />
            ))}
          </div>
          {/* Icon picker */}
          <div className="flex gap-1 flex-wrap">
            {CARD_ICONS.map(ic => (
              <button
                key={ic}
                onClick={() => setEditIcon(ic)}
                className={`text-sm px-1 rounded transition-colors ${editIcon === ic ? 'bg-white/20' : 'hover:bg-white/10'}`}
              >
                {ic}
              </button>
            ))}
          </div>
          {/* Actions */}
          <div className="flex gap-1.5">
            <button
              onClick={handleSave}
              disabled={saving || !editText.trim()}
              className="flex-1 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-colors disabled:opacity-40"
            >
              {saving ? '저장 중...' : '저장'}
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 text-white/60 text-xs transition-colors"
            >
              취소
            </button>
          </div>
        </div>
      ) : (
        <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap">{comment.text}</p>
      )}

      {/* Footer */}
      {!editing && (
        <div className="flex items-center justify-between gap-1">
          {comment.timestamp != null ? (
            <button
              onClick={() => onSeekTo?.(comment.timestamp!)}
              className="flex items-center gap-1 text-[10px] font-mono text-orange-400/70 hover:text-orange-400 transition-colors"
              title="클릭하면 해당 시간으로 이동"
            >
              ▶ {fmtSec(comment.timestamp)}
            </button>
          ) : <span />}
          {timeStr && <p className="text-[10px] text-white/25">{timeStr}</p>}
        </div>
      )}
    </div>
  )
}
