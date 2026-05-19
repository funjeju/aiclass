import { db } from './firebase'
import {
  collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, limit,
} from 'firebase/firestore'
import type { TrackTask, TrackSubmission, TrackNotice } from '@/types/track'

// ─── 과제 ────────────────────────────────────────────────────────────────────

export async function createTrackTask(data: Omit<TrackTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'track_tasks'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getTrackTasks(classCode: string): Promise<TrackTask[]> {
  const q = query(
    collection(db, 'track_tasks'),
    where('classCode', '==', classCode),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as TrackTask)
}

export async function getTrackTask(taskId: string): Promise<TrackTask | null> {
  const snap = await getDoc(doc(db, 'track_tasks', taskId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() } as TrackTask
}

export async function updateTrackTask(taskId: string, data: Partial<TrackTask>): Promise<void> {
  await updateDoc(doc(db, 'track_tasks', taskId), { ...data, updatedAt: serverTimestamp() })
}

export async function deleteTrackTask(taskId: string): Promise<void> {
  await deleteDoc(doc(db, 'track_tasks', taskId))
}

// ─── 제출 ────────────────────────────────────────────────────────────────────

export async function submitTrackTask(data: Omit<TrackSubmission, 'id' | 'submittedAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'track_submissions'), {
    ...data,
    submittedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getTaskSubmissions(taskId: string): Promise<TrackSubmission[]> {
  const q = query(
    collection(db, 'track_submissions'),
    where('taskId', '==', taskId),
    orderBy('submittedAt', 'asc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as TrackSubmission)
}

export async function getMySubmission(taskId: string, studentId: string): Promise<TrackSubmission | null> {
  const q = query(
    collection(db, 'track_submissions'),
    where('taskId', '==', taskId),
    where('studentId', '==', studentId),
    limit(1),
  )
  const snap = await getDocs(q)
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as TrackSubmission
}

export async function updateSubmission(subId: string, data: Partial<TrackSubmission>): Promise<void> {
  await updateDoc(doc(db, 'track_submissions', subId), data)
}

// ─── 공지 ────────────────────────────────────────────────────────────────────

export async function createTrackNotice(data: Omit<TrackNotice, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'track_notices'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getTrackNotices(classCode: string): Promise<TrackNotice[]> {
  const q = query(
    collection(db, 'track_notices'),
    where('classCode', '==', classCode),
    orderBy('isPinned', 'desc'),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as TrackNotice)
}

export async function updateTrackNotice(noticeId: string, data: Partial<TrackNotice>): Promise<void> {
  await updateDoc(doc(db, 'track_notices', noticeId), { ...data, updatedAt: serverTimestamp() })
}

export async function deleteTrackNotice(noticeId: string): Promise<void> {
  await deleteDoc(doc(db, 'track_notices', noticeId))
}
