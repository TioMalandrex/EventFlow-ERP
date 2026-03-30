import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { sendSupplierTokenEmail } from '@/lib/email'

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
    const existingToken = await prisma.supplierToken.findFirst({
      where: { eventId: id, costId },
      orderBy: { createdAt: 'desc' },
    })

    const token = existingToken
      ? await prisma.supplierToken.update({
          where: { id: existingToken.id },
          data: {
            ...(body.vendorName !== undefined && { vendorName: body.vendorName }),
            ...(body.vendorEmail !== undefined && { vendorEmail: body.vendorEmail }),
          },
        })
      : await prisma.supplierToken.create({
          data: {
            eventId: id,
            costId: costId,
            vendorName: body.vendorName,
            vendorEmail: body.vendorEmail,
          },
        })

    // Fire-and-forget: send email to supplier (Gap 5.12)
    if (body.vendorEmail) {
      sendSupplierTokenEmail({
        vendorName: token.vendorName,
        vendorEmail: body.vendorEmail,
        token: token.token,
        eventName: (owned as any).event?.name ?? '',
      }).catch(() => {
        // Email failure never breaks the main operation
      })
    }

    return NextResponse.json(token)
  } catch {
    return NextResponse.json({ error: 'Falha ao criar token do fornecedor' }, { status: 500 })
  }
}
