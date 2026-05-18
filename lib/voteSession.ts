import { db } from './firebase'
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore'

export interface VoteSession {
  sessionId: string
  isActive: boolean
  topic: string
  activatedBy: string
  activatedAt: any
}

export async function activateVote(sessionId: string, topic: string, teacherId: string): Promise<void> {
  await setDoc(doc(db, 'vote_sessions', sessionId), {
    sessionId,
    isActive: true,
    topic: topic || '찬성/반대 의견을 선택하세요',
    activatedBy: teacherId,
    activatedAt: serverTimestamp(),
  }, { merge: true })
}

export async function deactivateVote(sessionId: string): Promise<void> {
  await setDoc(doc(db, 'vote_sessions', sessionId), {
    isActive: false,
  }, { merge: true })
}

export function onVoteSessionChange(
  sessionId: string,
  callback: (session: VoteSession | null) => void,
): () => void {
  return onSnapshot(doc(db, 'vote_sessions', sessionId), snap => {
    if (!snap.exists()) { callback(null); return }
    callback(snap.data() as VoteSession)
  })
}
