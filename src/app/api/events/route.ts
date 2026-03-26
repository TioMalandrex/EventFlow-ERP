import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId } from '@/lib/api-auth'
import { z } from 'zod'

const createEventSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  date: z.string().min(1, 'Data é obrigatória'),
  venue: z.string().min(1, 'Local é obrigatório'),
  anchorCapacity: z.number().int().positive('Capacidade deve ser um número inteiro positivo'),
  budgetCeiling: z.number().positive('Teto orçamentário deve ser positivo'),
})

export async function GET(request?: NextRequest) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response

  const searchParams = request?.nextUrl?.searchParams
  const page = Math.max(1, parseInt(searchParams?.get('page') ?? '1'))
  const limitParam = parseInt(searchParams?.get('limit') ?? '0')
  const limit = limitParam > 0 ? Math.min(limitParam, 100) : undefined

  try {
    if (limit) {
      const [total, events] = await Promise.all([
        prisma.event.count({ where: { userId: auth.userId } }),
        prisma.event.findMany({
          where: { userId: auth.userId },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ])
      return NextResponse.json({
        data: events.map(e => ({ ...e, budgetCeiling: e.budgetCeiling.toNumber() })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      })
    }

    const events = await prisma.event.findMany({
      where: { userId: auth.userId },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(events.map(e => ({
      ...e,
      budgetCeiling: e.budgetCeiling.toNumber(),
    })))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar eventos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response

  try {
    const body = await request.json()
    const parsed = createEventSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { name, date, venue, anchorCapacity, budgetCeiling } = parsed.data
    const event = await prisma.event.create({
      data: {
        userId: auth.userId,
        name,
        date: new Date(date),
        venue,
        anchorCapacity,
        budgetCeiling,
      },
    })
    return NextResponse.json({
      ...event,
      budgetCeiling: event.budgetCeiling.toNumber(),
    })
  } catch {
    return NextResponse.json({ error: 'Falha ao criar evento' }, { status: 500 })
  }
}
