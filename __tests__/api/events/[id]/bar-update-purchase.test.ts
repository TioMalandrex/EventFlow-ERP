/**
 * Tests for POST /api/events/[id]/bar – update_purchase action  (Gap 5.8)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  barItem: { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { POST } from '@/app/api/events/[id]/bar/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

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

function mockItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'bar-1',
    eventId: 'event-1',
    name: 'Cerveja',
    purchasedQty: 100,
    purchasedCost: d(500),
    soldQty: 0,
    soldRevenue: d(0),
    ...overrides,
  }
}

describe('POST /api/events/[id]/bar – update_purchase', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await POST(makeReq({ action: 'update_purchase', id: 'bar-1', purchasedQty: 120, purchasedCost: 600 }), rp)
    expect(res.status).toBe(401)
  })

  it('updates purchased quantity and cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.barItem.update.mockResolvedValueOnce(
      mockItem({ purchasedQty: 120, purchasedCost: d(600) })
    )

    const res = await POST(
      makeReq({ action: 'update_purchase', id: 'bar-1', purchasedQty: 120, purchasedCost: 600 }),
      rp
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.purchasedQty).toBe(120)
    expect(body.purchasedCost).toBe(600)
    expect(mockPrisma.barItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'bar-1' },
        data: { purchasedQty: 120, purchasedCost: 600 },
      })
    )
  })

  it('corrects purchase cost after renegotiation (lower price)', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.barItem.update.mockResolvedValueOnce(
      mockItem({ purchasedQty: 100, purchasedCost: d(420) }) // corrected from 500 to 420
    )

    const res = await POST(
      makeReq({ action: 'update_purchase', id: 'bar-1', purchasedQty: 100, purchasedCost: 420 }),
      rp
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.purchasedCost).toBe(420)
  })
})
