import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

function serializeBarItem(item: any) {
  return {
    ...item,
    purchasedCost: item.purchasedCost.toNumber(),
    soldRevenue: item.soldRevenue.toNumber(),
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, itemId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const data: {
      name?: string
      purchasedQty?: number
      purchasedCost?: number
      soldQty?: number
      soldRevenue?: number
    } = {}

    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
    if (typeof body.purchasedQty === 'number') data.purchasedQty = body.purchasedQty
    if (typeof body.purchasedCost === 'number') data.purchasedCost = body.purchasedCost
    if (typeof body.soldQty === 'number') data.soldQty = body.soldQty
    if (typeof body.soldRevenue === 'number') data.soldRevenue = body.soldRevenue

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo válido para atualizar' }, { status: 400 })
    }

    const updated = await prisma.barItem.update({ where: { id: itemId }, data })
    return NextResponse.json(serializeBarItem(updated))
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar item do bar' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, itemId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.barItem.delete({ where: { id: itemId } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir item do bar' }, { status: 500 })
  }
}
