/**
 * Tests for GET /api/events/[id]/metrics
 * Validates the business-logic calculations: revenue, costs, bar, staff, summary.
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  event: { findUnique: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/events/[id]/metrics/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

/** Build a rich event fixture with known numbers */
function richEvent() {
  return {
    id: 'event-1',
    userId: 'user-1',
    name: 'Test Event',
    budgetCeiling: d(20000),
    sectors: [
      {
        id: 'sec-1',
        lots: [
          {
            id: 'lot-1',
            quantity: 200,
            sold: 150,
            sales: [
              { grossValue: d(10000), netValue: d(9500) },
              { grossValue: d(5000), netValue: d(4750) },
            ],
          },
        ],
      },
    ],
    costs: [
      { forecast: d(8000), provisioned: d(7500), paid: d(6000) },
      { forecast: d(4000), provisioned: null, paid: null },
    ],
    courtesyQuotas: [
      {
        usedSlots: 10,
        courtesies: [
          { overhead: d(50) },
          { overhead: d(50) },
        ],
      },
    ],
    barItems: [
      { soldRevenue: d(3000), purchasedCost: d(1000) },
    ],
    staffMembers: [
      { hourlyRate: d(100), hoursWorked: d(8) }, // cost = 800
      { hourlyRate: d(80), hoursWorked: null },    // cost = 0
    ],
  }
}

describe('GET /api/events/[id]/metrics', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns 404 when event not found in DB', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(null)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(404)
  })

  it('calculates revenue correctly', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()

    // gross = 10000 + 5000 = 15000
    expect(body.revenue.gross).toBe(15000)
    // net = 9500 + 4750 = 14250
    expect(body.revenue.net).toBe(14250)
    // tickets sold = 150 (from lot.sold)
    expect(body.revenue.ticketsSold).toBe(150)
    // capacity = 200
    expect(body.revenue.capacity).toBe(200)
    // occupancy = 150/200 * 100 = 75%
    expect(body.revenue.occupancyRate).toBeCloseTo(75)
  })

  it('calculates costs correctly', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    // forecast = 8000 + 4000 = 12000
    expect(body.costs.forecast).toBe(12000)
    // provisioned = 7500
    expect(body.costs.provisioned).toBe(7500)
    // paid = 6000
    expect(body.costs.paid).toBe(6000)
  })

  it('calculates courtesy overhead correctly', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    expect(body.courtesies.total).toBe(10)
    expect(body.courtesies.overhead).toBe(100) // 50 + 50
  })

  it('calculates bar margin correctly', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    expect(body.bar.revenue).toBe(3000)
    expect(body.bar.cost).toBe(1000)
    expect(body.bar.margin).toBe(2000)
  })

  it('calculates staff cost correctly', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    // staff cost = 100 * 8 + 80 * 0 = 800
    expect(body.staff.cost).toBe(800)
    expect(body.staff.count).toBe(2)
  })

  it('calculates summary gross/net margin and budget', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.event.findUnique.mockResolvedValueOnce(richEvent())

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    // grossMargin = 15000 - 12000 = 3000
    expect(body.summary.grossMargin).toBe(3000)
    // netMargin = 14250 - 12000 = 2250
    expect(body.summary.netMargin).toBe(2250)
    // budgetCeiling = 20000, budgetUsed = 12000, budgetRemaining = 8000
    expect(body.summary.budgetCeiling).toBe(20000)
    expect(body.summary.budgetUsed).toBe(12000)
    expect(body.summary.budgetRemaining).toBe(8000)
  })

  it('calculates zero occupancy when capacity is zero', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const noCapacityEvent = {
      ...richEvent(),
      sectors: [],
      costs: [],
      courtesyQuotas: [],
      barItems: [],
      staffMembers: [],
    }
    mockPrisma.event.findUnique.mockResolvedValueOnce(noCapacityEvent)

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()
    expect(body.revenue.occupancyRate).toBe(0)
    expect(body.summary.grossMargin).toBe(0)
  })
})
