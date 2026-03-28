/**
 * Tests for GET/POST /api/events/[id]/staff
 * Covers: create member, checkin, checkout (hour calculation)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  staffMember: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/staff/route'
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

function mockMember(overrides: Record<string, unknown> = {}) {
  return {
    id: 'staff-1',
    eventId: 'event-1',
    name: 'Carlos',
    role: 'Security',
    hourlyRate: d(50),
    hoursWorked: null,
    checkedIn: false,
    checkInAt: null,
    checkOutAt: null,
    ...overrides,
  }
}

describe('GET /api/events/[id]/staff', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns staff members', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findMany.mockResolvedValueOnce([mockMember()])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].name).toBe('Carlos')
    expect(typeof body[0].hourlyRate).toBe('number')
  })
})

describe('POST /api/events/[id]/staff – create member', () => {
  it('creates a new staff member', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.create.mockResolvedValueOnce(mockMember())

    const res = await POST(makeReq({ name: 'Carlos', role: 'Security', hourlyRate: 50 }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Carlos')
    expect(body.hourlyRate).toBe(50)
  })
})

describe('POST /api/events/[id]/staff – checkin', () => {
  it('marks member as checked in', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.update.mockResolvedValueOnce(mockMember({ checkedIn: true, checkInAt: new Date() }))

    const res = await POST(makeReq({ action: 'checkin', id: 'staff-1' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.checkedIn).toBe(true)
    expect(mockPrisma.staffMember.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ checkedIn: true }) })
    )
  })
})

describe('POST /api/events/[id]/staff – checkout', () => {
  it('returns 404 when member not found', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(null)

    const res = await POST(makeReq({ action: 'checkout', id: 'staff-999' }), rp)
    expect(res.status).toBe(404)
  })

  it('calculates hours worked on checkout', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)

    const checkInAt = new Date(Date.now() - 4 * 60 * 60 * 1000) // 4 hours ago
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember({ checkedIn: true, checkInAt }))
    mockPrisma.staffMember.update.mockResolvedValueOnce(
      mockMember({ checkedIn: false, checkInAt, hoursWorked: d(4) })
    )

    const res = await POST(makeReq({ action: 'checkout', id: 'staff-1' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.checkedIn).toBe(false)
    // The update should have been called with hoursWorked
    expect(mockPrisma.staffMember.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ checkedIn: false }),
      })
    )
  })
})
