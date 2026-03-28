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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const items = await prisma.barItem.findMany({ where: { eventId: id } })
    return NextResponse.json(items.map(serializeBarItem))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar itens do bar' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()

    if (body.action === 'update_sold') {
      const item = await prisma.barItem.update({
        where: { id: body.id },
        data: { soldQty: body.soldQty, soldRevenue: body.soldRevenue },
      })
      return NextResponse.json(serializeBarItem(item))
    }

    if (body.action === 'update_purchase') {
      const item = await prisma.barItem.update({
        where: { id: body.id },
        data: { purchasedQty: body.purchasedQty, purchasedCost: body.purchasedCost },
      })
      return NextResponse.json(serializeBarItem(item))
    }

    const item = await prisma.barItem.create({
      data: {
        eventId: id,
        name: body.name,
        purchasedQty: body.purchasedQty,
        purchasedCost: body.purchasedCost,
      },
    })
    return NextResponse.json(serializeBarItem(item))
  } catch {
    return NextResponse.json({ error: 'Falha ao criar item do bar' }, { status: 500 })
  }
}

