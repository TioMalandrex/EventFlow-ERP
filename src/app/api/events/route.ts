import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const events = await prisma.event.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(events.map(e => ({
      ...e,
      budgetCeiling: e.budgetCeiling.toNumber(),
    })))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const event = await prisma.event.create({
      data: {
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
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}
