import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, costId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const body = await request.json()
    const token = await prisma.supplierToken.create({
      data: {
        eventId: id,
        costId: costId,
        vendorName: body.vendorName,
        vendorEmail: body.vendorEmail,
      },
    })
    return NextResponse.json(token)
  } catch {
    return NextResponse.json({ error: 'Falha ao criar token do fornecedor' }, { status: 500 })
  }
}

