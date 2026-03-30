/**
 * Tests for GET/POST /api/events/[id]/costs/[costId]/supplier-token
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  supplierToken: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/events/[id]/costs/[costId]/supplier-token/route'
import { NextRequest } from 'next/server'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1', costId: 'cost-1' }) }

function makeReq(body: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/events/[id]/costs/[costId]/supplier-token', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await POST(makeReq({}), rp)
    expect(res.status).toBe(401)
  })

  it('creates a supplier token', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce(null)
    mockPrisma.supplierToken.create.mockResolvedValueOnce({
      id: 'tok-1',
      eventId: 'event-1',
      costId: 'cost-1',
      token: 'abc123',
      vendorName: 'AudioPro LTDA',
      vendorEmail: 'contato@audiopro.com',
      status: 'PENDING',
      createdAt: new Date(),
    })

    const res = await POST(makeReq({ vendorName: 'AudioPro LTDA', vendorEmail: 'contato@audiopro.com' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.vendorName).toBe('AudioPro LTDA')
    expect(body.status).toBe('PENDING')
    expect(body.token).toBeTruthy()
    expect(mockPrisma.supplierToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventId: 'event-1',
          costId: 'cost-1',
          vendorName: 'AudioPro LTDA',
        }),
      })
    )
  })

  it('reuses existing supplier token for the same cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({
      id: 'tok-1',
      eventId: 'event-1',
      costId: 'cost-1',
      token: 'abc123',
      vendorName: 'AudioPro LTDA',
      vendorEmail: 'contato@audiopro.com',
      status: 'PENDING',
      createdAt: new Date(),
    })
    mockPrisma.supplierToken.update.mockResolvedValueOnce({
      id: 'tok-1',
      eventId: 'event-1',
      costId: 'cost-1',
      token: 'abc123',
      vendorName: 'AudioPro Produções',
      vendorEmail: 'financeiro@audiopro.com',
      status: 'PENDING',
      createdAt: new Date(),
    })

    const res = await POST(makeReq({ vendorName: 'AudioPro Produções', vendorEmail: 'financeiro@audiopro.com' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.token).toBe('abc123')
    expect(mockPrisma.supplierToken.create).not.toHaveBeenCalled()
    expect(mockPrisma.supplierToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tok-1' },
        data: expect.objectContaining({
          vendorName: 'AudioPro Produções',
          vendorEmail: 'financeiro@audiopro.com',
        }),
      })
    )
  })
})

describe('GET /api/events/[id]/costs/[costId]/supplier-token', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns 404 when supplier token does not exist for cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce(null)

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(404)
  })

  it('returns supplier submission data for producer review', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({
      id: 'tok-1',
      token: 'abc123',
      vendorName: 'AudioPro Produções',
      vendorEmail: 'financeiro@audiopro.com',
      status: 'SUBMITTED',
      proposalUrl: 'https://drive.google.com/prop.pdf',
      nfeUrl: 'https://nfe.example.com/123',
      pixKey: '11.111.111/0001-11',
      submittedAt: new Date('2026-03-10T14:00:00.000Z'),
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
    })

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('SUBMITTED')
    expect(body.proposalUrl).toBe('https://drive.google.com/prop.pdf')
    expect(body.pixKey).toBe('11.111.111/0001-11')
  })
})
