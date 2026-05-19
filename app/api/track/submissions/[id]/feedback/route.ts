import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { await adminAuth.verifyIdToken(auth) } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { score, feedback } = await req.json()
  await adminDb.collection('track_submissions').doc(params.id).update({
    score: score ?? null,
    feedback: feedback ?? '',
    status: 'returned',
    returnedAt: FieldValue.serverTimestamp(),
  })
  return NextResponse.json({ ok: true })
}
