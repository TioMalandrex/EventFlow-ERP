import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

export async function GET() {
  const auth = await requireAdmin()
  if ('response' in auth) return auth.response

  const [totalUsers, totalEvents, statusCounts] = await Promise.all([
    prisma.user.count(),
    prisma.event.count(),
    prisma.event.groupBy({ by: ['status'], _count: { id: true } }),
  ])

  const eventsByStatus = Object.fromEntries(statusCounts.map((s) => [s.status, s._count.id]))

  return NextResponse.json({ totalUsers, totalEvents, eventsByStatus })
}
