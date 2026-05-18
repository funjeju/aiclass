import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    const { pin, displayName } = await req.json()
    if (!pin || !displayName?.trim()) {
      return NextResponse.json({ error: 'PIN과 이름이 필요합니다.' }, { status: 400 })
    }

    initAdminApp()
    const adminDb = getFirestore()

    // PIN 검증
    const snap = await adminDb.collection('pin_sessions')
      .where('pin', '==', String(pin))
      .where('isActive', '==', true)
      .limit(1)
      .get()

    if (snap.empty) {
      return NextResponse.json({ error: '유효하지 않은 PIN입니다.' }, { status: 404 })
    }

    const session = snap.docs[0].data()
    const now = Timestamp.now()
    if (session.expiresAt.toMillis() < now.toMillis()) {
      return NextResponse.json({ error: '만료된 PIN입니다. 선생님께 새 PIN을 요청하세요.' }, { status: 410 })
    }

    return NextResponse.json({
      classCode: session.classCode,
      teacherUid: session.teacherUid,
      displayName: displayName.trim(),
    })
  } catch (error: any) {
    console.error('[PIN join]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
