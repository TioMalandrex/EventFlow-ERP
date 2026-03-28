import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { z } from 'zod'

const createSectorSchema = z.object({
  name: z.string().min(1, 'Nome do setor é obrigatório'),
})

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
        lots: { orderBy: { order: 'asc' } },
      },
    })
    return NextResponse.json(sectors.map(s => ({
      ...s,
      lots: s.lots.map(l => ({ ...l, price: l.price.toNumber() })),
    })))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar setores' }, { status: 500 })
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
    const parsed = createSectorSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }
    const sector = await prisma.sector.create({
      data: { eventId: id, name: parsed.data.name },
      include: { lots: true },
    })
    return NextResponse.json(sector)
  } catch {
    return NextResponse.json({ error: 'Falha ao criar setor' }, { status: 500 })
  }
}

