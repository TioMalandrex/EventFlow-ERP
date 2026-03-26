/**
 * Tests for GET/POST /api/events/[id]/assets
 * Covers: list assets, create asset, checkout action, checkin action
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  asset: { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/assets/route'
import { NextRequest } from 'next/server'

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

function mockAsset(overrides: Record<string, unknown> = {}) {
  return {
    id: 'asset-1',
    eventId: 'event-1',
    name: 'PA System',
    category: 'Audio',
    checkedOut: false,
    assignedTo: null,
    checkOutAt: null,
    checkInAt: null,
    ...overrides,
  }
}

describe('GET /api/events/[id]/assets', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns list of assets', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.asset.findMany.mockResolvedValueOnce([mockAsset(), mockAsset({ id: 'asset-2', name: 'Mixer' })])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0].name).toBe('PA System')
  })
})

describe('POST /api/events/[id]/assets – create', () => {
  it('creates an asset', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.asset.create.mockResolvedValueOnce(mockAsset())

    const res = await POST(makeReq({ name: 'PA System', category: 'Audio' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('PA System')
    expect(body.checkedOut).toBe(false)
  })
})

describe('POST /api/events/[id]/assets – checkout', () => {
  it('marks asset as checked out with assignedTo', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.asset.update.mockResolvedValueOnce(
      mockAsset({ checkedOut: true, assignedTo: 'Stage Crew', checkOutAt: new Date() })
    )

    const res = await POST(makeReq({ action: 'checkout', id: 'asset-1', assignedTo: 'Stage Crew' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.checkedOut).toBe(true)
    expect(body.assignedTo).toBe('Stage Crew')
  })
})

describe('POST /api/events/[id]/assets – checkin', () => {
  it('marks asset as returned (checkedOut: false)', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.asset.update.mockResolvedValueOnce(
      mockAsset({ checkedOut: false, checkInAt: new Date() })
    )

    const res = await POST(makeReq({ action: 'checkin', id: 'asset-1' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.checkedOut).toBe(false)
    expect(mockPrisma.asset.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ checkedOut: false }) })
    )
  })
})
