'use client'

import { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getLocalUserId } from '@/lib/user'
import { getUserFolders, createFolder, saveSummary, upsertUserProfile, getSavedFolderIdsByVideoId, Folder } from '@/lib/db'
import { useAuth } from '@/providers/AuthProvider'

function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('시간 초과: DB 연결에 실패했습니다.')), ms)
    )
  ])
}

export interface SavedResult {
  id: string
  folderId: string
  isPublic: boolean
}

type SortKey = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc'

function sortFolders(folders: Folder[], sort: SortKey): Folder[] {
  return [...folders].sort((a, b) => {
    if (sort === 'date_desc' || sort === 'date_asc') {
      const aTime = a.createdAt?.toMillis?.() ?? a.createdAt?.getTime?.() ?? 0
      const bTime = b.createdAt?.toMillis?.() ?? b.createdAt?.getTime?.() ?? 0
      return sort === 'date_desc' ? bTime - aTime : aTime - bTime
    }
    const cmp = a.name.localeCompare(b.name, 'ko', { numeric: true, sensitivity: 'base' })
    return sort === 'name_asc' ? cmp : -cmp
  })
}

export default function SaveModal({ data, onClose }: { data: any, onClose: (saved?: SavedResult) => void }) {
  const { user, openAuthModal } = useAuth()
  const [folders, setFolders] = useState<Folder[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null) // 저장 중인 folderId
  const [newFolderName, setNewFolderName] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [savedFolderIds, setSavedFolderIds] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('date_desc')

  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const uid = getLocalUserId()
        const [list, savedIds] = await Promise.all([
          withTimeout(getUserFolders(uid), 6000),
          user && data.videoId
            ? getSavedFolderIdsByVideoId(uid, data.videoId).catch(() => new Set<string>())
            : Promise.resolve(new Set<string>()),
        ])
        setFolders(list)
        setSavedFolderIds(savedIds)
      } catch (e) {
        console.error('Failed to load folders:', e)
      } finally {
        setLoading(false)
      }
    }
    fetchFolders()
  }, [])

  const filteredFolders = useMemo(() => {
    const sorted = sortFolders(folders, sort)
    if (!search.trim()) return sorted
    const q = search.trim().toLowerCase()
    return sorted.filter(f => f.name.toLowerCase().includes(q))
  }, [folders, sort, search])

  const doEmbed = (docId: string) => {
    fetch('/api/embed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docId, title: data.title, category: data.category, summary: data.summary, contextSummary: data.contextSummary }),
    }).catch(() => {})
  }

  const handleSaveToFolder = async (folderId: string) => {
    if (savedFolderIds.has(folderId)) return // 이미 저장된 폴더는 무시
    setSaving(folderId)
    try {
      const uid = getLocalUserId()
      if (user) await upsertUserProfile({ uid: user.uid, displayName: user.displayName || '', photoURL: user.photoURL || '' })

      const docId = await withTimeout(saveSummary({
        userId: uid,
        userDisplayName: user?.displayName || '',
        userPhotoURL: user?.photoURL || '',
        folderId,
        sessionId: data.sessionId,
        videoId: data.videoId,
        title: data.title,
        channel: data.channel,
        thumbnail: data.thumbnail,
        category: data.category,
        summary: data.summary ?? null,
        square_meta: data.summary?.square_meta,
        transcript: data.transcript,
        transcriptSource: data.transcriptSource,
        isPublic,
      }))
      doEmbed(docId)
      setSavedFolderIds(prev => new Set([...prev, folderId]))
      setTimeout(() => onClose({ id: docId, folderId, isPublic }), 700)
    } catch (e) {
      console.error('Save error:', e)
      alert((e as Error).message || '저장에 실패했습니다.')
    } finally {
      setSaving(null)
    }
  }

  const handleCreateAndSave = async () => {
    if (!newFolderName.trim()) return
    setSaving('new')
    try {
      const uid = getLocalUserId()
      const newFolder = await withTimeout(createFolder(uid, newFolderName.trim()))
      if (user) await upsertUserProfile({ uid: user.uid, displayName: user.displayName || '', photoURL: user.photoURL || '' })

      const docId = await withTimeout(saveSummary({
        userId: uid,
        userDisplayName: user?.displayName || '',
        userPhotoURL: user?.photoURL || '',
        folderId: newFolder.id,
        sessionId: data.sessionId,
        videoId: data.videoId,
        title: data.title,
        channel: data.channel,
        thumbnail: data.thumbnail,
        category: data.category,
        summary: data.summary ?? null,
        square_meta: data.summary?.square_meta,
        transcript: data.transcript,
        transcriptSource: data.transcriptSource,
        isPublic,
      }))
      doEmbed(docId)
      setFolders(prev => [newFolder, ...prev])
      setSavedFolderIds(prev => new Set([...prev, newFolder.id]))
      setNewFolderName('')
      setTimeout(() => onClose({ id: docId, folderId: newFolder.id, isPublic }), 700)
    } catch (e) {
      console.error('Create and save error:', e)
      alert((e as Error).message || '저장에 실패했습니다.')
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-3xl w-full max-w-md p-6 flex flex-col gap-5 shadow-2xl">
        <h2 className="text-xl font-bold text-white text-center">라이브러리에 저장</h2>

        {/* 비회원: 로그인 유도 */}
        {!user && (
          <div className="flex flex-col items-center gap-5 py-4">
            <div className="text-5xl">📚</div>
            <div className="text-center space-y-1.5">
              <p className="text-white font-semibold">로그인 후 저장할 수 있어요</p>
              <p className="text-[var(--text-muted)] text-sm leading-relaxed">라이브러리에 저장하면 언제든지<br />다시 꺼내볼 수 있습니다.</p>
            </div>
            <button
              onClick={() => { onClose(); openAuthModal('login') }}
              className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl transition-colors"
            >
              로그인 / 회원가입
            </button>
            <Button variant="ghost" className="w-full text-zinc-500 hover:text-zinc-300 text-sm" onClick={() => onClose()}>
              취소
            </Button>
          </div>
        )}

        {user && (<>

          {/* 공개 여부 */}
          <div className="flex bg-[var(--bg-elevated)] rounded-xl p-1 border border-[var(--border-subtle)]">
            <button
              onClick={() => setIsPublic(false)}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${!isPublic ? 'bg-[var(--bg-surface)] text-white shadow' : 'text-[var(--text-subtle)] hover:text-white'}`}
            >
              🔒 비공개
            </button>
            <button
              onClick={() => setIsPublic(true)}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${isPublic ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow' : 'text-[var(--text-subtle)] hover:text-white'}`}
            >
              🌍 광장에 공유
            </button>
          </div>

          {/* 이미 저장된 폴더 수 안내 */}
          {savedFolderIds.size > 0 && (
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
              <span className="text-emerald-400 text-sm">✓</span>
              <p className="text-emerald-300 text-xs">
                {savedFolderIds.size}개 폴더에 저장됨 — 다른 폴더에 추가할 수 있어요
              </p>
            </div>
          )}

          {/* 검색 + 정렬 */}
          <div className="flex gap-2">
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="🔍 폴더 검색"
              className="bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-white h-10 text-sm"
            />
            <select
              value={sort}
              onChange={e => setSort(e.target.value as SortKey)}
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] text-xs rounded-lg px-2 h-10 shrink-0 focus:outline-none"
            >
              <option value="date_desc">최신순</option>
              <option value="date_asc">오래된순</option>
              <option value="name_asc">가나다 ↑</option>
              <option value="name_desc">가나다 ↓</option>
            </select>
          </div>

          {/* 폴더 목록 */}
          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
            {loading ? (
              <p className="text-center text-sm text-[var(--text-subtle)] py-4">폴더 불러오는 중...</p>
            ) : filteredFolders.length > 0 ? (
              filteredFolders.map(f => {
                const already = savedFolderIds.has(f.id)
                const isSaving = saving === f.id
                return (
                  <button
                    key={f.id}
                    onClick={() => handleSaveToFolder(f.id)}
                    disabled={already || !!saving}
                    className={`w-full h-11 flex items-center justify-between px-4 rounded-xl border text-sm font-medium transition-all ${
                      already
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 cursor-default'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated-2)] hover:text-white'
                    }`}
                  >
                    <span>{already ? '✓' : '📁'} {f.name}</span>
                    {isSaving && <span className="text-xs text-orange-400 animate-pulse">저장 중...</span>}
                    {already && <span className="text-xs text-emerald-500/60">저장됨</span>}
                  </button>
                )
              })
            ) : search.trim() ? (
              <p className="text-center text-sm text-[var(--text-subtle)] py-4">"{search}"에 해당하는 폴더가 없습니다.</p>
            ) : (
              <p className="text-center text-sm text-[var(--text-subtle)] py-4">생성된 폴더가 없습니다.</p>
            )}
          </div>

          {/* 새 폴더 생성 + 저장 */}
          <div className="flex gap-2 pt-1 border-t border-[var(--border-subtle)]">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && newFolderName.trim()) handleCreateAndSave() }}
              placeholder="새 폴더 이름 입력"
              className="bg-[var(--bg-elevated)] border-none text-white h-11"
            />
            <Button
              className="h-11 bg-zinc-700 text-white hover:bg-zinc-600 shrink-0"
              onClick={handleCreateAndSave}
              disabled={!!saving || !newFolderName.trim()}
            >
              {saving === 'new' ? '저장 중...' : '만들고 저장'}
            </Button>
          </div>

          <Button variant="ghost" className="w-full text-zinc-500 hover:text-zinc-300" onClick={() => onClose()} disabled={!!saving}>
            취소
          </Button>
        </>)}
      </div>
    </div>
  )
}
