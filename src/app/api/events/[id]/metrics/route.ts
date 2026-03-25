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
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        sectors: {
          include: {
            lots: {
              include: { sales: true },
            },
          },
        },
        costs: true,
        courtesyQuotas: {
          include: { courtesies: true },
        },
        barItems: true,
        staffMembers: true,
      },
    })

    if (!event) return NextResponse.json({ error: 'Evento não encontrado' }, { status: 404 })

    // Revenue calculations
    let totalTicketsSold = 0
    let totalGrossRevenue = 0
    let totalNetRevenue = 0
    let totalCapacity = 0

    for (const sector of event.sectors) {
      for (const lot of sector.lots) {
        totalCapacity += lot.quantity
        totalTicketsSold += lot.sold
        for (const sale of lot.sales) {
          totalGrossRevenue += sale.grossValue.toNumber()
          totalNetRevenue += sale.netValue.toNumber()
        }
      }
    }

    // Cost calculations
    let totalForecastCosts = 0
    let totalProvisionedCosts = 0
    let totalPaidCosts = 0

    for (const cost of event.costs) {
      totalForecastCosts += cost.forecast.toNumber()
      if (cost.provisioned) totalProvisionedCosts += cost.provisioned.toNumber()
      if (cost.paid) totalPaidCosts += cost.paid.toNumber()
    }

    // Courtesy calculations
    let totalCourtesies = 0
    let totalCourtesyOverhead = 0

    for (const quota of event.courtesyQuotas) {
      totalCourtesies += quota.usedSlots
      for (const courtesy of quota.courtesies) {
        totalCourtesyOverhead += courtesy.overhead.toNumber()
      }
    }

    // Bar calculations
    let barRevenue = 0
    let barCost = 0

    for (const item of event.barItems) {
      barRevenue += item.soldRevenue.toNumber()
      barCost += item.purchasedCost.toNumber()
    }

    // Staff calculations
    let staffCost = 0
    for (const member of event.staffMembers) {
      const hours = member.hoursWorked ? member.hoursWorked.toNumber() : 0
      staffCost += hours * member.hourlyRate.toNumber()
    }

    const grossMargin = totalGrossRevenue - totalForecastCosts
    const netMargin = totalNetRevenue - totalForecastCosts
    const occupancyRate = totalCapacity > 0 ? (totalTicketsSold / totalCapacity) * 100 : 0
    const breakEvenTickets = totalCapacity > 0 && totalGrossRevenue > 0
      ? Math.ceil(totalForecastCosts / (totalGrossRevenue / Math.max(totalTicketsSold, 1)))
      : 0

    return NextResponse.json({
      revenue: {
        gross: totalGrossRevenue,
        net: totalNetRevenue,
        ticketsSold: totalTicketsSold,
        capacity: totalCapacity,
        occupancyRate,
      },
      costs: {
        forecast: totalForecastCosts,
        provisioned: totalProvisionedCosts,
        paid: totalPaidCosts,
      },
      courtesies: {
        total: totalCourtesies,
        overhead: totalCourtesyOverhead,
      },
      bar: {
        revenue: barRevenue,
        cost: barCost,
        margin: barRevenue - barCost,
      },
      staff: {
        cost: staffCost,
        count: event.staffMembers.length,
      },
      summary: {
        grossMargin,
        netMargin,
        breakEvenTickets,
        budgetCeiling: event.budgetCeiling.toNumber(),
        budgetUsed: totalForecastCosts,
        budgetRemaining: event.budgetCeiling.toNumber() - totalForecastCosts,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Falha ao calcular métricas' }, { status: 500 })
  }
}


    if (!event) return NextResponse.json({ error: 'Evento não encontrado' }, { status: 404 })

    // Revenue calculations
    let totalTicketsSold = 0
    let totalGrossRevenue = 0
    let totalNetRevenue = 0
    let totalCapacity = 0

    for (const sector of event.sectors) {
      for (const lot of sector.lots) {
        totalCapacity += lot.quantity
        totalTicketsSold += lot.sold
        for (const sale of lot.sales) {
          totalGrossRevenue += sale.grossValue.toNumber()
          totalNetRevenue += sale.netValue.toNumber()
        }
      }
    }

    // Cost calculations
    let totalForecastCosts = 0
    let totalProvisionedCosts = 0
    let totalPaidCosts = 0

    for (const cost of event.costs) {
      totalForecastCosts += cost.forecast.toNumber()
      if (cost.provisioned) totalProvisionedCosts += cost.provisioned.toNumber()
      if (cost.paid) totalPaidCosts += cost.paid.toNumber()
    }

    // Courtesy calculations
    let totalCourtesies = 0
    let totalCourtesyOverhead = 0

    for (const quota of event.courtesyQuotas) {
      totalCourtesies += quota.usedSlots
      for (const courtesy of quota.courtesies) {
        totalCourtesyOverhead += courtesy.overhead.toNumber()
      }
    }

    // Bar calculations
    let barRevenue = 0
    let barCost = 0

    for (const item of event.barItems) {
      barRevenue += item.soldRevenue.toNumber()
      barCost += item.purchasedCost.toNumber()
    }

    // Staff calculations
    let staffCost = 0
    for (const member of event.staffMembers) {
      const hours = member.hoursWorked ? member.hoursWorked.toNumber() : 0
      staffCost += hours * member.hourlyRate.toNumber()
    }

    const grossMargin = totalGrossRevenue - totalForecastCosts
    const netMargin = totalNetRevenue - totalForecastCosts
    const occupancyRate = totalCapacity > 0 ? (totalTicketsSold / totalCapacity) * 100 : 0
    const breakEvenTickets = totalCapacity > 0 && totalGrossRevenue > 0
      ? Math.ceil(totalForecastCosts / (totalGrossRevenue / Math.max(totalTicketsSold, 1)))
      : 0

    return NextResponse.json({
      revenue: {
        gross: totalGrossRevenue,
        net: totalNetRevenue,
        ticketsSold: totalTicketsSold,
        capacity: totalCapacity,
        occupancyRate,
      },
      costs: {
        forecast: totalForecastCosts,
        provisioned: totalProvisionedCosts,
        paid: totalPaidCosts,
      },
      courtesies: {
        total: totalCourtesies,
        overhead: totalCourtesyOverhead,
      },
      bar: {
        revenue: barRevenue,
        cost: barCost,
        margin: barRevenue - barCost,
      },
      staff: {
        cost: staffCost,
        count: event.staffMembers.length,
      },
      summary: {
        grossMargin,
        netMargin,
        breakEvenTickets,
        budgetCeiling: event.budgetCeiling.toNumber(),
        budgetUsed: totalForecastCosts,
        budgetRemaining: event.budgetCeiling.toNumber() - totalForecastCosts,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao calcular métricas' }, { status: 500 })
  }
}
