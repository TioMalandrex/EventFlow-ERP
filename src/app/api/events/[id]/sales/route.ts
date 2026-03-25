import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar vendas' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json()
    const { lotId, quantity, grossValue, platformFee, netValue, source } = body

    const sale = await prisma.$transaction(async (tx) => {
      const s = await tx.sale.create({
        data: { lotId, quantity, grossValue, platformFee: platformFee || 0, netValue, source: source || 'MANUAL' },
      })
      await tx.lot.update({
        where: { id: lotId },
        data: { sold: { increment: quantity } },
      })
      return s
    })

    return NextResponse.json({
      ...sale,
      grossValue: sale.grossValue.toNumber(),
      platformFee: sale.platformFee.toNumber(),
      netValue: sale.netValue.toNumber(),
    })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao criar venda' }, { status: 500 })
  }
}
