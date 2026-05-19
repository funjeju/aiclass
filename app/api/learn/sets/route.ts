import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest) {
  const classCode = req.nextUrl.searchParams.get('classCode')
  if (!classCode) return NextResponse.json({ error: 'classCode required' }, { status: 400 })

  const snap = await adminDb
    .collection('learn_sets')
    .where('classCode', '==', classCode)
    .orderBy('createdAt', 'desc')
    .get()

  const sets = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  return NextResponse.json({ sets })
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let uid: string
  try {
    const decoded = await adminAuth.verifyIdToken(auth)
    uid = decoded.uid
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { classCode, title, description, subject, isPublic = false, cards = [] } = body

  if (!classCode || !title) return NextResponse.json({ error: 'classCode, title required' }, { status: 400 })

  const setRef = await adminDb.collection('learn_sets').add({
    classCode,
    teacherId: uid,
    title,
    description: description || '',
    subject: subject || '',
    cardCount: cards.length,
    isPublic,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })

  // 카드 일괄 저장
  if (cards.length > 0) {
    const batch = adminDb.batch()
    cards.forEach((card: { front: string; back: string; hint?: string; imageUrl?: string }, i: number) => {
      const cardRef = adminDb.collection('learn_cards').doc()
      batch.set(cardRef, {
        setId: setRef.id,
        front: card.front,
        back: card.back,
        hint: card.hint || '',
        imageUrl: card.imageUrl || '',
        order: i,
      })
    })
    await batch.commit()
  }

  return NextResponse.json({ setId: setRef.id })
}
