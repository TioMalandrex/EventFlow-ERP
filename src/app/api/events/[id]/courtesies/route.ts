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
    const quotas = await prisma.courtesyQuota.findMany({
      where: { eventId: id },
      include: { courtesies: true },
    })
    return NextResponse.json(quotas.map(q => ({
      ...q,
      overheadPerHead: q.overheadPerHead.toNumber(),
      courtesies: q.courtesies.map(c => ({ ...c, overhead: c.overhead.toNumber() })),
    })))
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar cortesias' }, { status: 500 })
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

    if (body.type === 'quota') {
      const quota = await prisma.courtesyQuota.create({
        data: { eventId: id, name: body.name, totalSlots: body.totalSlots, overheadPerHead: body.overheadPerHead },
        include: { courtesies: true },
      })
      return NextResponse.json({ ...quota, overheadPerHead: quota.overheadPerHead.toNumber(), courtesies: [] })
    } else {
      const result = await prisma.$transaction(async (tx) => {
        const courtesy = await tx.courtesy.create({
          data: { quotaId: body.quotaId, name: body.name, overhead: body.overhead },
        })
        await tx.courtesyQuota.update({
          where: { id: body.quotaId },
          data: { usedSlots: { increment: 1 } },
        })
        return courtesy
      })
      return NextResponse.json({ ...result, overhead: result.overhead.toNumber() })
    }
  } catch {
    return NextResponse.json({ error: 'Falha ao criar cortesia' }, { status: 500 })
  }
}

