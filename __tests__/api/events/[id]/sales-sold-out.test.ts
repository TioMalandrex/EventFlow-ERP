/**
 * Tests for Gap 5.10 — auto SOLD_OUT status when lot fills up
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

import { POST } from '@/app/api/events/[id]/sales/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function postReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/events/[id]/sales – auto SOLD_OUT', () => {
  it('marks lot as SOLD_OUT when sold reaches quantity', async () => {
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

    const lotUpdateMock = jest.fn()
      .mockResolvedValueOnce({ id: 'lot-1', sold: 100, status: 'ACTIVE', quantity: 100 }) // after sold increment
      .mockResolvedValueOnce({ id: 'lot-1', sold: 100, status: 'SOLD_OUT', quantity: 100 }) // after status update

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create.mockResolvedValueOnce(saleRecord)
      return fn({
        sale: { create: mockPrisma.sale.create },
        lot: { update: lotUpdateMock },
      })
    })

    const res = await POST(
      postReq({ lotId: 'lot-1', quantity: 10, grossValue: 1000, platformFee: 50, netValue: 950 }),
      rp,
    )

    expect(res.status).toBe(200)
    // Should have been called twice: once to increment sold, once to set SOLD_OUT
    expect(lotUpdateMock).toHaveBeenCalledTimes(2)
    expect(lotUpdateMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { status: 'SOLD_OUT' } })
    )
  })

  it('does NOT mark lot as SOLD_OUT when sold < quantity', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    const saleRecord = {
      id: 'sale-2',
      lotId: 'lot-1',
      quantity: 5,
      grossValue: d(500),
      platformFee: d(25),
      netValue: d(475),
      source: 'MANUAL',
      importedAt: new Date(),
    }

    const lotUpdateMock = jest.fn()
      .mockResolvedValueOnce({ id: 'lot-1', sold: 50, status: 'ACTIVE', quantity: 100 }) // sold < quantity

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create.mockResolvedValueOnce(saleRecord)
      return fn({
        sale: { create: mockPrisma.sale.create },
        lot: { update: lotUpdateMock },
      })
    })

    const res = await POST(
      postReq({ lotId: 'lot-1', quantity: 5, grossValue: 500, platformFee: 25, netValue: 475 }),
      rp,
    )

    expect(res.status).toBe(200)
    // Only one lot update (sold increment), no SOLD_OUT
    expect(lotUpdateMock).toHaveBeenCalledTimes(1)
    expect(lotUpdateMock).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'SOLD_OUT' } })
    )
  })
})
