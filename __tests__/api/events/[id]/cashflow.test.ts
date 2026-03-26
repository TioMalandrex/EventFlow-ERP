/**
 * Tests for GET/POST /api/events/[id]/cashflow
 * and PATCH/DELETE /api/events/[id]/cashflow/[entryId]
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  cashFlowEntry: { findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/cashflow/route'
import { PATCH, DELETE } from '@/app/api/events/[id]/cashflow/[entryId]/route'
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

function mockEntry(isPaid = false) {
  return {
    id: 'entry-1',
    eventId: 'event-1',
    type: 'INFLOW',
    description: 'Ticket revenue',
    amount: d(10000),
    dueDate: new Date('2026-05-01'),
    isPaid,
  }
}

describe('GET /api/events/[id]/cashflow', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('returns cashflow entries', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.findMany.mockResolvedValueOnce([mockEntry(false), mockEntry(true)])

    const res = await GET(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(typeof body[0].amount).toBe('number')
    expect(body[0].amount).toBe(10000)
  })
})

describe('POST /api/events/[id]/cashflow', () => {
  it('creates a cashflow entry', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.create.mockResolvedValueOnce(mockEntry(false))

    const res = await POST(
      makeReq('POST', { type: 'INFLOW', description: 'Ticket revenue', amount: 10000, dueDate: '2026-05-01' }),
      rp(),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.type).toBe('INFLOW')
    expect(body.isPaid).toBe(false)
  })

  it('creates an OUTFLOW entry', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.create.mockResolvedValueOnce({
      ...mockEntry(false),
      type: 'OUTFLOW',
      description: 'Sound payment',
      amount: d(5000),
    })

    const res = await POST(
      makeReq('POST', { type: 'OUTFLOW', description: 'Sound payment', amount: 5000, dueDate: '2026-04-15' }),
      rp(),
    )
    const body = await res.json()
    expect(body.type).toBe('OUTFLOW')
  })
})

describe('PATCH /api/events/[id]/cashflow/[entryId]', () => {
  it('toggles isPaid to true', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.update.mockResolvedValueOnce(mockEntry(true))

    const res = await PATCH(makeReq('PATCH', { isPaid: true }), rp({ entryId: 'entry-1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.isPaid).toBe(true)
  })

  it('updates amount', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.update.mockResolvedValueOnce({ ...mockEntry(), amount: d(12000) })

    const res = await PATCH(makeReq('PATCH', { amount: 12000 }), rp({ entryId: 'entry-1' }))
    const body = await res.json()
    expect(body.amount).toBe(12000)
  })
})

describe('DELETE /api/events/[id]/cashflow/[entryId]', () => {
  it('deletes an entry', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.delete.mockResolvedValueOnce({})

    const res = await DELETE(new NextRequest('http://localhost'), rp({ entryId: 'entry-1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })
})
