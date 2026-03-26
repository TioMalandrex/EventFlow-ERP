import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

/**
 * GET /api/events/[id]/cashflow/summary
 *
 * Retorna um resumo consolidado do fluxo de caixa do evento:
 *   - Total de entradas (INFLOW) — pagas e previstas
 *   - Total de saídas (OUTFLOW) — pagas e previstas
 *   - Saldo líquido (totalInflow − totalOutflow)
 *   - Saldo realizado (entradas pagas − saídas pagas)
 *   - Breakdown por mês (YYYY-MM)
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const entries = await prisma.cashFlowEntry.findMany({
      where: { eventId: id },
      orderBy: { dueDate: 'asc' },
    })

    let totalInflow = 0
    let totalOutflow = 0
    let realizedInflow = 0
    let realizedOutflow = 0

    const byMonth: Record<string, { inflow: number; outflow: number; balance: number }> = {}

    for (const entry of entries) {
      const amount = entry.amount.toNumber()
      const monthKey = entry.dueDate.toISOString().slice(0, 7) // YYYY-MM

      if (!byMonth[monthKey]) {
        byMonth[monthKey] = { inflow: 0, outflow: 0, balance: 0 }
      }

      if (entry.type === 'INFLOW') {
        totalInflow += amount
        byMonth[monthKey].inflow += amount
        if (entry.isPaid) realizedInflow += amount
      } else {
        totalOutflow += amount
        byMonth[monthKey].outflow += amount
        if (entry.isPaid) realizedOutflow += amount
      }

      byMonth[monthKey].balance = byMonth[monthKey].inflow - byMonth[monthKey].outflow
    }

    return NextResponse.json({
      totalInflow,
      totalOutflow,
      netBalance: totalInflow - totalOutflow,
      realizedInflow,
      realizedOutflow,
      realizedBalance: realizedInflow - realizedOutflow,
      byMonth,
    })
  } catch {
    return NextResponse.json({ error: 'Falha ao calcular resumo do fluxo de caixa' }, { status: 500 })
  }
}
