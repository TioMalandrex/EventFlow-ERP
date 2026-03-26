/**
 * Tests for GET /api/events  and  POST /api/events
 */

// ── api-auth mock ──────────────────────────────────────────────────────────────
const mockGetUserId = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...args: unknown[]) => mockGetUserId(...args),
  getOwnedEvent: jest.fn(),
  requireAdmin: jest.fn(),
}))

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockPrisma = {
  event: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/route'
import { NextRequest } from 'next/server'
import { d } from '../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response(JSON.stringify({ error: 'Não autorizado' }), { status: 401 }) }

function makeEvent(id = 'e1') {
  return { id, userId: 'user-1', name: 'My Event', date: new Date(), venue: 'Venue', anchorCapacity: 500, status: 'SETUP', budgetCeiling: d(10000), createdAt: new Date(), updatedAt: new Date() }
}

describe('GET /api/events', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('returns list of events for authenticated user', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockPrisma.event.findMany.mockResolvedValueOnce([makeEvent('e1'), makeEvent('e2')])

    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0].id).toBe('e1')
    // budgetCeiling should be serialized as a number
    expect(typeof body[0].budgetCeiling).toBe('number')
  })

  it('returns empty array when user has no events', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockPrisma.event.findMany.mockResolvedValueOnce([])

    const res = await GET()
    const body = await res.json()
    expect(body).toEqual([])
  })
})

describe('POST /api/events', () => {
  function postReq(body: Record<string, unknown>) {
    return new NextRequest('http://localhost/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  it('returns 401 when not authenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await POST(postReq({}))
    expect(res.status).toBe(401)
  })

  it('creates and returns a new event', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    const created = makeEvent('e-new')
    mockPrisma.event.create.mockResolvedValueOnce(created)

    const res = await POST(postReq({
      name: 'My Event',
      date: '2026-06-01T00:00:00.000Z',
      venue: 'Venue',
      anchorCapacity: 500,
      budgetCeiling: 10000,
    }))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.id).toBe('e-new')
    expect(typeof body.budgetCeiling).toBe('number')
    // created for correct userId
    expect(mockPrisma.event.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1' }) })
    )
  })
})
