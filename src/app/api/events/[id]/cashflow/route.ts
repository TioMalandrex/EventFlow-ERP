import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const entries = await prisma.cashFlowEntry.findMany({
      where: { eventId: id },
      orderBy: { dueDate: 'asc' },
    })
    return NextResponse.json(entries.map(e => ({
      ...e,
      amount: e.amount.toNumber(),
    })))
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar fluxo de caixa' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const entry = await prisma.cashFlowEntry.create({
      data: {
        eventId: id,
        type: body.type,
        description: body.description,
        amount: body.amount,
        dueDate: new Date(body.dueDate),
        isPaid: body.isPaid || false,
      },
    })
    return NextResponse.json({ ...entry, amount: entry.amount.toNumber() })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao criar lançamento de fluxo de caixa' }, { status: 500 })
  }
}
