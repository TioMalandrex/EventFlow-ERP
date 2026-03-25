import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, sectorId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const lots = await prisma.lot.findMany({
      where: { sectorId },
      orderBy: { order: 'asc' },
    })
    return NextResponse.json(lots.map(l => ({ ...l, price: l.price.toNumber() })))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar lotes' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, sectorId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const count = await prisma.lot.count({ where: { sectorId } })
    const lot = await prisma.lot.create({
      data: { sectorId, name: body.name, price: body.price, quantity: body.quantity, order: count + 1 },
    })
    return NextResponse.json({ ...lot, price: lot.price.toNumber() })
  } catch {
    return NextResponse.json({ error: 'Falha ao criar lote' }, { status: 500 })
  }
}

