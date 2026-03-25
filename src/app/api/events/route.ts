import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId } from '@/lib/api-auth'

export async function GET() {
  const auth = await getUserId()
  if ('response' in auth) return auth.response

  try {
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
    const event = await prisma.event.create({
      data: {
        userId: auth.userId,
        name: body.name,
        date: new Date(body.date),
        venue: body.venue,
        anchorCapacity: body.anchorCapacity,
        budgetCeiling: body.budgetCeiling,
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
