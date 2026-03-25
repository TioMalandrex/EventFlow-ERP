import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
  try {
    const { id } = await params
    const costs = await prisma.cost.findMany({
      where: { eventId: id },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(costs.map(serializeCost))
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar custos' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const cost = await prisma.cost.create({
      data: {
        eventId: id,
        description: body.description,
        vendor: body.vendor,
        forecast: body.forecast,
        provisioned: body.provisioned,
        paid: body.paid,
        status: body.status || 'FORECAST',
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        categoryId: body.categoryId,
      },
    })
    return NextResponse.json(serializeCost(cost))
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao criar custo' }, { status: 500 })
  }
}
