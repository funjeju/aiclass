// POST /api/engage/discussions — 토론 세션 생성 (교사)
// GET  /api/engage/discussions?classCode= — 목록 조회
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    initAdminApp()
    const adminAuth = getAuth()
    const adminDb = getFirestore()

    const decoded = await adminAuth.verifyIdToken(authHeader.slice(7))
    const { classCode, type, title, topic, options } = await req.json()

    if (!classCode || !type || !topic) {
      return NextResponse.json({ error: 'classCode, type, topic이 필요합니다.' }, { status: 400 })
    }

    // 기존 활성 토론 닫기
    const existingSnap = await adminDb.collection('engage_discussions')
      .where('classCode', '==', classCode)
      .where('status', '==', 'active')
      .get()
    const batch = adminDb.batch()
    existingSnap.docs.forEach(d => batch.update(d.ref, { status: 'closed' }))
    await batch.commit()

    const ref = await adminDb.collection('engage_discussions').add({
      classCode,
      teacherId: decoded.uid,
      type,
      title: title || topic,
      topic,
      options: options || [],
      responses: {},
      status: 'active',
      createdAt: Timestamp.now(),
    })

    return NextResponse.json({ discussionId: ref.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const classCode = req.nextUrl.searchParams.get('classCode')
    if (!classCode) return NextResponse.json({ error: 'classCode 필요' }, { status: 400 })

    initAdminApp()
    const adminDb = getFirestore()

    const snap = await adminDb.collection('engage_discussions')
      .where('classCode', '==', classCode)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get()

    const discussions = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    return NextResponse.json({ discussions })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
