import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

/**
 * PUT /api/events/[id]/sectors/[sectorId]
 *
 * Renomeia um setor.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, sectorId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json({ error: 'Nome é obrigatório' }, { status: 400 })
    }
    const updated = await prisma.sector.update({
      where: { id: sectorId },
      data: { name: String(body.name).trim() },
    })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Falha ao renomear setor' }, { status: 500 })
  }
}

/**
 * DELETE /api/events/[id]/sectors/[sectorId]
 *
 * Exclui um setor. Impede a exclusão se o setor contiver lotes com vendas
 * registradas, garantindo a integridade financeira do evento.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; sectorId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, sectorId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    // Check whether any lot in this sector has sales
    const soldLots = await prisma.lot.count({
      where: { sectorId, sold: { gt: 0 } },
    })
    if (soldLots > 0) {
      return NextResponse.json(
        { error: 'Não é possível excluir um setor que contém lotes com vendas registradas' },
        { status: 409 }
      )
    }

    // Delete all lots first (cascade), then the sector
    await prisma.$transaction([
      prisma.lot.deleteMany({ where: { sectorId } }),
      prisma.sector.delete({ where: { id: sectorId } }),
    ])

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir setor' }, { status: 500 })
  }
}
