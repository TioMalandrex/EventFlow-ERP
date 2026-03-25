import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const sectors = await prisma.sector.findMany({
      where: { eventId: params.id },
      include: {
        lots: {
          orderBy: { order: 'asc' },
        },
      },
    })
    return NextResponse.json(sectors.map(s => ({
      ...s,
      lots: s.lots.map(l => ({
        ...l,
        price: l.price.toNumber(),
      })),
    })))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sectors' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const sector = await prisma.sector.create({
      data: {
        eventId: params.id,
        name: body.name,
      },
      include: { lots: true },
    })
    return NextResponse.json(sector)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create sector' }, { status: 500 })
  }
}
