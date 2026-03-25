import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  try {
    const { id, costId } = await params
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
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create supplier token' }, { status: 500 })
  }
}
