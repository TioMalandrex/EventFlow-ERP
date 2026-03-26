/**
 * Tests for GET/POST /api/events/[id]/costs
 * and PUT/DELETE /api/events/[id]/costs/[costId]
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  cost: { findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/costs/route'
import { PUT, DELETE } from '@/app/api/events/[id]/costs/[costId]/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = (extra: Record<string, string> = {}) => ({ params: Promise.resolve({ id: 'event-1', ...extra }) })

function makeReq(method: string, body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function mockCost(status = 'FORECAST') {
  return {
    id: 'cost-1',
    eventId: 'event-1',
    description: 'Sound system',
    vendor: 'AudioPro',
    forecast: d(5000),
    provisioned: null,
    paid: null,
    status,
    dueDate: null,
    paymentDate: null,
    receiptUrl: null,
    categoryId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

describe('GET /api/events/[id]/costs', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('returns costs with serialized Decimal fields', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.findMany.mockResolvedValueOnce([mockCost('FORECAST'), mockCost('PAID')])

    const res = await GET(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(typeof body[0].forecast).toBe('number')
    expect(body[0].forecast).toBe(5000)
  })
})

describe('POST /api/events/[id]/costs', () => {
  it('creates a FORECAST cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.create.mockResolvedValueOnce(mockCost('FORECAST'))

    const res = await POST(makeReq('POST', { description: 'Sound system', forecast: 5000 }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('FORECAST')
    expect(body.forecast).toBe(5000)
  })

  it('creates a PAID cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const paid = { ...mockCost('PAID'), paid: d(4800) }
    mockPrisma.cost.create.mockResolvedValueOnce(paid)

    const res = await POST(makeReq('POST', { description: 'DJ', forecast: 5000, paid: 4800, status: 'PAID' }), rp())
    const body = await res.json()
    expect(body.status).toBe('PAID')
    expect(body.paid).toBe(4800)
  })
})

describe('PUT /api/events/[id]/costs/[costId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await PUT(makeReq('PUT', {}), rp({ costId: 'cost-1' }))
    expect(res.status).toBe(401)
  })

  it('updates a cost status from FORECAST to PROVISIONED', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.update.mockResolvedValueOnce({ ...mockCost('PROVISIONED'), provisioned: d(4900) })

    const res = await PUT(makeReq('PUT', { status: 'PROVISIONED', provisioned: 4900 }), rp({ costId: 'cost-1' }))
    const body = await res.json()
    expect(body.status).toBe('PROVISIONED')
    expect(body.provisioned).toBe(4900)
  })

  it('marks a cost as PAID', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.update.mockResolvedValueOnce({ ...mockCost('PAID'), paid: d(5000) })

    const res = await PUT(makeReq('PUT', { status: 'PAID', paid: 5000 }), rp({ costId: 'cost-1' }))
    const body = await res.json()
    expect(body.status).toBe('PAID')
    expect(body.paid).toBe(5000)
  })
})

describe('DELETE /api/events/[id]/costs/[costId]', () => {
  it('deletes a cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.delete.mockResolvedValueOnce({})

    const res = await DELETE(new NextRequest('http://localhost'), rp({ costId: 'cost-1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })
})
