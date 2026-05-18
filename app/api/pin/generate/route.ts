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

    let teacherUid: string
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.slice(7))
      teacherUid = decoded.uid
    } catch {
      return NextResponse.json({ error: '유효하지 않은 토큰입니다.' }, { status: 401 })
    }

    const { classCode } = await req.json()
    if (!classCode) return NextResponse.json({ error: 'classCode가 필요합니다.' }, { status: 400 })

    // 기존 PIN 무효화 (같은 선생님+클래스)
    const existing = await adminDb.collection('pin_sessions')
      .where('teacherUid', '==', teacherUid)
      .where('classCode', '==', classCode.toUpperCase())
      .where('isActive', '==', true)
      .get()
    const batch = adminDb.batch()
    existing.docs.forEach(d => batch.update(d.ref, { isActive: false }))
    await batch.commit()

    // 새 PIN 발급
    const pin = generatePin()
    const expiresAt = Timestamp.fromDate(new Date(Date.now() + 24 * 60 * 60 * 1000))
    await adminDb.collection('pin_sessions').add({
      pin,
      teacherUid,
      classCode: classCode.toUpperCase(),
      expiresAt,
      createdAt: Timestamp.now(),
      isActive: true,
    })

    return NextResponse.json({ pin, expiresAt: expiresAt.toDate().toISOString() })
  } catch (error: any) {
    console.error('[PIN generate]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
