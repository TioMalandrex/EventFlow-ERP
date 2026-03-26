/**
 * Tests for DELETE /api/events/[id]/sales/[saleId]  (Gap 5.9)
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
  sale: { findUnique: jest.fn(), delete: jest.fn() },
  lot: { update: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { DELETE } from '@/app/api/events/[id]/sales/[saleId]/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', saleId: 'sale-1', ...extra }),
})

function mockSale() {
  return {
    id: 'sale-1',
    lotId: 'lot-1',
    quantity: 5,
    grossValue: d(500),
    platformFee: d(25),
    netValue: d(475),
    source: 'MANUAL',
    importedAt: new Date(),
  }
}

describe('DELETE /api/events/[id]/sales/[saleId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('cancels sale and decrements lot.sold', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.findUnique.mockResolvedValueOnce(mockSale())
      mockPrisma.sale.delete.mockResolvedValueOnce({})
      mockPrisma.lot.update.mockResolvedValueOnce({
        id: 'lot-1',
        sold: 15,
        status: 'ACTIVE',
        quantity: 100,
      })
      return fn({
        sale: { findUnique: mockPrisma.sale.findUnique, delete: mockPrisma.sale.delete },
        lot: { update: mockPrisma.lot.update },
      })
    })

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })

  it('reactivates SOLD_OUT lot when sale is cancelled', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    const lotUpdateMock = jest.fn()
      .mockResolvedValueOnce({ id: 'lot-1', sold: 100, status: 'SOLD_OUT', quantity: 100 })
      .mockResolvedValueOnce({ id: 'lot-1', sold: 95, status: 'ACTIVE', quantity: 100 })

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.findUnique.mockResolvedValueOnce(mockSale())
      mockPrisma.sale.delete.mockResolvedValueOnce({})
      return fn({
        sale: { findUnique: mockPrisma.sale.findUnique, delete: mockPrisma.sale.delete },
        lot: { update: lotUpdateMock },
      })
    })

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    // Second lot.update call should set status to ACTIVE
    expect(lotUpdateMock).toHaveBeenCalledTimes(2)
    expect(lotUpdateMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { status: 'ACTIVE' } })
    )
  })

  it('returns 404 when sale does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.findUnique.mockResolvedValueOnce(null) // not found
      return fn({
        sale: { findUnique: mockPrisma.sale.findUnique, delete: mockPrisma.sale.delete },
        lot: { update: mockPrisma.lot.update },
      })
    })

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(404)
  })
})
