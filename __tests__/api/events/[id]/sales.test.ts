/**
 * Tests for GET/POST /api/events/[id]/sales
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockTransaction = jest.fn()
const mockPrisma = {
  sector: { findMany: jest.fn() },
  sale: { create: jest.fn() },
  lot: { update: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/sales/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function postReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('GET /api/events/[id]/sales', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns sectors with lots and sales', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.sector.findMany.mockResolvedValueOnce([
      {
        id: 'sec-1',
        name: 'Pista',
        lots: [
          {
            id: 'lot-1',
            name: 'Lote 1',
            price: d(100),
            quantity: 200,
            sold: 5,
            status: 'ACTIVE',
            order: 1,
            sales: [
              { id: 'sale-1', lotId: 'lot-1', quantity: 5, grossValue: d(500), platformFee: d(25), netValue: d(475), source: 'MANUAL', importedAt: new Date() },
            ],
          },
        ],
      },
    ])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].lots[0].sales[0].grossValue).toBe(500)
    expect(typeof body[0].lots[0].price).toBe('number')
  })
})

describe('POST /api/events/[id]/sales', () => {
  it('creates a sale and increments lot sold count', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    const saleRecord = {
      id: 'sale-new',
      lotId: 'lot-1',
      quantity: 10,
      grossValue: d(1000),
      platformFee: d(50),
      netValue: d(950),
      source: 'MANUAL',
      importedAt: new Date(),
    }

    // Simulate prisma.$transaction executing the callback
    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create.mockResolvedValueOnce(saleRecord)
      mockPrisma.lot.update.mockResolvedValueOnce({})
      return fn({
        sale: { create: mockPrisma.sale.create },
        lot: { update: mockPrisma.lot.update },
      })
    })

    const res = await POST(
      postReq({ lotId: 'lot-1', quantity: 10, grossValue: 1000, platformFee: 50, netValue: 950, source: 'MANUAL' }),
      rp,
    )

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.quantity).toBe(10)
    expect(body.grossValue).toBe(1000)
  })

  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await POST(postReq({}), rp)
    expect(res.status).toBe(401)
  })
})
