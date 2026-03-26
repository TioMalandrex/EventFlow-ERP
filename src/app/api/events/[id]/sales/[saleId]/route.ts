import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

/**
 * DELETE /api/events/[id]/sales/[saleId]
 *
 * Cancela (estorna) uma venda individual.
 * Em uma única transação:
 *   1. Remove o registro de venda.
 *   2. Decrementa `lot.sold` pela quantidade da venda cancelada.
 *   3. Se o lote estava SOLD_OUT, reativa-o para ACTIVE.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; saleId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, saleId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({ where: { id: saleId } })
      if (!sale) throw new Error('NOT_FOUND')

      await tx.sale.delete({ where: { id: saleId } })

      const lot = await tx.lot.update({
        where: { id: sale.lotId },
        data: { sold: { decrement: sale.quantity } },
      })

      // Reactivate lot if it was sold out
      if (lot.status === 'SOLD_OUT') {
        await tx.lot.update({
          where: { id: sale.lotId },
          data: { status: 'ACTIVE' },
        })
      }
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Venda não encontrada' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Falha ao cancelar venda' }, { status: 500 })
  }
}
