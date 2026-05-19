import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

// GET: 세트의 학급 전체 진도 (교사용) or 내 진도 (학생용)
export async function GET(req: NextRequest) {
  const setId = req.nextUrl.searchParams.get('setId')
  const classCode = req.nextUrl.searchParams.get('classCode')
  const studentId = req.nextUrl.searchParams.get('studentId')

  if (!setId) return NextResponse.json({ error: 'setId required' }, { status: 400 })

  if (studentId) {
    const snap = await adminDb.collection('learn_progress').doc(`${setId}_${studentId}`).get()
    return NextResponse.json({ progress: snap.exists ? { id: snap.id, ...snap.data() } : null })
  }

  if (classCode) {
    const snap = await adminDb
      .collection('learn_progress')
      .where('setId', '==', setId)
      .where('classCode', '==', classCode)
      .get()
    return NextResponse.json({ progress: snap.docs.map(d => ({ id: d.id, ...d.data() })) })
  }

  return NextResponse.json({ error: 'studentId or classCode required' }, { status: 400 })
}

// POST: 카드 학습 결과 기록
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { setId, studentId, studentName, classCode, cardId, isCorrect, totalCards } = body

  if (!setId || !studentId || !cardId) {
    return NextResponse.json({ error: 'setId, studentId, cardId required' }, { status: 400 })
  }

  const id = `${setId}_${studentId}`
  const ref = adminDb.collection('learn_progress').doc(id)
  const snap = await ref.get()

  const now = FieldValue.serverTimestamp()
  const existing = snap.exists ? snap.data()! : null
  const prevCard = existing?.cards?.[cardId] || { cardId, status: 'unseen', correctCount: 0, incorrectCount: 0 }

  let newCorrect = (prevCard.correctCount || 0)
  let newIncorrect = (prevCard.incorrectCount || 0)
  let newStatus = prevCard.status

  if (isCorrect) {
    newCorrect += 1
    newStatus = newCorrect >= 2 ? 'mastered' : 'learning'
  } else {
    newIncorrect += 1
    newStatus = 'learning'
  }

  const updatedCard = { cardId, status: newStatus, correctCount: newCorrect, incorrectCount: newIncorrect, lastStudiedAt: now }

  if (!existing) {
    await ref.set({
      setId, studentId, studentName, classCode,
      cards: { [cardId]: updatedCard },
      masteredCount: newStatus === 'mastered' ? 1 : 0,
      totalCards: totalCards || 0,
      lastStudiedAt: now,
      startedAt: now,
    })
  } else {
    const allCards = { ...existing.cards, [cardId]: updatedCard }
    const masteredCount = Object.values(allCards).filter((c: any) => c.status === 'mastered').length
    await ref.update({
      [`cards.${cardId}`]: updatedCard,
      masteredCount,
      totalCards: totalCards || existing.totalCards || 0,
      lastStudiedAt: now,
    })
  }

  return NextResponse.json({ ok: true, status: newStatus })
}
