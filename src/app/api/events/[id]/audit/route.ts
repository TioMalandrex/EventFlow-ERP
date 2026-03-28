import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

/**
 * GET /api/events/[id]/audit
 *
 * Retorna o histórico de alterações (audit trail) do evento.
 * Suporta paginação via `?page=1&limit=50`.
 */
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
    const searchParams = request.nextUrl?.searchParams
    const page = Math.max(1, parseInt(searchParams?.get('page') ?? '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams?.get('limit') ?? '50')))
    const skip = (page - 1) * limit

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where: { eventId: id } }),
      prisma.auditLog.findMany({
        where: { eventId: id },
        orderBy: { changedAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar histórico de alterações' }, { status: 500 })
  }
}
