import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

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
    const sectors = await prisma.sector.findMany({
      where: { eventId: id },
      include: {
        lots: {
          include: { sales: true },
          orderBy: { order: 'asc' },
        },
      },
    })
    return NextResponse.json(sectors.map(s => ({
      ...s,
      lots: s.lots.map(l => ({
        ...l,
        price: l.price.toNumber(),
        sales: l.sales.map(sale => ({
          ...sale,
          grossValue: sale.grossValue.toNumber(),
          platformFee: sale.platformFee.toNumber(),
          netValue: sale.netValue.toNumber(),
        })),
      })),
    })))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar vendas' }, { status: 500 })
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
    const { lotId, quantity, grossValue, platformFee, netValue, source } = body

    const sale = await prisma.$transaction(async (tx) => {
      const s = await tx.sale.create({
        data: { lotId, quantity, grossValue, platformFee: platformFee || 0, netValue, source: source || 'MANUAL' },
      })
      const updatedLot = await tx.lot.update({
        where: { id: lotId },
        data: { sold: { increment: quantity } },
      })
      // Auto-close lot when fully sold out (Gap 5.10)
      if (updatedLot.sold >= updatedLot.quantity && updatedLot.status === 'ACTIVE') {
        await tx.lot.update({
          where: { id: lotId },
          data: { status: 'SOLD_OUT' },
        })
      }
      return s
    })

    return NextResponse.json({
      ...sale,
      grossValue: sale.grossValue.toNumber(),
      platformFee: sale.platformFee.toNumber(),
      netValue: sale.netValue.toNumber(),
    })
  } catch {
    return NextResponse.json({ error: 'Falha ao criar venda' }, { status: 500 })
  }
}

