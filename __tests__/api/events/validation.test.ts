/**
 * Tests for Gap 5.5 — Zod validation on POST /api/events and POST /api/events/[id]/costs
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  event: { create: jest.fn(), findMany: jest.fn() },
  cost: { create: jest.fn(), findMany: jest.fn() },
  sector: { create: jest.fn() },
  lot: { create: jest.fn(), count: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { POST as createEvent } from '@/app/api/events/route'
import { POST as createCost } from '@/app/api/events/[id]/costs/route'
import { POST as createSector } from '@/app/api/events/[id]/sectors/route'
import { POST as createLot } from '@/app/api/events/[id]/sectors/[sectorId]/lots/route'
import { NextRequest } from 'next/server'
import { d } from '../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const OWNED = { event: { id: 'event-1' } }

function postReq(url: string, body: Record<string, unknown>) {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', sectorId: 'sec-1', ...extra }),
})

// ── POST /events ──────────────────────────────────────────────────────────────
describe('POST /api/events – Zod validation', () => {
  it('returns 400 when required fields are missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    const res = await createEvent(postReq('http://localhost', {}))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toBe('Dados inválidos')
    expect(body.details).toBeDefined()
  })

  it('returns 400 when name is empty string', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    const res = await createEvent(postReq('http://localhost', {
      name: '', date: '2026-06-01', venue: 'Venue', anchorCapacity: 500, budgetCeiling: 10000,
    }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when anchorCapacity is negative', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    const res = await createEvent(postReq('http://localhost', {
      name: 'Evento', date: '2026-06-01', venue: 'Venue', anchorCapacity: -5, budgetCeiling: 10000,
    }))
    expect(res.status).toBe(400)
  })

  it('returns 200 with valid payload', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockPrisma.event.create.mockResolvedValueOnce({
      id: 'e-1', userId: 'user-1', name: 'Evento', date: new Date(), venue: 'Venue',
      anchorCapacity: 500, status: 'SETUP', budgetCeiling: d(10000), createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await createEvent(postReq('http://localhost', {
      name: 'Evento', date: '2026-06-01T00:00:00.000Z', venue: 'Venue', anchorCapacity: 500, budgetCeiling: 10000,
    }))
    expect(res.status).toBe(200)
  })
})

// ── POST /costs ───────────────────────────────────────────────────────────────
describe('POST /api/events/[id]/costs – Zod validation', () => {
  it('returns 400 when description is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createCost(postReq('http://localhost', { forecast: 5000 }), rp())
    expect(res.status).toBe(400)
  })

  it('returns 400 when forecast is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createCost(postReq('http://localhost', { description: 'Sound' }), rp())
    expect(res.status).toBe(400)
  })

  it('returns 400 when forecast is zero or negative', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createCost(postReq('http://localhost', { description: 'Sound', forecast: 0 }), rp())
    expect(res.status).toBe(400)
  })

  it('returns 200 with valid payload', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.cost.create.mockResolvedValueOnce({
      id: 'c-1', eventId: 'event-1', description: 'Sound', vendor: null,
      forecast: d(5000), provisioned: null, paid: null, status: 'FORECAST',
      dueDate: null, paymentDate: null, receiptUrl: null, categoryId: null,
      createdAt: new Date(), updatedAt: new Date(),
    })
    const res = await createCost(postReq('http://localhost', { description: 'Sound', forecast: 5000 }), rp())
    expect(res.status).toBe(200)
  })
})

// ── POST /sectors ─────────────────────────────────────────────────────────────
describe('POST /api/events/[id]/sectors – Zod validation', () => {
  it('returns 400 when name is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createSector(postReq('http://localhost', {}), rp())
    expect(res.status).toBe(400)
  })

  it('returns 200 with valid name', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.sector.create.mockResolvedValueOnce({ id: 'sec-1', eventId: 'event-1', name: 'VIP', lots: [] })
    const res = await createSector(postReq('http://localhost', { name: 'VIP' }), rp())
    expect(res.status).toBe(200)
  })
})

// ── POST /lots ────────────────────────────────────────────────────────────────
describe('POST /api/events/[id]/sectors/[sectorId]/lots – Zod validation', () => {
  it('returns 400 when price is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createLot(postReq('http://localhost', { name: 'Lote 1', quantity: 50 }), rp())
    expect(res.status).toBe(400)
  })

  it('returns 400 when quantity is non-integer', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const res = await createLot(
      postReq('http://localhost', { name: 'Lote 1', price: 100, quantity: 1.5 }),
      rp()
    )
    expect(res.status).toBe(400)
  })

  it('returns 200 with valid lot data', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.lot.count.mockResolvedValueOnce(0)
    mockPrisma.lot.create.mockResolvedValueOnce({
      id: 'lot-1', sectorId: 'sec-1', name: 'Lote 1', price: d(100), quantity: 50, sold: 0, status: 'ACTIVE', order: 1,
    })
    const res = await createLot(
      postReq('http://localhost', { name: 'Lote 1', price: 100, quantity: 50 }),
      rp()
    )
    expect(res.status).toBe(200)
  })
})
