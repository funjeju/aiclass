// POST /api/engage/picker — 발표자 랜덤 뽑기
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    const { classCode, excludeIds = [] } = await req.json()
    if (!classCode) return NextResponse.json({ error: 'classCode 필요' }, { status: 400 })

    initAdminApp()
    const adminDb = getFirestore()

    const classSnap = await adminDb.collection('classes').doc(classCode).get()
    if (!classSnap.exists) return NextResponse.json({ error: '클래스를 찾을 수 없습니다.' }, { status: 404 })

    const classData = classSnap.data()!
    const students: any[] = classData.students || []

    const candidates = students.filter(s => !excludeIds.includes(s.id))
    if (candidates.length === 0) {
      return NextResponse.json({ error: '선택 가능한 학생이 없습니다.' }, { status: 400 })
    }

    const picked = candidates[Math.floor(Math.random() * candidates.length)]
    return NextResponse.json({ picked })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
