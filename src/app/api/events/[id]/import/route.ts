import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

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
    const { rows } = body

    const results = await prisma.$transaction(async (tx) => {
      const created = []
      for (const row of rows) {
        const sale = await tx.sale.create({
          data: {
            lotId: row.lotId,
            quantity: row.quantity,
            grossValue: row.grossValue,
            platformFee: row.platformFee || 0,
            netValue: row.netValue,
            source: 'CSV_IMPORT',
          },
        })
        await tx.lot.update({
          where: { id: row.lotId },
          data: { sold: { increment: row.quantity } },
        })
        created.push(sale)
      }
      return created
    })

    return NextResponse.json({ imported: results.length })
  } catch {
    return NextResponse.json({ error: 'Falha ao importar vendas' }, { status: 500 })
  }
}

