/**
 * Tests for GET /api/admin/stats
 */

const mockRequireAdmin = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: jest.fn(),
  getOwnedEvent: jest.fn(),
  requireAdmin: (...a: unknown[]) => mockRequireAdmin(...a),
}))

const mockPrisma = {
  user: { count: jest.fn() },
  event: { count: jest.fn(), groupBy: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/admin/stats/route'
import { NextRequest } from 'next/server'

const ADMIN_OK = { userId: 'admin-1' }
const ADMIN_FAIL = { response: new Response('', { status: 403 }) }

describe('GET /api/admin/stats', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await GET()
    expect(res.status).toBe(403)
  })

  it('returns system stats for admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.count.mockResolvedValueOnce(5)
    mockPrisma.event.count.mockResolvedValueOnce(12)
    mockPrisma.event.groupBy.mockResolvedValueOnce([
      { status: 'SETUP', _count: { id: 3 } },
      { status: 'SELLING', _count: { id: 5 } },
      { status: 'DAY_OF', _count: { id: 1 } },
      { status: 'CLOSED', _count: { id: 3 } },
    ])

    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.totalUsers).toBe(5)
    expect(body.totalEvents).toBe(12)
    expect(body.eventsByStatus.SETUP).toBe(3)
    expect(body.eventsByStatus.SELLING).toBe(5)
    expect(body.eventsByStatus.DAY_OF).toBe(1)
    expect(body.eventsByStatus.CLOSED).toBe(3)
  })
})
