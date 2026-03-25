import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
  try {
    const { id } = await params
    const items = await prisma.barItem.findMany({
      where: { eventId: id },
    })
    return NextResponse.json(items.map(serializeBarItem))
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar itens do bar' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (body.action === 'update_sold') {
      const item = await prisma.barItem.update({
        where: { id: body.id },
        data: {
          soldQty: body.soldQty,
          soldRevenue: body.soldRevenue,
        },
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
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao criar item do bar' }, { status: 500 })
  }
}
