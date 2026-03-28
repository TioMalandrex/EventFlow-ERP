import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { z } from 'zod'

const createLotSchema = z.object({
  name: z.string().min(1, 'Nome do lote é obrigatório'),
  price: z.number().positive('Preço deve ser positivo'),
  quantity: z.number().int().positive('Quantidade deve ser um número inteiro positivo'),
})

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
    const parsed = createLotSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }
    const count = await prisma.lot.count({ where: { sectorId } })
    const lot = await prisma.lot.create({
      data: { sectorId, name: parsed.data.name, price: parsed.data.price, quantity: parsed.data.quantity, order: count + 1 },
    })
    return NextResponse.json({ ...lot, price: lot.price.toNumber() })
  } catch {
    return NextResponse.json({ error: 'Falha ao criar lote' }, { status: 500 })
  }
}

