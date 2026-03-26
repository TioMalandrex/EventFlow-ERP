/**
 * Tests for GET/PUT/DELETE /api/events/[id]
 * Covers the full event status lifecycle: SETUP → SELLING → DAY_OF → CLOSED
 */

// ── api-auth mock ──────────────────────────────────────────────────────────────
const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...args: unknown[]) => mockGetUserId(...args),
  getOwnedEvent: (...args: unknown[]) => mockGetOwnedEvent(...args),
  requireAdmin: jest.fn(),
}))

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockPrisma = {
  event: {
    update: jest.fn(),
    delete: jest.fn(),
  },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, PUT, DELETE } from '@/app/api/events/[id]/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response(JSON.stringify({ error: 'Não autorizado' }), { status: 401 }) }
const NOT_FOUND = { response: new Response(JSON.stringify({ error: 'Não encontrado' }), { status: 404 }) }

const baseEvent = (status = 'SETUP') => ({
  id: 'event-1',
  userId: 'user-1',
  name: 'Test Event',
  date: new Date('2026-06-01'),
  venue: 'Arena',
  anchorCapacity: 1000,
  status,
  budgetCeiling: d(50000),
  createdAt: new Date(),
  updatedAt: new Date(),
})

const routeParams = { params: Promise.resolve({ id: 'event-1' }) }

function putReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/events/event-1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// ── GET ────────────────────────────────────────────────────────────────────────
describe('GET /api/events/[id]', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), routeParams)
    expect(res.status).toBe(401)
  })

  it('returns 404 when event not found', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(NOT_FOUND)
    const res = await GET(new NextRequest('http://localhost'), routeParams)
    expect(res.status).toBe(404)
  })

  it('returns the event with serialized budgetCeiling', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent() })
    const res = await GET(new NextRequest('http://localhost'), routeParams)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.id).toBe('event-1')
    expect(typeof body.budgetCeiling).toBe('number')
    expect(body.budgetCeiling).toBe(50000)
  })
})

// ── PUT / status lifecycle ─────────────────────────────────────────────────────
describe('PUT /api/events/[id] – status lifecycle', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await PUT(putReq({}), routeParams)
    expect(res.status).toBe(401)
  })

  it('transitions event from SETUP to SELLING', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent('SETUP') })
    const updated = { ...baseEvent('SELLING'), budgetCeiling: d(50000) }
    mockPrisma.event.update.mockResolvedValueOnce(updated)

    const res = await PUT(putReq({ status: 'SELLING' }), routeParams)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('SELLING')
  })

  it('transitions event from SELLING to DAY_OF', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent('SELLING') })
    mockPrisma.event.update.mockResolvedValueOnce({ ...baseEvent('DAY_OF'), budgetCeiling: d(50000) })

    const res = await PUT(putReq({ status: 'DAY_OF' }), routeParams)
    const body = await res.json()
    expect(body.status).toBe('DAY_OF')
  })

  it('transitions event from DAY_OF to CLOSED', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent('DAY_OF') })
    mockPrisma.event.update.mockResolvedValueOnce({ ...baseEvent('CLOSED'), budgetCeiling: d(50000) })

    const res = await PUT(putReq({ status: 'CLOSED' }), routeParams)
    const body = await res.json()
    expect(body.status).toBe('CLOSED')
  })

  it('updates event name and venue', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent() })
    mockPrisma.event.update.mockResolvedValueOnce({
      ...baseEvent(),
      name: 'New Name',
      venue: 'New Venue',
      budgetCeiling: d(50000),
    })

    const res = await PUT(putReq({ name: 'New Name', venue: 'New Venue' }), routeParams)
    const body = await res.json()
    expect(body.name).toBe('New Name')
    expect(body.venue).toBe('New Venue')
  })
})

// ── DELETE ─────────────────────────────────────────────────────────────────────
describe('DELETE /api/events/[id]', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), routeParams)
    expect(res.status).toBe(401)
  })

  it('deletes and returns success', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce({ event: baseEvent() })
    mockPrisma.event.delete.mockResolvedValueOnce({})

    const res = await DELETE(new NextRequest('http://localhost'), routeParams)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })
})
