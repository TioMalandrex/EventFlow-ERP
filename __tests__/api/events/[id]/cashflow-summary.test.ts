/**
 * Tests for GET /api/events/[id]/cashflow/summary  (Gap 5.11)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  cashFlowEntry: { findMany: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/events/[id]/cashflow/summary/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function makeEntry(type: string, amount: number, isPaid: boolean, dueDate: string) {
  return {
    id: `entry-${Math.random()}`,
    eventId: 'event-1',
    type,
    description: `${type} entry`,
    amount: d(amount),
    dueDate: new Date(dueDate),
    isPaid,
  }
}

describe('GET /api/events/[id]/cashflow/summary', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns correct totals and net balance', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.findMany.mockResolvedValueOnce([
      makeEntry('INFLOW', 50000, true, '2026-10-01'),
      makeEntry('INFLOW', 30000, false, '2026-11-01'),
      makeEntry('OUTFLOW', 20000, true, '2026-10-15'),
      makeEntry('OUTFLOW', 15000, false, '2026-11-20'),
    ])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.totalInflow).toBe(80000)
    expect(body.totalOutflow).toBe(35000)
    expect(body.netBalance).toBe(45000)   // 80000 - 35000
    expect(body.realizedInflow).toBe(50000)
    expect(body.realizedOutflow).toBe(20000)
    expect(body.realizedBalance).toBe(30000) // 50000 - 20000
  })

  it('groups entries by month', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.findMany.mockResolvedValueOnce([
      makeEntry('INFLOW', 10000, false, '2026-10-01'),
      makeEntry('OUTFLOW', 4000, false, '2026-10-15'),
      makeEntry('INFLOW', 5000, false, '2026-11-01'),
    ])

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    expect(body.byMonth['2026-10']).toBeDefined()
    expect(body.byMonth['2026-10'].inflow).toBe(10000)
    expect(body.byMonth['2026-10'].outflow).toBe(4000)
    expect(body.byMonth['2026-10'].balance).toBe(6000)

    expect(body.byMonth['2026-11']).toBeDefined()
    expect(body.byMonth['2026-11'].inflow).toBe(5000)
    expect(body.byMonth['2026-11'].balance).toBe(5000)
  })

  it('returns zeros when no entries exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cashFlowEntry.findMany.mockResolvedValueOnce([])

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()

    expect(body.totalInflow).toBe(0)
    expect(body.totalOutflow).toBe(0)
    expect(body.netBalance).toBe(0)
    expect(body.byMonth).toEqual({})
  })
})
