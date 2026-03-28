import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { z } from 'zod'

const createCostSchema = z.object({
  description: z.string().min(1, 'Descrição é obrigatória'),
  forecast: z.number().positive('Previsão deve ser positiva'),
  vendor: z.string().optional(),
  provisioned: z.number().optional(),
  paid: z.number().optional(),
  status: z.enum(['FORECAST', 'PROVISIONED', 'PAID']).optional(),
  dueDate: z.string().optional(),
  categoryId: z.string().optional(),
})

function serializeCost(cost: any) {
  return {
    ...cost,
    forecast: cost.forecast.toNumber(),
    provisioned: cost.provisioned ? cost.provisioned.toNumber() : null,
    paid: cost.paid ? cost.paid.toNumber() : null,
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

  const searchParams = request?.nextUrl?.searchParams
  const page = Math.max(1, parseInt(searchParams?.get('page') ?? '1'))
  const limitParam = parseInt(searchParams?.get('limit') ?? '0')
  const limit = limitParam > 0 ? Math.min(limitParam, 100) : undefined

  try {
    if (limit) {
      const [total, costs] = await Promise.all([
        prisma.cost.count({ where: { eventId: id } }),
        prisma.cost.findMany({
          where: { eventId: id },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ])
      return NextResponse.json({
        data: costs.map(serializeCost),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      })
    }

    const costs = await prisma.cost.findMany({
      where: { eventId: id },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(costs.map(serializeCost))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar custos' }, { status: 500 })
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
    const parsed = createCostSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { description, vendor, forecast, provisioned, paid, status, dueDate, categoryId } = parsed.data
    const cost = await prisma.cost.create({
      data: {
        eventId: id,
        description,
        vendor,
        forecast,
        provisioned,
        paid,
        status: status || 'FORECAST',
        dueDate: dueDate ? new Date(dueDate) : null,
        categoryId,
      },
    })
    return NextResponse.json(serializeCost(cost))
  } catch {
    return NextResponse.json({ error: 'Falha ao criar custo' }, { status: 500 })
  }
}

