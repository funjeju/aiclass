import {
  collection, addDoc, getDocs, query, where, orderBy,
  doc, updateDoc, deleteDoc, arrayUnion, arrayRemove,
  onSnapshot, serverTimestamp, getDoc,
} from 'firebase/firestore'
import { db } from './firebase'
import type { BoardPost, BoardSettings, PostStatus } from '@/types/board'

const POSTS = 'board_posts'
const SETTINGS = 'board_settings'

// ── 설정 ──────────────────────────────────────────────────────────────────────

export async function getBoardSettings(classCode: string): Promise<BoardSettings | null> {
  const snap = await getDoc(doc(db, SETTINGS, classCode))
  return snap.exists() ? (snap.data() as BoardSettings) : null
}

export async function upsertBoardSettings(classCode: string, data: Partial<BoardSettings>): Promise<void> {
  await updateDoc(doc(db, SETTINGS, classCode), data).catch(async () => {
    const { setDoc } = await import('firebase/firestore')
    await setDoc(doc(db, SETTINGS, classCode), { classCode, layout: 'wall', requireApproval: true, ...data })
  })
}

// ── 게시물 ────────────────────────────────────────────────────────────────────

export async function getBoardPosts(classCode: string): Promise<BoardPost[]> {
  const q = query(collection(db, POSTS), where('classCode', '==', classCode), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as BoardPost))
}

export function subscribeBoardPosts(
  classCode: string,
  callback: (posts: BoardPost[]) => void,
) {
  const q = query(collection(db, POSTS), where('classCode', '==', classCode), orderBy('createdAt', 'desc'))
  return onSnapshot(q, snap => {
    const posts = snap.docs.map(d => ({ id: d.id, ...d.data() } as BoardPost))
    // 고정 먼저, 그 다음 최신순
    posts.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1
      if (!a.isPinned && b.isPinned) return 1
      return 0
    })
    callback(posts)
  })
}

export async function createBoardPost(
  classCode: string,
  authorId: string,
  authorName: string,
  content: string,
  color: string,
  emoji?: string,
  requireApproval = true,
): Promise<string> {
  const ref = await addDoc(collection(db, POSTS), {
    classCode,
    authorId,
    authorName,
    content,
    color,
    emoji: emoji ?? null,
    status: requireApproval ? 'pending' : 'approved',
    isPinned: false,
    reactions: {},
    createdAt: serverTimestamp(),
    approvedAt: requireApproval ? null : serverTimestamp(),
  })
  return ref.id
}

export async function updatePostStatus(postId: string, status: PostStatus): Promise<void> {
  await updateDoc(doc(db, POSTS, postId), {
    status,
    ...(status === 'approved' ? { approvedAt: serverTimestamp() } : {}),
  })
}

export async function pinPost(postId: string, isPinned: boolean): Promise<void> {
  await updateDoc(doc(db, POSTS, postId), { isPinned })
}

export async function deleteBoardPost(postId: string): Promise<void> {
  await deleteDoc(doc(db, POSTS, postId))
}

export async function reactToPost(postId: string, emoji: string, userId: string, hasReacted: boolean): Promise<void> {
  const field = `reactions.${emoji}`
  await updateDoc(doc(db, POSTS, postId), {
    [field]: hasReacted ? arrayRemove(userId) : arrayUnion(userId),
  })
}
