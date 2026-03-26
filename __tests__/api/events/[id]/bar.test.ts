/**
 * Tests for GET/POST /api/events/[id]/bar
 * Covers: list items, create item, update_sold action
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

import { GET, POST } from '@/app/api/events/[id]/bar/route'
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

describe('GET /api/events/[id]/bar', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns bar items with serialized Decimals', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.barItem.findMany.mockResolvedValueOnce([mockItem(), mockItem({ id: 'bar-2', name: 'Água' })])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(typeof body[0].purchasedCost).toBe('number')
    expect(body[0].purchasedCost).toBe(500)
  })
})

describe('POST /api/events/[id]/bar – create item', () => {
  it('creates a bar item', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.barItem.create.mockResolvedValueOnce(mockItem())

    const res = await POST(makeReq({ name: 'Cerveja', purchasedQty: 100, purchasedCost: 500 }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Cerveja')
    expect(body.purchasedCost).toBe(500)
  })
})

describe('POST /api/events/[id]/bar – update_sold', () => {
  it('updates sold quantities', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.barItem.update.mockResolvedValueOnce(
      mockItem({ soldQty: 80, soldRevenue: d(800) })
    )

    const res = await POST(makeReq({ action: 'update_sold', id: 'bar-1', soldQty: 80, soldRevenue: 800 }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.soldQty).toBe(80)
    expect(body.soldRevenue).toBe(800)
    expect(mockPrisma.barItem.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'bar-1' }, data: { soldQty: 80, soldRevenue: 800 } })
    )
  })
})
