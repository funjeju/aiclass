// POST /api/engage/sessions — 퀴즈 세션 시작 (교사)
// GET  /api/engage/sessions?classCode= — 활성 세션 조회
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

function generatePin(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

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
    const teacherId = decoded.uid

    const { quizId, classCode, mode = 'live' } = await req.json()
    if (!quizId || !classCode) {
      return NextResponse.json({ error: 'quizId, classCode가 필요합니다.' }, { status: 400 })
    }

    // 기존 활성 세션 종료
    const existingSnap = await adminDb.collection('engage_sessions')
      .where('teacherId', '==', teacherId)
      .where('classCode', '==', classCode)
      .where('status', 'in', ['waiting', 'in_progress', 'paused'])
      .get()
    const batch = adminDb.batch()
    existingSnap.docs.forEach(d => batch.update(d.ref, { status: 'ended', endedAt: Timestamp.now() }))
    await batch.commit()

    // 새 세션 생성
    const pin = generatePin()
    const sessionRef = await adminDb.collection('engage_sessions').add({
      quizId,
      classCode,
      teacherId,
      pin,
      status: 'waiting',
      currentQuestion: 0,
      mode,
      createdAt: Timestamp.now(),
    })

    return NextResponse.json({ sessionId: sessionRef.id, pin })
  } catch (err: any) {
    console.error('[engage/sessions POST]', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const classCode = req.nextUrl.searchParams.get('classCode')
    if (!classCode) return NextResponse.json({ error: 'classCode가 필요합니다.' }, { status: 400 })

    initAdminApp()
    const adminDb = getFirestore()

    const snap = await adminDb.collection('engage_sessions')
      .where('classCode', '==', classCode)
      .where('status', 'in', ['waiting', 'in_progress', 'paused'])
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get()

    if (snap.empty) return NextResponse.json({ session: null })
    const d = snap.docs[0]
    return NextResponse.json({ session: { id: d.id, ...d.data() } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
