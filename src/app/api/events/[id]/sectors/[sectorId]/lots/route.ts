import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; sectorId: string } }
) {
  try {
    const lots = await prisma.lot.findMany({
      where: { sectorId: params.sectorId },
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(lots.map(l => ({ ...l, price: l.price.toNumber() })))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch lots' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; sectorId: string } }
) {
  try {
    const body = await request.json()
    const count = await prisma.lot.count({ where: { sectorId: params.sectorId } })
    const lot = await prisma.lot.create({
      data: {
        sectorId: params.sectorId,
        name: body.name,
        price: body.price,
        quantity: body.quantity,
        order: count + 1,
      },
    })
    return NextResponse.json({ ...lot, price: lot.price.toNumber() })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create lot' }, { status: 500 })
  }
}
