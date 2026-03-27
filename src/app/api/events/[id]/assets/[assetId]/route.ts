import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; assetId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, assetId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const data: { name?: string; category?: string; assignedTo?: string | null } = {}

    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
    if (typeof body.category === 'string' && body.category.trim()) data.category = body.category.trim()
    if (Object.prototype.hasOwnProperty.call(body, 'assignedTo')) {
      data.assignedTo = typeof body.assignedTo === 'string' && body.assignedTo.trim()
        ? body.assignedTo.trim()
        : null
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo válido para atualizar' }, { status: 400 })
    }

    const updated = await prisma.asset.update({ where: { id: assetId }, data })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar ativo' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; assetId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, assetId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const asset = await prisma.asset.findUnique({ where: { id: assetId } })
    if (!asset) {
      return NextResponse.json({ error: 'Ativo não encontrado' }, { status: 404 })
    }
    if (asset.checkedOut) {
      return NextResponse.json(
        { error: 'Não é possível excluir um ativo que está em uso' },
        { status: 409 }
      )
    }
    await prisma.asset.delete({ where: { id: assetId } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir ativo' }, { status: 500 })
  }
}
