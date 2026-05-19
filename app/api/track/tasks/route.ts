import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest) {
  const classCode = req.nextUrl.searchParams.get('classCode')
  if (!classCode) return NextResponse.json({ error: 'classCode required' }, { status: 400 })

  const snap = await adminDb
    .collection('track_tasks')
    .where('classCode', '==', classCode)
    .orderBy('createdAt', 'desc')
    .get()

  return NextResponse.json({ tasks: snap.docs.map(d => ({ id: d.id, ...d.data() })) })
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
  const { classCode, title, description = '', dueDate, points, allowLate = false, attachments = [], status = 'draft' } = body

  if (!classCode || !title) return NextResponse.json({ error: 'classCode, title required' }, { status: 400 })

  const ref = await adminDb.collection('track_tasks').add({
    classCode, teacherId: uid, title, description,
    dueDate: dueDate ? new Date(dueDate) : null,
    points: points || null,
    allowLate, attachments, status,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })

  return NextResponse.json({ taskId: ref.id })
}
