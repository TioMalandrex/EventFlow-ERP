import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin()
  if ('response' in auth) return auth.response

  const { id } = await params
  const body = await request.json()

  // Only allow updating role, name and approval status
  const data: { role?: 'USER' | 'ADMIN'; name?: string; approved?: boolean } = {}
  if (body.role === 'USER' || body.role === 'ADMIN') data.role = body.role
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
  if (typeof body.approved === 'boolean') data.approved = body.approved

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nenhum campo válido para atualizar' }, { status: 400 })
  }

  // Prevent demoting the last admin
  if (data.role === 'USER') {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } })
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } })
    if (target?.role === 'ADMIN' && adminCount <= 1) {
      return NextResponse.json({ error: 'Não é possível remover o último administrador' }, { status: 400 })
    }
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, approved: true },
    })
    return NextResponse.json(user)
  } catch {
    return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin()
  if ('response' in auth) return auth.response

  const { id } = await params

  // Prevent deleting self
  if (id === auth.userId) {
    return NextResponse.json({ error: 'Não é possível excluir sua própria conta' }, { status: 400 })
  }

  // Prevent deleting the last admin
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } })
  if (!target) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
  if (target.role === 'ADMIN') {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } })
    if (adminCount <= 1) {
      return NextResponse.json({ error: 'Não é possível excluir o último administrador' }, { status: 400 })
    }
  }

  await prisma.user.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
