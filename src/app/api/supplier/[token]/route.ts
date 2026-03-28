import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
    return NextResponse.json({
      ...token,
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
    const token = await prisma.supplierToken.update({
      where: { token: tokenValue },
      data: {
        status: 'SUBMITTED',
        proposalUrl: body.proposalUrl,
        nfeUrl: body.nfeUrl,
        pixKey: body.pixKey,
        submittedAt: new Date(),
      },
    })
    return NextResponse.json(token)
  } catch (error) {
    return NextResponse.json({ error: 'Falha ao enviar dados do fornecedor' }, { status: 500 })
  }
}
