import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const assets = await prisma.asset.findMany({
      where: { eventId: id },
    })
    return NextResponse.json(assets)
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao buscar ativos' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (body.action === 'checkout') {
      const asset = await prisma.asset.update({
        where: { id: body.id },
        data: {
          checkedOut: true,
          assignedTo: body.assignedTo,
          checkOutAt: new Date(),
        },
      })
      return NextResponse.json(asset)
    }

    if (body.action === 'checkin') {
      const asset = await prisma.asset.update({
        where: { id: body.id },
        data: {
          checkedOut: false,
          checkInAt: new Date(),
        },
      })
      return NextResponse.json(asset)
    }

    const asset = await prisma.asset.create({
      data: {
        eventId: id,
        name: body.name,
        category: body.category,
      },
    })
    return NextResponse.json(asset)
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao gerenciar ativos' }, { status: 500 })
  }
}
