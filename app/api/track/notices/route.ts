import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest) {
  const classCode = req.nextUrl.searchParams.get('classCode')
  if (!classCode) return NextResponse.json({ error: 'classCode required' }, { status: 400 })

  const snap = await adminDb
    .collection('track_notices')
    .where('classCode', '==', classCode)
    .orderBy('isPinned', 'desc')
    .orderBy('createdAt', 'desc')
    .get()

  return NextResponse.json({ notices: snap.docs.map(d => ({ id: d.id, ...d.data() })) })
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

  const { classCode, title, content, isPinned = false, attachments = [] } = await req.json()
  if (!classCode || !title) return NextResponse.json({ error: 'classCode, title required' }, { status: 400 })

  const ref = await adminDb.collection('track_notices').add({
    classCode, teacherId: uid, title, content, isPinned, attachments,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return NextResponse.json({ noticeId: ref.id })
}

export async function PATCH(req: NextRequest) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { noticeId, ...data } = await req.json()
  if (!noticeId) return NextResponse.json({ error: 'noticeId required' }, { status: 400 })
  await adminDb.collection('track_notices').doc(noticeId).update({ ...data, updatedAt: FieldValue.serverTimestamp() })
  return NextResponse.json({ ok: true })
}
