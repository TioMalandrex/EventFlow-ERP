import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; courtesyId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, courtesyId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.$transaction(async (tx) => {
      const courtesy = await tx.courtesy.findUnique({ where: { id: courtesyId } })
      if (!courtesy) throw new Error('NOT_FOUND')

      await tx.courtesy.delete({ where: { id: courtesyId } })

      await tx.courtesyQuota.update({
        where: { id: courtesy.quotaId },
        data: { usedSlots: { decrement: 1 } },
      })
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Cortesia não encontrada' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Falha ao remover cortesia' }, { status: 500 })
  }
}
