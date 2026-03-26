import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

export async function GET() {
  const auth = await requireAdmin()
  if ('response' in auth) return auth.response

  const events = await prisma.event.findMany({
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { id: true, name: true, email: true } } },
  })

  return NextResponse.json(
    events.map((e) => ({
      ...e,
      budgetCeiling: e.budgetCeiling.toNumber(),
    }))
  )
}
