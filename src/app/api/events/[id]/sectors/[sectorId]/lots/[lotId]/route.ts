import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { recordAudit } from '@/lib/audit'

/**
 * PUT /api/events/[id]/sectors/[sectorId]/lots/[lotId]
 *
 * Atualiza nome, preço e/ou quantidade de um lote.
 * Só permitido quando sold === 0 (sem vendas realizadas),
 * protegendo a integridade financeira do evento.
 *
 * DELETE /api/events/[id]/sectors/[sectorId]/lots/[lotId]
 *
 * Exclui um lote. Impede a exclusão se houver vendas registradas.
 */

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string; lotId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, lotId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const current = await prisma.lot.findUnique({ where: { id: lotId } })
    if (!current) {
      return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 })
    }

    if (current.sold > 0) {
      return NextResponse.json(
        { error: 'Não é possível editar um lote que já possui vendas registradas' },
        { status: 409 }
      )
    }

    const body = await request.json()
    const data: { name?: string; price?: number; quantity?: number } = {}
    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
    if (typeof body.price === 'number' && body.price > 0) data.price = body.price
    if (typeof body.quantity === 'number' && body.quantity > 0) data.quantity = body.quantity

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo válido para atualizar' }, { status: 400 })
    }

    const updated = await prisma.lot.update({ where: { id: lotId }, data })

    await recordAudit({
      eventId: id,
      model: 'Lot',
      modelId: lotId,
      action: 'update',
      changedBy: auth.userId,
      changes: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, [(current as any)[k], v]])
      ),
    })

    return NextResponse.json({ ...updated, price: updated.price.toNumber() })
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar lote' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string; lotId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, lotId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const lot = await prisma.lot.findUnique({ where: { id: lotId } })
    if (!lot) {
      return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 })
    }
    if (lot.sold > 0) {
      return NextResponse.json(
        { error: 'Não é possível excluir um lote que já possui vendas registradas' },
        { status: 409 }
      )
    }

    await prisma.lot.delete({ where: { id: lotId } })

    await recordAudit({
      eventId: id,
      model: 'Lot',
      modelId: lotId,
      action: 'delete',
      changedBy: auth.userId,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir lote' }, { status: 500 })
  }
}
