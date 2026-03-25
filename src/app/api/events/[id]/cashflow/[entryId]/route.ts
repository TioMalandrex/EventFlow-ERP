import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entryId: string }> }
) {
  try {
    const { entryId } = await params
    const body = await request.json()
    const entry = await prisma.cashFlowEntry.update({
      where: { id: entryId },
      data: {
        ...(body.isPaid !== undefined && { isPaid: body.isPaid }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.amount !== undefined && { amount: body.amount }),
      },
    })
    return NextResponse.json({ ...entry, amount: entry.amount.toNumber() })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao atualizar lançamento de fluxo de caixa' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entryId: string }> }
) {
  try {
    const { entryId } = await params
    await prisma.cashFlowEntry.delete({ where: { id: entryId } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao excluir lançamento de fluxo de caixa' }, { status: 500 })
  }
}
