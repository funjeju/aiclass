// PATCH /api/engage/discussions/[id] — 학생 응답 or 교사 닫기
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    initAdminApp()
    const adminDb = getFirestore()

    const body = await req.json()

    // 교사: 닫기
    if (body.status === 'closed') {
      await adminDb.collection('engage_discussions').doc(params.id).update({ status: 'closed' })
      return NextResponse.json({ ok: true })
    }

    // 학생: 응답 제출
    const { studentId, studentName, value, comment } = body
    if (!studentId || value === undefined) {
      return NextResponse.json({ error: 'studentId, value 필요' }, { status: 400 })
    }

    await adminDb.collection('engage_discussions').doc(params.id).update({
      [`responses.${studentId}`]: {
        value,
        comment: comment || '',
        studentName: studentName || '익명',
        answeredAt: Timestamp.now(),
      },
    })

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
