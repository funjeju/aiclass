import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

export interface CardQuestion {
  questionIdx: number
  question: string
  complete: number
  confused: number
  unknown: number
  total: number
}

export interface CardSessionData {
  sessionId: string
  videoId: string
  videoTitle: string
  questions: CardQuestion[]
}

/**
 * GET /api/classroom/quiz-dashboard?classCode=XXX
 * 반 전체 학생의 review_schedule(cardType=pinboard) 집계
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    initAdminApp()
    const adminAuth = getAuth()
    const adminDb = getFirestore()

    try {
      await adminAuth.verifyIdToken(authHeader.slice(7))
    } catch {
      return NextResponse.json({ error: '유효하지 않은 토큰입니다.' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const classCode = searchParams.get('classCode')?.toUpperCase()
    if (!classCode) return NextResponse.json({ sessions: [] })

    // 1. 반 학생 UID 목록
    const usersSnap = await adminDb.collection('users')
      .where('classCode', '==', classCode)
      .where('role', '==', 'student')
      .get()
    const studentUids = usersSnap.docs.map(d => d.id)
    if (!studentUids.length) return NextResponse.json({ sessions: [] })

    // 2. review_schedule 에서 pinboard 카드 집계 (30개씩 배치)
    const aggregated: Record<string, Record<number, CardQuestion>> = {}
    const videoMeta: Record<string, { videoId: string; videoTitle: string }> = {}

    for (let i = 0; i < studentUids.length; i += 30) {
      const batch = studentUids.slice(i, i + 30)
      const snap = await adminDb.collection('review_schedule')
        .where('studentId', 'in', batch)
        .where('cardType', '==', 'pinboard')
        .get()

      for (const docSnap of snap.docs) {
        const d = docSnap.data()
        const { sessionId, videoId, videoTitle, questionIdx, question, metaLevel } = d
        if (!sessionId || questionIdx == null) continue

        if (!aggregated[sessionId]) aggregated[sessionId] = {}
        if (!videoMeta[sessionId]) videoMeta[sessionId] = { videoId: videoId || '', videoTitle: videoTitle || '' }

        if (!aggregated[sessionId][questionIdx]) {
          aggregated[sessionId][questionIdx] = { questionIdx, question: question || '', complete: 0, confused: 0, unknown: 0, total: 0 }
        }

        const q = aggregated[sessionId][questionIdx]
        q.total++
        if (metaLevel === 'complete') q.complete++
        else if (metaLevel === 'confused') q.confused++
        else if (metaLevel === 'unknown') q.unknown++
      }
    }

    // 3. 정렬하여 반환
    const sessions: CardSessionData[] = Object.entries(aggregated).map(([sessionId, qMap]) => ({
      sessionId,
      videoId: videoMeta[sessionId]?.videoId || '',
      videoTitle: videoMeta[sessionId]?.videoTitle || '',
      questions: Object.values(qMap).sort((a, b) => a.questionIdx - b.questionIdx),
    }))

    return NextResponse.json({ sessions })
  } catch (error: any) {
    console.error('[quiz-dashboard]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
