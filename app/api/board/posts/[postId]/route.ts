import { NextRequest, NextResponse } from 'next/server'
import { initAdminApp } from '@/lib/firebase-admin'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

initAdminApp()
const db = getFirestore()

export async function PATCH(req: NextRequest, { params }: { params: { postId: string } }) {
  const { postId } = params
  const body = await req.json()

  const update: Record<string, any> = {}

  if (body.status !== undefined) {
    update.status = body.status
    if (body.status === 'approved') update.approvedAt = new Date()
  }
  if (body.isPinned !== undefined) update.isPinned = body.isPinned

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'nothing to update' }, { status: 400 })
  }

  await db.collection('board_posts').doc(postId).update(update)
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { postId: string } }) {
  await db.collection('board_posts').doc(params.postId).delete()
  return NextResponse.json({ ok: true })
}
