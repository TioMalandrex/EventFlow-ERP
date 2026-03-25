import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
  try {
    const { id } = await params
    const staff = await prisma.staffMember.findMany({
      where: { eventId: id },
    })
    return NextResponse.json(staff.map(serializeStaff))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch staff' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (body.action === 'checkin') {
      const member = await prisma.staffMember.update({
        where: { id: body.id },
        data: {
          checkedIn: true,
          checkInAt: new Date(),
        },
      })
      return NextResponse.json(serializeStaff(member))
    }

    if (body.action === 'checkout') {
      const member = await prisma.staffMember.findUnique({ where: { id: body.id } })
      if (!member) return NextResponse.json({ error: 'Member not found' }, { status: 404 })
      
      const checkIn = member.checkInAt || new Date()
      const checkOut = new Date()
      const hours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60)
      
      const updated = await prisma.staffMember.update({
        where: { id: body.id },
        data: {
          checkedIn: false,
          checkOutAt: checkOut,
          hoursWorked: hours,
        },
      })
      return NextResponse.json(serializeStaff(updated))
    }

    const member = await prisma.staffMember.create({
      data: {
        eventId: id,
        name: body.name,
        role: body.role,
        hourlyRate: body.hourlyRate,
      },
    })
    return NextResponse.json(serializeStaff(member))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to manage staff' }, { status: 500 })
  }
}
