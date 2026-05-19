import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore } from 'firebase-admin/firestore'

initAdminApp()
const db = getFirestore()

export async function GET(req: NextRequest) {
  const classCode = req.nextUrl.searchParams.get('classCode')
  if (!classCode) return NextResponse.json({ error: 'classCode required' }, { status: 400 })

  const snap = await db.collection('board_posts')
    .where('classCode', '==', classCode)
    .orderBy('createdAt', 'desc')
    .get()

  const posts = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  return NextResponse.json({ posts })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { classCode, authorId, authorName, content, color, emoji, requireApproval } = body

  if (!classCode || !authorId || !content) {
    return NextResponse.json({ error: 'classCode, authorId, content required' }, { status: 400 })
  }

  const ref = await db.collection('board_posts').add({
    classCode,
    authorId,
    authorName: authorName ?? '익명',
    content,
    color: color ?? '#fef9c3',
    emoji: emoji ?? null,
    status: requireApproval ? 'pending' : 'approved',
    isPinned: false,
    reactions: {},
    createdAt: new Date(),
    approvedAt: requireApproval ? null : new Date(),
  })

  return NextResponse.json({ id: ref.id })
}
