import { db } from './firebase'
import {
  doc, setDoc, arrayUnion, serverTimestamp,
  collection, query, where, getDocs,
} from 'firebase/firestore'

export interface DocentQuestion {
  t: string | null   // 영상 재생 위치 "M:SS" (없으면 null)
  q: string          // 질문 텍스트
}

export interface DocentLog {
  sessionId: string
  userId: string
  userDisplayName: string
  classCode: string | null
  questions: DocentQuestion[]
  updatedAt: any
}

/** 학생 질문 1건 Firestore에 적재 (fire-and-forget용 — caller에서 .catch() 처리) */
export async function logDocentQuestion(
  sessionId: string,
  userId: string,
  userDisplayName: string,
  classCode: string | null,
  question: string,
  timestampLabel: string | null,
): Promise<void> {
  const ref = doc(db, 'docent_logs', `${sessionId}_${userId}`)
  await setDoc(ref, {
    sessionId,
    userId,
    userDisplayName,
    classCode,
    questions: arrayUnion({ t: timestampLabel, q: question }),
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

/** 선생님 대시보드용 — 특정 세션의 전체 학생 로그 조회 */
export async function getDocentLogsBySession(sessionId: string): Promise<DocentLog[]> {
  const q = query(collection(db, 'docent_logs'), where('sessionId', '==', sessionId))
  const snap = await getDocs(q)
  return snap.docs.map(d => d.data() as DocentLog)
}

/** 특정 classCode의 전체 도슨트 로그 조회 (수업 전체 집계용) */
export async function getDocentLogsByClass(classCode: string): Promise<DocentLog[]> {
  const q = query(collection(db, 'docent_logs'), where('classCode', '==', classCode))
  const snap = await getDocs(q)
  return snap.docs.map(d => d.data() as DocentLog)
}
