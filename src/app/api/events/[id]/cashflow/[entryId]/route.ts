import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entryId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, entryId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const entry = await prisma.cashFlowEntry.update({
      where: { id: entryId },
      data: {
        ...(body.isPaid !== undefined && { isPaid: body.isPaid }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.amount !== undefined && { amount: body.amount }),
      },
    })
    return NextResponse.json({ ...entry, amount: entry.amount.toNumber() })
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar lançamento de fluxo de caixa' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entryId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, entryId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.cashFlowEntry.delete({ where: { id: entryId } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir lançamento de fluxo de caixa' }, { status: 500 })
  }
}

