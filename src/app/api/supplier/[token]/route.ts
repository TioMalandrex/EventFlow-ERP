import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const token = await prisma.supplierToken.findUnique({
      where: { token: params.token },
      include: { event: true },
    })
    if (!token) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })
    return NextResponse.json({
      ...token,
      event: {
        ...token.event,
        budgetCeiling: token.event.budgetCeiling.toNumber(),
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to validate token' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const body = await request.json()
    const token = await prisma.supplierToken.update({
      where: { token: params.token },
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
    return NextResponse.json({ error: 'Failed to submit supplier data' }, { status: 500 })
  }
}
