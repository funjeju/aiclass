import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest, { params }: { params: { taskId: string } }) {
  const snap = await adminDb.collection('track_tasks').doc(params.taskId).get()
  if (!snap.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ task: { id: snap.id, ...snap.data() } })
}

export async function PATCH(req: NextRequest, { params }: { params: { taskId: string } }) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = await req.json()
  const { dueDate, ...rest } = body
  await adminDb.collection('track_tasks').doc(params.taskId).update({
    ...rest,
    ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { taskId: string } }) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await adminDb.collection('track_tasks').doc(params.taskId).delete()
  return NextResponse.json({ ok: true })
}
