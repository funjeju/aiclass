// POST /api/engage/sessions/[id]/responses — 학생 답변 제출
// GET  /api/engage/sessions/[id]/responses — 세션 전체 응답 조회 (교사용 리포트)
import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    initAdminApp()
    const adminDb = getFirestore()

    const { studentId, studentName, questionId, answer, timeSpent } = await req.json()
    if (!studentId || !questionId || answer === undefined) {
      return NextResponse.json({ error: '필수 필드가 없습니다.' }, { status: 400 })
    }

    // 세션·퀴즈 조회
    const sessionSnap = await adminDb.collection('engage_sessions').doc(params.id).get()
    if (!sessionSnap.exists) return NextResponse.json({ error: '세션 없음' }, { status: 404 })
    const session = sessionSnap.data()!

    const quizSnap = await adminDb.collection('engage_quizzes').doc(session.quizId).get()
    if (!quizSnap.exists) return NextResponse.json({ error: '퀴즈 없음' }, { status: 404 })
    const quiz = quizSnap.data()!

    // 정답 채점
    const question = (quiz.questions || []).find((q: any) => q.id === questionId)
    if (!question) return NextResponse.json({ error: '문제 없음' }, { status: 404 })

    let isCorrect = false
    if (question.type === 'multiple' || question.type === 'ox') {
      isCorrect = String(answer).toLowerCase() === String(question.correctAnswer).toLowerCase()
    } else if (question.type === 'short') {
      // 단답형: 키워드 포함 여부
      const correct = String(question.correctAnswer).toLowerCase()
      const submitted = String(answer).toLowerCase()
      isCorrect = submitted.includes(correct) || correct.includes(submitted)
    }

    const score = isCorrect ? (question.points || 100) : 0

    // 중복 제출 방지 (같은 studentId + questionId)
    const dupSnap = await adminDb.collection('engage_responses')
      .where('sessionId', '==', params.id)
      .where('studentId', '==', studentId)
      .where('questionId', '==', questionId)
      .limit(1)
      .get()

    if (!dupSnap.empty) {
      return NextResponse.json({ isCorrect, score, alreadySubmitted: true })
    }

    await adminDb.collection('engage_responses').add({
      sessionId: params.id,
      studentId,
      studentName: studentName || '익명',
      questionId,
      answer: String(answer),
      isCorrect,
      timeSpent: timeSpent || 0,
      score,
      answeredAt: Timestamp.now(),
    })

    return NextResponse.json({ isCorrect, score, explanation: question.explanation })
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

    const snap = await adminDb.collection('engage_responses')
      .where('sessionId', '==', params.id)
      .get()

    const responses = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    return NextResponse.json({ responses })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
