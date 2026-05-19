import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function GET(req: NextRequest, { params }: { params: { taskId: string } }) {
  const snap = await adminDb
    .collection('track_submissions')
    .where('taskId', '==', params.taskId)
    .orderBy('submittedAt', 'asc')
    .get()
  return NextResponse.json({ submissions: snap.docs.map(d => ({ id: d.id, ...d.data() })) })
}

export async function POST(req: NextRequest, { params }: { params: { taskId: string } }) {
  const body = await req.json()
  const { studentId, studentName, classCode, content, attachments = [] } = body

  if (!studentId || !classCode) return NextResponse.json({ error: 'studentId, classCode required' }, { status: 400 })

  // 기존 제출 확인
  const existing = await adminDb
    .collection('track_submissions')
    .where('taskId', '==', params.taskId)
    .where('studentId', '==', studentId)
    .limit(1)
    .get()

  if (!existing.empty) {
    // 재제출 — 업데이트
    await existing.docs[0].ref.update({
      content, attachments,
      status: 'submitted',
      submittedAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ submissionId: existing.docs[0].id, resubmitted: true })
  }

  const ref = await adminDb.collection('track_submissions').add({
    taskId: params.taskId, studentId, studentName, classCode,
    content, attachments,
    status: 'submitted',
    submittedAt: FieldValue.serverTimestamp(),
  })
  return NextResponse.json({ submissionId: ref.id })
}
