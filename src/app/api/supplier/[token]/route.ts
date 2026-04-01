import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  SHARED_SUPPLIER_FRIENDLY_NAME,
  SHARED_SUPPLIER_LINK_VENDOR,
} from '@/lib/supplier-link'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token: tokenValue } = await params
    const token = await prisma.supplierToken.findUnique({
      where: { token: tokenValue },
      include: { event: true },
    })
    if (!token) return NextResponse.json({ error: 'Token inválido' }, { status: 404 })
    const displayVendorName =
      token.vendorName === SHARED_SUPPLIER_LINK_VENDOR
        ? SHARED_SUPPLIER_FRIENDLY_NAME
        : token.vendorName
    return NextResponse.json({
      ...token,
      vendorName: displayVendorName,
      event: {
        ...token.event,
        budgetCeiling: token.event.budgetCeiling.toNumber(),
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao validar token' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token: tokenValue } = await params
    const body = await request.json()
    const baseToken = await prisma.supplierToken.findUnique({
      where: { token: tokenValue },
      select: { eventId: true, costId: true },
    })
    if (!baseToken) return NextResponse.json({ error: 'Token inválido' }, { status: 404 })

    const vendorName = typeof body.vendorName === 'string' ? body.vendorName.trim() : ''
    if (!vendorName) {
      return NextResponse.json({ error: 'Nome do fornecedor é obrigatório' }, { status: 400 })
    }

    const proposal = await prisma.supplierToken.create({
      data: {
        eventId: baseToken.eventId,
        costId: baseToken.costId,
        vendorName,
        vendorEmail: typeof body.vendorEmail === 'string' ? body.vendorEmail.trim() || null : null,
        status: 'SUBMITTED',
        proposalUrl: typeof body.proposalUrl === 'string' ? body.proposalUrl.trim() || null : null,
        nfeUrl: typeof body.nfeUrl === 'string' ? body.nfeUrl.trim() || null : null,
        pixKey: typeof body.pixKey === 'string' ? body.pixKey.trim() || null : null,
        submittedAt: new Date(),
      },
    })
    return NextResponse.json(proposal)
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao enviar dados do fornecedor' }, { status: 500 })
  }
}
