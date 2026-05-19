// PATCH /api/engage/sessions/[id] — 세션 상태 변경 (다음문제/일시정지/종료)
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    initAdminApp()
    const adminAuth = getAuth()
    const adminDb = getFirestore()

    await adminAuth.verifyIdToken(authHeader.slice(7))

    const body = await req.json()
    const updateData: Record<string, any> = {}

    if (body.status !== undefined) {
      updateData.status = body.status
      if (body.status === 'in_progress' && body.startedAt === undefined) {
        updateData.startedAt = Timestamp.now()
      }
      if (body.status === 'ended') {
        updateData.endedAt = Timestamp.now()
      }
    }
    if (body.currentQuestion !== undefined) {
      updateData.currentQuestion = body.currentQuestion
    }

    await adminDb.collection('engage_sessions').doc(params.id).update(updateData)
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    initAdminApp()
    const adminDb = getFirestore()
    const snap = await adminDb.collection('engage_sessions').doc(params.id).get()
    if (!snap.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ session: { id: snap.id, ...snap.data() } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
