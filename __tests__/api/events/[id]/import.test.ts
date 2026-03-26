/**
 * Tests for POST /api/events/[id]/import
 * Covers: bulk CSV import (creates multiple sales, increments lot sold counts)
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
  sale: { create: jest.fn() },
  lot: { update: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { POST } from '@/app/api/events/[id]/import/route'
import { NextRequest } from 'next/server'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function makeReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const importRows = [
  { lotId: 'lot-1', quantity: 50, grossValue: 5000, platformFee: 250, netValue: 4750 },
  { lotId: 'lot-2', quantity: 30, grossValue: 2400, platformFee: 120, netValue: 2280 },
]

describe('POST /api/events/[id]/import', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await POST(makeReq({ rows: [] }), rp)
    expect(res.status).toBe(401)
  })

  it('imports multiple rows via transaction', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    // Simulate the $transaction executing the callback
    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      const fakeSales: unknown[] = []
      mockPrisma.sale.create
        .mockResolvedValueOnce({ id: 's1' })
        .mockResolvedValueOnce({ id: 's2' })
      mockPrisma.lot.update.mockResolvedValue({})
      return fn({
        sale: { create: mockPrisma.sale.create },
        lot: { update: mockPrisma.lot.update },
      })
    })

    const res = await POST(makeReq({ rows: importRows }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.imported).toBe(2)
  })

  it('marks sales as CSV_IMPORT source', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create
        .mockResolvedValueOnce({ id: 's1' })
        .mockResolvedValueOnce({ id: 's2' })
      mockPrisma.lot.update.mockResolvedValue({})
      return fn({
        sale: { create: mockPrisma.sale.create },
        lot: { update: mockPrisma.lot.update },
      })
    })

    await POST(makeReq({ rows: importRows }), rp)

    // Each sale.create call must have source: 'CSV_IMPORT'
    expect(mockPrisma.sale.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ source: 'CSV_IMPORT' }) })
    )
  })
})
