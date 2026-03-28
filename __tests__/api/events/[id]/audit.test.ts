/**
 * Tests for GET /api/events/[id]/audit  (Gap 5.3)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  auditLog: { findMany: jest.fn(), count: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/events/[id]/audit/route'
import { NextRequest } from 'next/server'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function makeAuditLog(overrides: Record<string, unknown> = {}) {
  return {
    id: 'log-1',
    eventId: 'event-1',
    model: 'Cost',
    modelId: 'cost-1',
    action: 'update',
    field: 'paid',
    oldValue: '48000',
    newValue: '45000',
    changedBy: 'user-1',
    changedAt: new Date('2026-10-15T14:30:00Z'),
    ...overrides,
  }
}

describe('GET /api/events/[id]/audit', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns audit logs with pagination metadata', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.auditLog.count.mockResolvedValueOnce(3)
    mockPrisma.auditLog.findMany.mockResolvedValueOnce([
      makeAuditLog(),
      makeAuditLog({ id: 'log-2', field: 'status', oldValue: 'FORECAST', newValue: 'PAID' }),
      makeAuditLog({ id: 'log-3', model: 'Event', field: 'budgetCeiling', oldValue: '150000', newValue: '200000' }),
    ])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.logs).toHaveLength(3)
    expect(body.logs[0].field).toBe('paid')
    expect(body.logs[0].oldValue).toBe('48000')
    expect(body.logs[0].newValue).toBe('45000')

    expect(body.pagination).toBeDefined()
    expect(body.pagination.total).toBe(3)
    expect(body.pagination.page).toBe(1)
  })

  it('supports custom page and limit via query params', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.auditLog.count.mockResolvedValueOnce(25)
    mockPrisma.auditLog.findMany.mockResolvedValueOnce([makeAuditLog()])

    const url = new URL('http://localhost?page=2&limit=10')
    const res = await GET(new NextRequest(url), rp)
    const body = await res.json()

    expect(body.pagination.page).toBe(2)
    expect(body.pagination.limit).toBe(10)
    expect(body.pagination.totalPages).toBe(3) // 25/10 rounded up
    expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 }) // page 2, limit 10
    )
  })

  it('returns empty logs array when no audit entries exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.auditLog.count.mockResolvedValueOnce(0)
    mockPrisma.auditLog.findMany.mockResolvedValueOnce([])

    const res = await GET(new NextRequest('http://localhost'), rp)
    const body = await res.json()
    expect(body.logs).toHaveLength(0)
    expect(body.pagination.total).toBe(0)
    expect(body.pagination.totalPages).toBe(0)
  })
})
