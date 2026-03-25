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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; costId: string } }
) {
  try {
    const body = await request.json()
    const cost = await prisma.cost.update({
      where: { id: params.costId },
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
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update cost' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; costId: string } }
) {
  try {
    await prisma.cost.delete({ where: { id: params.costId } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete cost' }, { status: 500 })
  }
}
