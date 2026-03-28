/**
 * Tests for:
 *   GET/POST /api/events/[id]/sectors
 *   GET/POST /api/events/[id]/sectors/[sectorId]/lots
 */

// ── api-auth mock ──────────────────────────────────────────────────────────────
const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockPrisma = {
  sector: { findMany: jest.fn(), create: jest.fn() },
  lot: { findMany: jest.fn(), create: jest.fn(), count: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET as getSectors, POST as postSector } from '@/app/api/events/[id]/sectors/route'
import { GET as getLots, POST as postLot } from '@/app/api/events/[id]/sectors/[sectorId]/lots/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response(JSON.stringify({ error: '401' }), { status: 401 }) }
const OWNED = { event: { id: 'event-1', userId: 'user-1' } }

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', ...extra }),
})

function postReq(url: string, body: Record<string, unknown>) {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// ── Sectors ───────────────────────────────────────────────────────────────────
describe('GET /api/events/[id]/sectors', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await getSectors(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('returns sectors with lots', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.sector.findMany.mockResolvedValueOnce([
      {
        id: 'sec-1',
        eventId: 'event-1',
        name: 'Pista',
        lots: [{ id: 'lot-1', sectorId: 'sec-1', name: 'Lote 1', price: d(100), quantity: 200, sold: 50, status: 'ACTIVE', order: 1 }],
      },
    ])

    const res = await getSectors(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].name).toBe('Pista')
    expect(typeof body[0].lots[0].price).toBe('number')
  })
})

describe('POST /api/events/[id]/sectors', () => {
  it('creates a sector', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.sector.create.mockResolvedValueOnce({ id: 'sec-new', eventId: 'event-1', name: 'VIP', lots: [] })

    const res = await postSector(postReq('http://localhost', { name: 'VIP' }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('VIP')
  })
})

// ── Lots ──────────────────────────────────────────────────────────────────────
describe('GET /api/events/[id]/sectors/[sectorId]/lots', () => {
  it('returns lots for a sector', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.findMany.mockResolvedValueOnce([
      { id: 'lot-1', sectorId: 'sec-1', name: 'Lote 1', price: d(80), quantity: 100, sold: 10, status: 'ACTIVE', order: 1 },
    ])

    const res = await getLots(new NextRequest('http://localhost'), rp({ sectorId: 'sec-1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].id).toBe('lot-1')
    expect(typeof body[0].price).toBe('number')
    expect(body[0].price).toBe(80)
  })
})

describe('POST /api/events/[id]/sectors/[sectorId]/lots', () => {
  it('creates a lot with auto-incremented order', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.count.mockResolvedValueOnce(2) // existing lots
    mockPrisma.lot.create.mockResolvedValueOnce({
      id: 'lot-new',
      sectorId: 'sec-1',
      name: 'Lote 3',
      price: d(120),
      quantity: 50,
      sold: 0,
      status: 'ACTIVE',
      order: 3,
    })

    const res = await postLot(postReq('http://localhost', { name: 'Lote 3', price: 120, quantity: 50 }), rp({ sectorId: 'sec-1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.order).toBe(3)
    // order = count + 1 = 3
    expect(mockPrisma.lot.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ order: 3 }) })
    )
  })

  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await postLot(postReq('http://localhost', {}), rp({ sectorId: 'sec-1' }))
    expect(res.status).toBe(401)
  })
})
