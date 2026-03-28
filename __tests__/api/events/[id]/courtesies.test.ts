/**
 * Tests for GET/POST /api/events/[id]/courtesies
 * Covers: create quota, create courtesy (usedSlots increment via $transaction)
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
  courtesyQuota: { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
  courtesy: { create: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/courtesies/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1' }) }

function makeReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const mockQuota = {
  id: 'quota-1',
  eventId: 'event-1',
  name: 'Staff',
  totalSlots: 20,
  usedSlots: 5,
  overheadPerHead: d(50),
  courtesies: [
    { id: 'c-1', quotaId: 'quota-1', name: 'Alice', overhead: d(50), issuedAt: new Date() },
  ],
}

describe('GET /api/events/[id]/courtesies', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns courtesy quotas with courtesies', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.courtesyQuota.findMany.mockResolvedValueOnce([mockQuota])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].name).toBe('Staff')
    expect(typeof body[0].overheadPerHead).toBe('number')
    expect(typeof body[0].courtesies[0].overhead).toBe('number')
  })
})

describe('POST /api/events/[id]/courtesies – create quota', () => {
  it('creates a new courtesy quota', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.courtesyQuota.create.mockResolvedValueOnce({
      id: 'quota-new',
      eventId: 'event-1',
      name: 'Press',
      totalSlots: 10,
      usedSlots: 0,
      overheadPerHead: d(0),
      courtesies: [],
    })

    const res = await POST(makeReq({ type: 'quota', name: 'Press', totalSlots: 10, overheadPerHead: 0 }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Press')
    expect(body.courtesies).toEqual([])
  })
})

describe('POST /api/events/[id]/courtesies – create courtesy', () => {
  it('creates a courtesy and increments usedSlots via transaction', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    const courtesyRecord = { id: 'c-new', quotaId: 'quota-1', name: 'Bob', overhead: d(50), issuedAt: new Date() }

    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.courtesy.create.mockResolvedValueOnce(courtesyRecord)
      mockPrisma.courtesyQuota.update.mockResolvedValueOnce({})
      return fn({
        courtesy: { create: mockPrisma.courtesy.create },
        courtesyQuota: { update: mockPrisma.courtesyQuota.update },
      })
    })

    const res = await POST(makeReq({ type: 'courtesy', quotaId: 'quota-1', name: 'Bob', overhead: 50 }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Bob')
    expect(body.overhead).toBe(50)
  })
})
