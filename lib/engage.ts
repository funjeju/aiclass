import { db } from './firebase'
import {
  collection, doc, addDoc, setDoc, getDoc, getDocs, updateDoc,
  query, where, onSnapshot, serverTimestamp, orderBy, limit, deleteDoc,
} from 'firebase/firestore'
import type {
  EngageQuiz, EngageSession, EngageResponse,
  DiscussionSession, DiscussionResponse,
} from '@/types/engage'

// ─── 퀴즈 ────────────────────────────────────────────────────────────────────

export async function createEngageQuiz(data: Omit<EngageQuiz, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'engage_quizzes'), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getEngageQuizzes(classCode: string): Promise<EngageQuiz[]> {
  const q = query(
    collection(db, 'engage_quizzes'),
    where('classCode', '==', classCode),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as EngageQuiz)
}

export async function getEngageQuiz(quizId: string): Promise<EngageQuiz | null> {
  const snap = await getDoc(doc(db, 'engage_quizzes', quizId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() } as EngageQuiz
}

export async function updateEngageQuiz(quizId: string, data: Partial<EngageQuiz>): Promise<void> {
  await updateDoc(doc(db, 'engage_quizzes', quizId), data)
}

export async function deleteEngageQuiz(quizId: string): Promise<void> {
  await deleteDoc(doc(db, 'engage_quizzes', quizId))
}

// ─── 세션 ────────────────────────────────────────────────────────────────────

export async function getSessionByPin(pin: string): Promise<EngageSession | null> {
  const q = query(
    collection(db, 'engage_sessions'),
    where('pin', '==', pin),
    where('status', 'in', ['waiting', 'in_progress', 'paused']),
    limit(1),
  )
  const snap = await getDocs(q)
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as EngageSession
}

export async function updateSession(sessionId: string, data: Partial<EngageSession>): Promise<void> {
  await updateDoc(doc(db, 'engage_sessions', sessionId), data)
}

export function onSessionChange(
  sessionId: string,
  callback: (session: EngageSession | null) => void,
): () => void {
  return onSnapshot(doc(db, 'engage_sessions', sessionId), snap => {
    if (!snap.exists()) { callback(null); return }
    callback({ id: snap.id, ...snap.data() } as EngageSession)
  })
}

// ─── 응답 ────────────────────────────────────────────────────────────────────

export async function submitResponse(data: Omit<EngageResponse, 'id' | 'answeredAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'engage_responses'), {
    ...data,
    answeredAt: serverTimestamp(),
  })
  return ref.id
}

export function onResponsesChange(
  sessionId: string,
  questionId: string,
  callback: (responses: EngageResponse[]) => void,
): () => void {
  const q = query(
    collection(db, 'engage_responses'),
    where('sessionId', '==', sessionId),
    where('questionId', '==', questionId),
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() }) as EngageResponse))
  })
}

export async function getSessionResponses(sessionId: string): Promise<EngageResponse[]> {
  const q = query(
    collection(db, 'engage_responses'),
    where('sessionId', '==', sessionId),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as EngageResponse)
}

// ─── 토론 세션 ───────────────────────────────────────────────────────────────

export async function createDiscussion(data: Omit<DiscussionSession, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'engage_discussions'), {
    ...data,
    responses: {},
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getActiveDiscussion(classCode: string): Promise<DiscussionSession | null> {
  const q = query(
    collection(db, 'engage_discussions'),
    where('classCode', '==', classCode),
    where('status', '==', 'active'),
    orderBy('createdAt', 'desc'),
    limit(1),
  )
  const snap = await getDocs(q)
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as DiscussionSession
}

export async function submitDiscussionResponse(
  discussionId: string,
  studentId: string,
  response: DiscussionResponse,
): Promise<void> {
  await updateDoc(doc(db, 'engage_discussions', discussionId), {
    [`responses.${studentId}`]: response,
  })
}

export async function closeDiscussion(discussionId: string): Promise<void> {
  await updateDoc(doc(db, 'engage_discussions', discussionId), { status: 'closed' })
}

export function onDiscussionChange(
  discussionId: string,
  callback: (session: DiscussionSession | null) => void,
): () => void {
  return onSnapshot(doc(db, 'engage_discussions', discussionId), snap => {
    if (!snap.exists()) { callback(null); return }
    callback({ id: snap.id, ...snap.data() } as DiscussionSession)
  })
}

export async function getDiscussions(classCode: string): Promise<DiscussionSession[]> {
  const q = query(
    collection(db, 'engage_discussions'),
    where('classCode', '==', classCode),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as DiscussionSession)
}
