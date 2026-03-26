/**
 * Tests for DELETE /api/events/[id]/sectors/[sectorId]  (Gap 5.6)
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
  lot: { count: jest.fn(), deleteMany: jest.fn() },
  sector: { delete: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { DELETE } from '@/app/api/events/[id]/sectors/[sectorId]/route'
import { NextRequest } from 'next/server'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', sectorId: 'sec-1', ...extra }),
})

describe('DELETE /api/events/[id]/sectors/[sectorId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('deletes sector when no lots have sales', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.count.mockResolvedValueOnce(0) // no lots with sales

    mockTransaction.mockImplementationOnce(async (ops: any[]) => {
      for (const op of ops) await op
    })

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })

  it('returns 409 when sector has lots with sales', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.count.mockResolvedValueOnce(2) // 2 lots with sales

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('vendas')
  })
})
