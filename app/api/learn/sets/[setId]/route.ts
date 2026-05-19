import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest, { params }: { params: { setId: string } }) {
  const { setId } = params
  const setSnap = await adminDb.collection('learn_sets').doc(setId).get()
  if (!setSnap.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const cardsSnap = await adminDb
    .collection('learn_cards')
    .where('setId', '==', setId)
    .orderBy('order', 'asc')
    .get()

  return NextResponse.json({
    set: { id: setSnap.id, ...setSnap.data() },
    cards: cardsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { setId: string } }) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { setId } = params
  const body = await req.json()
  const { cards, ...setData } = body

  await adminDb.collection('learn_sets').doc(setId).update({
    ...setData,
    updatedAt: FieldValue.serverTimestamp(),
  })

  // 카드 전체 교체
  if (cards) {
    const existing = await adminDb.collection('learn_cards').where('setId', '==', setId).get()
    const batch = adminDb.batch()
    existing.docs.forEach(d => batch.delete(d.ref))
    cards.forEach((card: { front: string; back: string; hint?: string; imageUrl?: string }, i: number) => {
      const ref = adminDb.collection('learn_cards').doc()
      batch.set(ref, { setId, front: card.front, back: card.back, hint: card.hint || '', imageUrl: card.imageUrl || '', order: i })
    })
    batch.update(adminDb.collection('learn_sets').doc(setId), { cardCount: cards.length })
    await batch.commit()
  }

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { setId: string } }) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { setId } = params
  const cardsSnap = await adminDb.collection('learn_cards').where('setId', '==', setId).get()
  const batch = adminDb.batch()
  cardsSnap.docs.forEach(d => batch.delete(d.ref))
  batch.delete(adminDb.collection('learn_sets').doc(setId))
  await batch.commit()

  return NextResponse.json({ ok: true })
}
