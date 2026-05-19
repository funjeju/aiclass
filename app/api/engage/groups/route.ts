// POST /api/engage/groups — 모둠 자동 편성
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore } from 'firebase-admin/firestore'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export async function POST(req: NextRequest) {
  try {
    const { classCode, groupCount, method = 'random' } = await req.json()
    if (!classCode || !groupCount) {
      return NextResponse.json({ error: 'classCode, groupCount 필요' }, { status: 400 })
    }

    initAdminApp()
    const adminDb = getFirestore()

    const classSnap = await adminDb.collection('classes').doc(classCode).get()
    if (!classSnap.exists) return NextResponse.json({ error: '클래스 없음' }, { status: 404 })

    const students: any[] = classSnap.data()!.students || []

    let ordered: any[]
    if (method === 'number') {
      // 출석번호 순으로 배분
      ordered = [...students].sort((a, b) => (a.number || 0) - (b.number || 0))
    } else {
      ordered = shuffle(students)
    }

    const n = Math.min(groupCount, ordered.length)
    const groups = Array.from({ length: n }, (_, i) => ({
      id: String(i + 1),
      name: `${i + 1}모둠`,
      members: [] as { id: string; name: string; number: number }[],
    }))

    ordered.forEach((student, idx) => {
      groups[idx % n].members.push({
        id: student.id,
        name: student.name,
        number: student.number || idx + 1,
      })
    })

    return NextResponse.json({ groups, method })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
