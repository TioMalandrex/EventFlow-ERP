import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { sendSupplierTokenEmail } from '@/lib/email'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  const auth = await getUserId()
  if ('response' in auth) return auth.response
  const { id, costId } = await params
  const owned = await getOwnedEvent(id, auth.userId)
  if ('response' in owned) return owned.response

  try {
    const token = await prisma.supplierToken.findFirst({
      where: { eventId: id, costId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        token: true,
        vendorName: true,
        vendorEmail: true,
        status: true,
        proposalUrl: true,
        nfeUrl: true,
        pixKey: true,
        submittedAt: true,
        createdAt: true,
      },
    })

    if (!token) {
      return NextResponse.json({ error: 'Token do fornecedor não encontrado' }, { status: 404 })
    }

    return NextResponse.json(token)
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar dados do fornecedor' }, { status: 500 })
  }
}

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
    const hasVendorNameInput = body.vendorName !== undefined
    const vendorName =
      typeof body.vendorName === 'string' ? body.vendorName.trim() : undefined
    const vendorEmail =
      typeof body.vendorEmail === 'string' ? body.vendorEmail.trim() : undefined

    const existingToken = await prisma.supplierToken.findFirst({
      where: { eventId: id, costId },
      orderBy: { createdAt: 'desc' },
    })

    const persistedVendorName = hasVendorNameInput ? vendorName : existingToken?.vendorName
    if (!persistedVendorName) {
      return NextResponse.json({ error: 'Nome do fornecedor é obrigatório' }, { status: 400 })
    }

    const token = existingToken
      ? await prisma.supplierToken.update({
          where: { id: existingToken.id },
          data: {
            ...(hasVendorNameInput && { vendorName: persistedVendorName }),
            ...(body.vendorEmail !== undefined && { vendorEmail: vendorEmail || null }),
          },
        })
      : await prisma.supplierToken.create({
          data: {
            eventId: id,
            costId: costId,
            vendorName: persistedVendorName,
            vendorEmail: vendorEmail || null,
          },
        })

    // Fire-and-forget: send email to supplier (Gap 5.12)
    if (vendorEmail) {
      sendSupplierTokenEmail({
        vendorName: token.vendorName,
        vendorEmail,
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
