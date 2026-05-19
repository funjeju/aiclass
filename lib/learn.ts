import { db } from './firebase'
import {
  collection, doc, addDoc, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, writeBatch,
} from 'firebase/firestore'
import type { LearnSet, LearnCard, LearnProgress, LearnAssignment, CardProgress } from '@/types/learn'

// ─── 세트 ────────────────────────────────────────────────────────────────────

export async function createLearnSet(data: Omit<LearnSet, 'id' | 'createdAt' | 'updatedAt' | 'cardCount'>): Promise<string> {
  const ref = await addDoc(collection(db, 'learn_sets'), {
    ...data,
    cardCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getLearnSets(classCode: string): Promise<LearnSet[]> {
  const q = query(
    collection(db, 'learn_sets'),
    where('classCode', '==', classCode),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as LearnSet)
}

export async function getLearnSet(setId: string): Promise<LearnSet | null> {
  const snap = await getDoc(doc(db, 'learn_sets', setId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() } as LearnSet
}

export async function updateLearnSet(setId: string, data: Partial<LearnSet>): Promise<void> {
  await updateDoc(doc(db, 'learn_sets', setId), { ...data, updatedAt: serverTimestamp() })
}

export async function deleteLearnSet(setId: string): Promise<void> {
  // 카드도 함께 삭제
  const cardsSnap = await getDocs(query(collection(db, 'learn_cards'), where('setId', '==', setId)))
  const batch = writeBatch(db)
  cardsSnap.docs.forEach(d => batch.delete(d.ref))
  batch.delete(doc(db, 'learn_sets', setId))
  await batch.commit()
}

// ─── 카드 ────────────────────────────────────────────────────────────────────

export async function getLearnCards(setId: string): Promise<LearnCard[]> {
  const q = query(
    collection(db, 'learn_cards'),
    where('setId', '==', setId),
    orderBy('order', 'asc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as LearnCard)
}

export async function saveLearnCards(setId: string, cards: Omit<LearnCard, 'id'>[]): Promise<void> {
  // 기존 카드 삭제 후 재저장 (bulk 방식)
  const existing = await getDocs(query(collection(db, 'learn_cards'), where('setId', '==', setId)))
  const batch = writeBatch(db)
  existing.docs.forEach(d => batch.delete(d.ref))
  cards.forEach((card, i) => {
    const ref = doc(collection(db, 'learn_cards'))
    batch.set(ref, { ...card, setId, order: i })
  })
  await batch.commit()
  await updateDoc(doc(db, 'learn_sets', setId), {
    cardCount: cards.length,
    updatedAt: serverTimestamp(),
  })
}

// ─── 진도 ────────────────────────────────────────────────────────────────────

export async function getLearnProgress(setId: string, studentId: string): Promise<LearnProgress | null> {
  const id = `${setId}_${studentId}`
  const snap = await getDoc(doc(db, 'learn_progress', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() } as LearnProgress
}

export async function updateCardProgress(
  setId: string,
  studentId: string,
  studentName: string,
  classCode: string,
  cardId: string,
  isCorrect: boolean,
  totalCards: number,
): Promise<void> {
  const id = `${setId}_${studentId}`
  const ref = doc(db, 'learn_progress', id)
  const snap = await getDoc(ref)

  const now = serverTimestamp()
  const cardUpdate: CardProgress = snap.exists()
    ? { ...(snap.data().cards?.[cardId] || { cardId, status: 'unseen', correctCount: 0, incorrectCount: 0, lastStudiedAt: null }) }
    : { cardId, status: 'unseen', correctCount: 0, incorrectCount: 0, lastStudiedAt: null }

  if (isCorrect) {
    cardUpdate.correctCount = (cardUpdate.correctCount || 0) + 1
    cardUpdate.status = cardUpdate.correctCount >= 2 ? 'mastered' : 'learning'
  } else {
    cardUpdate.incorrectCount = (cardUpdate.incorrectCount || 0) + 1
    cardUpdate.status = 'learning'
  }
  cardUpdate.lastStudiedAt = now

  if (!snap.exists()) {
    await setDoc(ref, {
      setId, studentId, studentName, classCode,
      cards: { [cardId]: cardUpdate },
      masteredCount: cardUpdate.status === 'mastered' ? 1 : 0,
      totalCards,
      lastStudiedAt: now,
      startedAt: now,
    })
  } else {
    const existing = snap.data()
    const allCards = { ...existing.cards, [cardId]: cardUpdate }
    const masteredCount = Object.values(allCards).filter((c: any) => c.status === 'mastered').length
    await updateDoc(ref, {
      [`cards.${cardId}`]: cardUpdate,
      masteredCount,
      lastStudiedAt: now,
    })
  }
}

export async function getClassProgress(setId: string, classCode: string): Promise<LearnProgress[]> {
  const q = query(
    collection(db, 'learn_progress'),
    where('setId', '==', setId),
    where('classCode', '==', classCode),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as LearnProgress)
}

// ─── 과제 ────────────────────────────────────────────────────────────────────

export async function createLearnAssignment(data: Omit<LearnAssignment, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'learn_assignments'), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getLearnAssignments(classCode: string): Promise<LearnAssignment[]> {
  const q = query(
    collection(db, 'learn_assignments'),
    where('classCode', '==', classCode),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as LearnAssignment)
}
