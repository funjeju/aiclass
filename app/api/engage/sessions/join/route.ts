// POST /api/engage/sessions/join — 학생이 PIN으로 세션 참여
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    const { pin } = await req.json()
    if (!pin) return NextResponse.json({ error: 'PIN이 필요합니다.' }, { status: 400 })

    initAdminApp()
    const adminDb = getFirestore()

    const snap = await adminDb.collection('engage_sessions')
      .where('pin', '==', String(pin))
      .where('status', 'in', ['waiting', 'in_progress', 'paused'])
      .limit(1)
      .get()

    if (snap.empty) {
      return NextResponse.json({ error: '유효하지 않은 PIN이거나 종료된 세션입니다.' }, { status: 404 })
    }

    const sessionDoc = snap.docs[0]
    const session = sessionDoc.data()

    // 퀴즈 정보 가져오기 (문제 전달)
    const quizSnap = await adminDb.collection('engage_quizzes').doc(session.quizId).get()
    if (!quizSnap.exists) {
      return NextResponse.json({ error: '퀴즈를 찾을 수 없습니다.' }, { status: 404 })
    }

    const quiz = quizSnap.data()!
    // 학생에게는 정답 제외하고 전달
    const safeQuestions = (quiz.questions || []).map((q: any) => ({
      id: q.id,
      type: q.type,
      question: q.question,
      imageUrl: q.imageUrl,
      options: q.options,
      timeLimit: q.timeLimit,
      points: q.points,
      hint: q.hint,
      // correctAnswer 제외
    }))

    return NextResponse.json({
      sessionId: sessionDoc.id,
      classCode: session.classCode,
      quizTitle: quiz.title,
      status: session.status,
      currentQuestion: session.currentQuestion,
      questions: safeQuestions,
      settings: quiz.settings,
    })
  } catch (err: any) {
    console.error('[engage/sessions/join]', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
