import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json()
    const { rows } = body

    // rows: Array of { lotId, quantity, grossValue, platformFee, netValue }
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
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao importar vendas' }, { status: 500 })
  }
}
