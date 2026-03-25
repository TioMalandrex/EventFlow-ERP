import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

function serializeStaff(member: any) {
  return {
    ...member,
    hourlyRate: member.hourlyRate.toNumber(),
    hoursWorked: member.hoursWorked ? member.hoursWorked.toNumber() : null,
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const staff = await prisma.staffMember.findMany({ where: { eventId: id } })
    return NextResponse.json(staff.map(serializeStaff))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar equipe' }, { status: 500 })
  }
}

export async function POST(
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

    if (body.action === 'checkin') {
      const member = await prisma.staffMember.update({
        where: { id: body.id },
        data: { checkedIn: true, checkInAt: new Date() },
      })
      return NextResponse.json(serializeStaff(member))
    }

    if (body.action === 'checkout') {
      const member = await prisma.staffMember.findUnique({ where: { id: body.id } })
      if (!member) return NextResponse.json({ error: 'Membro não encontrado' }, { status: 404 })
      const checkIn = member.checkInAt || new Date()
      const checkOut = new Date()
      const hours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60)
      const updated = await prisma.staffMember.update({
        where: { id: body.id },
        data: { checkedIn: false, checkOutAt: checkOut, hoursWorked: hours },
      })
      return NextResponse.json(serializeStaff(updated))
    }

    const member = await prisma.staffMember.create({
      data: { eventId: id, name: body.name, role: body.role, hourlyRate: body.hourlyRate },
    })
    return NextResponse.json(serializeStaff(member))
  } catch {
    return NextResponse.json({ error: 'Falha ao gerenciar equipe' }, { status: 500 })
  }
}

