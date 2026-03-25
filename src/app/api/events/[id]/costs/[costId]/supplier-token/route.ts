import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; costId: string } }
) {
  try {
    const body = await request.json()
    const token = await prisma.supplierToken.create({
      data: {
        eventId: params.id,
        costId: params.costId,
        vendorName: body.vendorName,
        vendorEmail: body.vendorEmail,
      },
    })
    return NextResponse.json(token)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create supplier token' }, { status: 500 })
  }
}
