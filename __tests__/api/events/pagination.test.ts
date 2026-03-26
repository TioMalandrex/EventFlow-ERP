/**
 * Tests for Gap 5.4 — pagination on GET /api/events and GET /api/events/[id]/costs
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  event: { findMany: jest.fn(), create: jest.fn(), count: jest.fn() },
  cost: { findMany: jest.fn(), create: jest.fn(), count: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET as getEvents } from '@/app/api/events/route'
import { GET as getCosts } from '@/app/api/events/[id]/costs/route'
import { NextRequest } from 'next/server'
import { d } from '../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const OWNED = { event: { id: 'event-1' } }

function makeEvent(id = 'e1') {
  return {
    id, userId: 'user-1', name: 'Event', date: new Date(), venue: 'Venue',
    anchorCapacity: 500, status: 'SETUP', budgetCeiling: d(10000),
    createdAt: new Date(), updatedAt: new Date(),
  }
}

function makeCost(id = 'c1') {
  return {
    id, eventId: 'event-1', description: 'Sound', vendor: null,
    forecast: d(5000), provisioned: null, paid: null,
    status: 'FORECAST', dueDate: null, paymentDate: null,
    receiptUrl: null, categoryId: null, createdAt: new Date(), updatedAt: new Date(),
  }
}

const rp = { params: Promise.resolve({ id: 'event-1' }) }

describe('GET /api/events – pagination', () => {
  it('returns paginated data and metadata when limit is specified', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockPrisma.event.count.mockResolvedValueOnce(25)
    mockPrisma.event.findMany.mockResolvedValueOnce([makeEvent('e1'), makeEvent('e2')])

    const url = new URL('http://localhost/api/events?page=2&limit=10')
    const res = await getEvents(new NextRequest(url))
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.data).toHaveLength(2)
    expect(body.pagination).toBeDefined()
    expect(body.pagination.page).toBe(2)
    expect(body.pagination.limit).toBe(10)
    expect(body.pagination.total).toBe(25)
    expect(body.pagination.totalPages).toBe(3)

    expect(mockPrisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 })
    )
  })

  it('returns flat array (no pagination wrapper) when no limit is specified', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockPrisma.event.findMany.mockResolvedValueOnce([makeEvent('e1'), makeEvent('e2')])

    const res = await getEvents(new NextRequest('http://localhost'))
    const body = await res.json()

    expect(Array.isArray(body)).toBe(true)
    expect(body).toHaveLength(2)
    // count should NOT have been called
    expect(mockPrisma.event.count).not.toHaveBeenCalled()
  })
})

describe('GET /api/events/[id]/costs – pagination', () => {
  it('returns paginated costs with metadata when limit is specified', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.count.mockResolvedValueOnce(15)
    mockPrisma.cost.findMany.mockResolvedValueOnce([makeCost('c1'), makeCost('c2')])

    const url = new URL('http://localhost?page=1&limit=5')
    const res = await getCosts(new NextRequest(url), rp)
    const body = await res.json()

    expect(body.data).toHaveLength(2)
    expect(body.pagination.total).toBe(15)
    expect(body.pagination.totalPages).toBe(3)
  })

  it('caps limit at 100 to prevent abuse', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.count.mockResolvedValueOnce(10)
    mockPrisma.cost.findMany.mockResolvedValueOnce([makeCost()])

    const url = new URL('http://localhost?limit=999')
    await getCosts(new NextRequest(url), rp)

    expect(mockPrisma.cost.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100 }) // capped at 100
    )
  })
})
