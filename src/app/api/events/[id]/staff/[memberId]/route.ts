import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { recordAudit } from '@/lib/audit'

function serializeStaff(member: any) {
  return {
    ...member,
    hourlyRate: member.hourlyRate.toNumber(),
    hoursWorked: member.hoursWorked ? member.hoursWorked.toNumber() : null,
  }
}

/**
 * PUT /api/events/[id]/staff/[memberId]
 *
 * Atualiza nome, cargo e/ou taxa horária de um membro da equipe.
 * Só permitido quando checkedIn === false — durante o turno não é possível
 * alterar os dados para garantir consistência do cálculo de horas.
 *
 * DELETE /api/events/[id]/staff/[memberId]
 *
 * Remove um membro da equipe. Impede a exclusão se já tiver feito check-in.
 */

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, memberId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const current = await prisma.staffMember.findUnique({ where: { id: memberId } })
    if (!current) {
      return NextResponse.json({ error: 'Membro da equipe não encontrado' }, { status: 404 })
    }
    if (current.checkedIn) {
      return NextResponse.json(
        { error: 'Não é possível editar os dados de um membro que já realizou check-in' },
        { status: 409 }
      )
    }

    const body = await request.json()
    const data: { name?: string; role?: string; hourlyRate?: number; hoursWorked?: number } = {}
    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
    if (typeof body.role === 'string' && body.role.trim()) data.role = body.role.trim()
    if (typeof body.hourlyRate === 'number' && body.hourlyRate >= 0) data.hourlyRate = body.hourlyRate
    if (typeof body.hoursWorked === 'number' && body.hoursWorked >= 0) data.hoursWorked = body.hoursWorked

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo válido para atualizar' }, { status: 400 })
    }

    const updated = await prisma.staffMember.update({ where: { id: memberId }, data })

    await recordAudit({
      eventId: id,
      model: 'StaffMember',
      modelId: memberId,
      action: 'update',
      changedBy: auth.userId,
      changes: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, [(current as any)[k], v]])
      ),
    })

    return NextResponse.json(serializeStaff(updated))
  } catch {
    return NextResponse.json({ error: 'Falha ao atualizar membro da equipe' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, memberId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const member = await prisma.staffMember.findUnique({ where: { id: memberId } })
    if (!member) {
      return NextResponse.json({ error: 'Membro da equipe não encontrado' }, { status: 404 })
    }
    if (member.checkedIn) {
      return NextResponse.json(
        { error: 'Não é possível excluir um membro que já realizou check-in' },
        { status: 409 }
      )
    }

    await prisma.staffMember.delete({ where: { id: memberId } })

    await recordAudit({
      eventId: id,
      model: 'StaffMember',
      modelId: memberId,
      action: 'delete',
      changedBy: auth.userId,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir membro da equipe' }, { status: 500 })
  }
}
