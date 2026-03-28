import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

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
    const assets = await prisma.asset.findMany({ where: { eventId: id } })
    return NextResponse.json(assets)
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar ativos' }, { status: 500 })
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

    if (body.action === 'checkout') {
      const asset = await prisma.asset.update({
        where: { id: body.id },
        data: { checkedOut: true, assignedTo: body.assignedTo, checkOutAt: new Date() },
      })
      return NextResponse.json(asset)
    }

    if (body.action === 'checkin') {
      const asset = await prisma.asset.update({
        where: { id: body.id },
        data: { checkedOut: false, checkInAt: new Date() },
      })
      return NextResponse.json(asset)
    }

    const asset = await prisma.asset.create({
      data: { eventId: id, name: body.name, category: body.category },
    })
    return NextResponse.json(asset)
  } catch {
    return NextResponse.json({ error: 'Falha ao gerenciar ativos' }, { status: 500 })
  }
}

