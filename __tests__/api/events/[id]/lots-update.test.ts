/**
 * Tests for:
 *   PUT  /api/events/[id]/sectors/[sectorId]/lots/[lotId]  (Gap 5.1)
 *   DELETE /api/events/[id]/sectors/[sectorId]/lots/[lotId] (Gap 5.7)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  lot: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
  auditLog: { create: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { PUT, DELETE } from '@/app/api/events/[id]/sectors/[sectorId]/lots/[lotId]/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', sectorId: 'sec-1', lotId: 'lot-1', ...extra }),
})

function putReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function mockLot(sold = 0) {
  return {
    id: 'lot-1',
    sectorId: 'sec-1',
    name: 'Lote VIP',
    price: d(200),
    quantity: 100,
    sold,
    status: 'ACTIVE',
    order: 1,
  }
}

// ── PUT ───────────────────────────────────────────────────────────────────────
describe('PUT /api/events/[id]/sectors/[sectorId]/lots/[lotId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await PUT(putReq({ price: 220 }), rp())
    expect(res.status).toBe(401)
  })

  it('updates price and name when sold === 0', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(0))
    mockPrisma.lot.update.mockResolvedValueOnce({ ...mockLot(0), name: 'Lote VIP — Corrigido', price: d(220) })
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await PUT(putReq({ name: 'Lote VIP — Corrigido', price: 220 }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Lote VIP — Corrigido')
    expect(body.price).toBe(220)
  })

  it('returns 409 when lot already has sales', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(5)) // sold > 0

    const res = await PUT(putReq({ price: 250 }), rp())
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('vendas')
  })

  it('returns 404 when lot does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(null)

    const res = await PUT(putReq({ price: 250 }), rp())
    expect(res.status).toBe(404)
  })

  it('returns 400 when no valid fields are sent', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(0))

    const res = await PUT(putReq({}), rp())
    expect(res.status).toBe(400)
  })

  it('updates quantity only', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(0))
    mockPrisma.lot.update.mockResolvedValueOnce({ ...mockLot(0), quantity: 150 })
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await PUT(putReq({ quantity: 150 }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.quantity).toBe(150)
  })
})

// ── DELETE ────────────────────────────────────────────────────────────────────
describe('DELETE /api/events/[id]/sectors/[sectorId]/lots/[lotId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('deletes lot when sold === 0', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(0))
    mockPrisma.lot.delete.mockResolvedValueOnce({})
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(mockPrisma.lot.delete).toHaveBeenCalledWith({ where: { id: 'lot-1' } })
  })

  it('returns 409 when lot has sales', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(mockLot(3)) // sold > 0

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(409)
  })

  it('returns 404 when lot does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findUnique.mockResolvedValueOnce(null)

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(404)
  })
})
