import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId, getOwnedEvent } from '@/lib/api-auth'
import { sendSupplierTokenEmail } from '@/lib/email'
import {
  SHARED_SUPPLIER_FRIENDLY_NAME,
  SHARED_SUPPLIER_LINK_VENDOR,
} from '@/lib/supplier-link'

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
    const tokens = await prisma.supplierToken.findMany({
      where: {
        eventId: id,
        costId,
        vendorName: { not: SHARED_SUPPLIER_LINK_VENDOR },
      },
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
    return NextResponse.json(tokens)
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
    const vendorName = typeof body.vendorName === 'string' ? body.vendorName.trim() : undefined
    const vendorEmail =
      typeof body.vendorEmail === 'string' ? body.vendorEmail.trim() : undefined

    const sharedToken = await prisma.supplierToken.findFirst({
      where: { eventId: id, costId, vendorName: SHARED_SUPPLIER_LINK_VENDOR },
      orderBy: { createdAt: 'desc' },
    })

    const token = sharedToken
      ? sharedToken
      : await prisma.supplierToken.create({
          data: {
            eventId: id,
            costId,
            vendorName: SHARED_SUPPLIER_LINK_VENDOR,
            vendorEmail: vendorEmail || null,
          },
        })

    // Fire-and-forget: send email to supplier (Gap 5.12)
    if (vendorEmail) {
      sendSupplierTokenEmail({
        vendorName: vendorName || SHARED_SUPPLIER_FRIENDLY_NAME,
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

export async function PATCH(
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
    const supplierTokenId = typeof body.supplierTokenId === 'string' ? body.supplierTokenId : ''
    if (!supplierTokenId) {
      return NextResponse.json({ error: 'Identificador da proposta é obrigatório' }, { status: 400 })
    }

    const existing = await prisma.supplierToken.findFirst({
      where: { id: supplierTokenId, eventId: id, costId },
      select: { id: true },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Proposta não encontrada' }, { status: 404 })
    }

    const vendorName = typeof body.vendorName === 'string' ? body.vendorName.trim() : undefined
    if (body.vendorName !== undefined && !vendorName) {
      return NextResponse.json({ error: 'Nome do fornecedor é obrigatório' }, { status: 400 })
    }

    const vendorEmail = typeof body.vendorEmail === 'string' ? body.vendorEmail.trim() : undefined
    const proposalUrl = typeof body.proposalUrl === 'string' ? body.proposalUrl.trim() : undefined
    const nfeUrl = typeof body.nfeUrl === 'string' ? body.nfeUrl.trim() : undefined
    const pixKey = typeof body.pixKey === 'string' ? body.pixKey.trim() : undefined

    const updated = await prisma.supplierToken.update({
      where: { id: supplierTokenId },
      data: {
        ...(body.vendorName !== undefined && { vendorName }),
        ...(body.vendorEmail !== undefined && { vendorEmail: vendorEmail || null }),
        ...(body.proposalUrl !== undefined && { proposalUrl: proposalUrl || null }),
        ...(body.nfeUrl !== undefined && { nfeUrl: nfeUrl || null }),
        ...(body.pixKey !== undefined && { pixKey: pixKey || null }),
      },
    })

    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Falha ao editar proposta do fornecedor' }, { status: 500 })
  }
}

export async function DELETE(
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
    const supplierTokenId = typeof body.supplierTokenId === 'string' ? body.supplierTokenId : ''
    if (!supplierTokenId) {
      return NextResponse.json({ error: 'Identificador da proposta é obrigatório' }, { status: 400 })
    }

    const existing = await prisma.supplierToken.findFirst({
      where: { id: supplierTokenId, eventId: id, costId },
      select: { id: true },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Proposta não encontrada' }, { status: 404 })
    }

    await prisma.supplierToken.delete({ where: { id: supplierTokenId } })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Falha ao excluir proposta do fornecedor' }, { status: 500 })
  }
}
