import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

function serializeCost(cost: any) {
  return {
    ...cost,
    forecast: cost.forecast.toNumber(),
    provisioned: cost.provisioned ? cost.provisioned.toNumber() : null,
    paid: cost.paid ? cost.paid.toNumber() : null,
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, costId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const cost = await prisma.cost.update({
      where: { id: costId },
      data: {
        ...(body.description !== undefined && { description: body.description }),
        ...(body.vendor !== undefined && { vendor: body.vendor }),
        ...(body.forecast !== undefined && { forecast: body.forecast }),
        ...(body.provisioned !== undefined && { provisioned: body.provisioned }),
        ...(body.paid !== undefined && { paid: body.paid }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.dueDate !== undefined && { dueDate: body.dueDate ? new Date(body.dueDate) : null }),
        ...(body.paymentDate !== undefined && { paymentDate: body.paymentDate ? new Date(body.paymentDate) : null }),
        ...(body.receiptUrl !== undefined && { receiptUrl: body.receiptUrl }),
      },
    })
    return NextResponse.json(serializeCost(cost))
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar custo' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, costId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.cost.delete({ where: { id: costId } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir custo' }, { status: 500 })
  }
}

