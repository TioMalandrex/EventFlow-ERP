/**
 * Tests for:
 *   PUT    /api/events/[id]/staff/[memberId]   (Gap 5.2)
 *   DELETE /api/events/[id]/staff/[memberId]   (Gap 5.2)
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  staffMember: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
  auditLog: { create: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { PUT, DELETE } from '@/app/api/events/[id]/staff/[memberId]/route'
import { NextRequest } from 'next/server'
import { d } from '../../../helpers/mocks'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: 'event-1', memberId: 'staff-1', ...extra }),
})

function putReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function mockMember(checkedIn = false) {
  return {
    id: 'staff-1',
    eventId: 'event-1',
    name: 'Carlos',
    role: 'Coordenação',
    hourlyRate: d(80),
    hoursWorked: null,
    checkedIn,
    checkInAt: checkedIn ? new Date() : null,
    checkOutAt: null,
  }
}

// ── PUT ───────────────────────────────────────────────────────────────────────
describe('PUT /api/events/[id]/staff/[memberId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await PUT(putReq({ hourlyRate: 120 }), rp())
    expect(res.status).toBe(401)
  })

  it('corrects hourly rate when member is not checked in', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(false))
    mockPrisma.staffMember.update.mockResolvedValueOnce({ ...mockMember(false), hourlyRate: d(120) })
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await PUT(putReq({ hourlyRate: 120 }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.hourlyRate).toBe(120)
  })

  it('updates name and role', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(false))
    mockPrisma.staffMember.update.mockResolvedValueOnce({
      ...mockMember(false),
      name: 'Carlos Souza',
      role: 'Gerência',
    })
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await PUT(putReq({ name: 'Carlos Souza', role: 'Gerência' }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Carlos Souza')
    expect(body.role).toBe('Gerência')
  })

  it('returns 409 when member is checked in', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(true)) // checkedIn

    const res = await PUT(putReq({ hourlyRate: 150 }), rp())
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('check-in')
  })

  it('returns 404 when member does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(null)

    const res = await PUT(putReq({ hourlyRate: 100 }), rp())
    expect(res.status).toBe(404)
  })

  it('returns 400 when no valid fields are sent', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(false))

    const res = await PUT(putReq({}), rp())
    expect(res.status).toBe(400)
  })
})

// ── DELETE ────────────────────────────────────────────────────────────────────
describe('DELETE /api/events/[id]/staff/[memberId]', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(401)
  })

  it('deletes member when not checked in', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(false))
    mockPrisma.staffMember.delete.mockResolvedValueOnce({})
    mockPrisma.auditLog.create.mockResolvedValue({})

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(mockPrisma.staffMember.delete).toHaveBeenCalledWith({ where: { id: 'staff-1' } })
  })

  it('returns 409 when member is checked in', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(mockMember(true))

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(409)
  })

  it('returns 404 when member does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce(null)

    const res = await DELETE(new NextRequest('http://localhost'), rp())
    expect(res.status).toBe(404)
  })
})
