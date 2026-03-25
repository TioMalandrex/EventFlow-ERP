import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const event = await prisma.event.findUnique({
      where: { id },
    })
    if (!event) return NextResponse.json({ error: 'Evento não encontrado' }, { status: 404 })
    return NextResponse.json({
      ...event,
      budgetCeiling: event.budgetCeiling.toNumber(),
    })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar evento' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.date && { date: new Date(body.date) }),
        ...(body.venue && { venue: body.venue }),
        ...(body.anchorCapacity && { anchorCapacity: body.anchorCapacity }),
        ...(body.budgetCeiling && { budgetCeiling: body.budgetCeiling }),
        ...(body.status && { status: body.status }),
      },
    })
    return NextResponse.json({
      ...event,
      budgetCeiling: event.budgetCeiling.toNumber(),
    })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao atualizar evento' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.event.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao excluir evento' }, { status: 500 })
  }
}
