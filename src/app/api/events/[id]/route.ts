import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response
  return NextResponse.json({ ...owned.event, budgetCeiling: owned.event.budgetCeiling.toNumber() })
}

export async function PUT(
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
    return NextResponse.json({ ...event, budgetCeiling: event.budgetCeiling.toNumber() })
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar evento' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.event.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir evento' }, { status: 500 })
  }
}
