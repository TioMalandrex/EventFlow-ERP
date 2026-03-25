import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quotas = await prisma.courtesyQuota.findMany({
      where: { eventId: params.id },
      include: { courtesies: true },
    })
    return NextResponse.json(quotas.map(q => ({
      ...q,
      overheadPerHead: q.overheadPerHead.toNumber(),
      courtesies: q.courtesies.map(c => ({
        ...c,
        overhead: c.overhead.toNumber(),
      })),
    })))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch courtesies' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()

    if (body.type === 'quota') {
      const quota = await prisma.courtesyQuota.create({
        data: {
          eventId: params.id,
          name: body.name,
          totalSlots: body.totalSlots,
          overheadPerHead: body.overheadPerHead,
        },
        include: { courtesies: true },
      })
      return NextResponse.json({
        ...quota,
        overheadPerHead: quota.overheadPerHead.toNumber(),
        courtesies: [],
      })
    } else {
      // Issue a courtesy
      const result = await prisma.$transaction(async (tx) => {
        const courtesy = await tx.courtesy.create({
          data: {
            quotaId: body.quotaId,
            name: body.name,
            overhead: body.overhead,
          },
        })
        await tx.courtesyQuota.update({
          where: { id: body.quotaId },
          data: { usedSlots: { increment: 1 } },
        })
        return courtesy
      })
      return NextResponse.json({ ...result, overhead: result.overhead.toNumber() })
    }
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create courtesy' }, { status: 500 })
  }
}
