/**
 * Tests for GET/POST/PATCH/DELETE /api/events/[id]/costs/[costId]/supplier-token
 */

const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

const mockPrisma = {
  supplierToken: { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { DELETE, GET, PATCH, POST } from '@/app/api/events/[id]/costs/[costId]/supplier-token/route'
import { NextRequest } from 'next/server'
import { SHARED_SUPPLIER_LINK_VENDOR } from '@/lib/supplier-link'

const AUTH_OK = { userId: 'user-1' }
const AUTH_FAIL = { response: new Response('', { status: 401 }) }
const OWNED = { event: { id: 'event-1' } }
const rp = { params: Promise.resolve({ id: 'event-1', costId: 'cost-1' }) }

beforeEach(() => {
  jest.resetAllMocks()
})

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

  it('creates a shared supplier link token when it does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce(null)
    mockPrisma.supplierToken.create.mockResolvedValueOnce({
      id: 'tok-1',
      eventId: 'event-1',
      costId: 'cost-1',
      token: 'abc123',
      vendorName: '__SHARED_SUPPLIER_LINK__',
      vendorEmail: 'contato@audiopro.com',
      status: 'PENDING',
      createdAt: new Date(),
    })

    const res = await POST(makeReq({ vendorEmail: 'contato@audiopro.com' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.vendorName).toBe('__SHARED_SUPPLIER_LINK__')
    expect(body.status).toBe('PENDING')
    expect(body.token).toBeTruthy()
    expect(mockPrisma.supplierToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventId: 'event-1',
          costId: 'cost-1',
          vendorName: '__SHARED_SUPPLIER_LINK__',
        }),
      })
    )
  })

  it('reuses existing shared supplier link token for the same cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({
      id: 'tok-1',
      eventId: 'event-1',
      costId: 'cost-1',
      token: 'abc123',
      vendorName: '__SHARED_SUPPLIER_LINK__',
      vendorEmail: 'contato@audiopro.com',
      status: 'PENDING',
      createdAt: new Date(),
    })

    const res = await POST(makeReq({ vendorEmail: 'financeiro@audiopro.com' }), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.token).toBe('abc123')
    expect(mockPrisma.supplierToken.create).not.toHaveBeenCalled()
    expect(mockPrisma.supplierToken.update).not.toHaveBeenCalled()
  })
})

describe('GET /api/events/[id]/costs/[costId]/supplier-token', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_FAIL)
    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(401)
  })

  it('returns empty list when supplier token does not exist for cost', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findMany.mockResolvedValueOnce([])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual([])
  })

  it('returns supplier submissions list for producer review', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findMany.mockResolvedValueOnce([
      {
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
      },
      {
        id: 'tok-2',
        token: 'def456',
        vendorName: 'Luz&Som',
        vendorEmail: 'contato@luzesom.com',
        status: 'PENDING',
        proposalUrl: null,
        nfeUrl: null,
        pixKey: null,
        submittedAt: null,
        createdAt: new Date('2026-03-02T10:00:00.000Z'),
      },
    ])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0].status).toBe('SUBMITTED')
    expect(body[0].proposalUrl).toBe('https://drive.google.com/prop.pdf')
    expect(body[1].vendorName).toBe('Luz&Som')
  })

  it('does not include shared-link placeholder entry in submissions list', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findMany.mockResolvedValueOnce([])

    const res = await GET(new NextRequest('http://localhost'), rp)
    expect(res.status).toBe(200)
    expect(mockPrisma.supplierToken.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          eventId: 'event-1',
          costId: 'cost-1',
          vendorName: { not: SHARED_SUPPLIER_LINK_VENDOR },
        }),
      }),
    )
  })
})

describe('PATCH /api/events/[id]/costs/[costId]/supplier-token', () => {
  it('returns 400 when supplierTokenId is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const req = new NextRequest('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vendorName: 'A' }),
    })

    const res = await PATCH(req, rp)
    expect(res.status).toBe(400)
  })

  it('returns 400 when vendorName is empty', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({ id: 'tok-1' })
    const req = new NextRequest('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierTokenId: 'tok-1', vendorName: '   ' }),
    })

    const res = await PATCH(req, rp)
    expect(res.status).toBe(400)
  })

  it('returns 404 when proposal does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce(null)
    const req = new NextRequest('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierTokenId: 'tok-x', vendorName: 'A' }),
    })

    const res = await PATCH(req, rp)
    expect(res.status).toBe(404)
  })

  it('updates an existing supplier proposal', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({ id: 'tok-1' })
    mockPrisma.supplierToken.update.mockResolvedValueOnce({
      id: 'tok-1',
      vendorName: 'AudioPro Editada',
      vendorEmail: 'novo@audiopro.com',
      proposalUrl: 'https://new-prop',
      nfeUrl: 'https://new-nfe',
      pixKey: 'pix-editada',
    })

    const req = new NextRequest('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierTokenId: 'tok-1',
        vendorName: 'AudioPro Editada',
        vendorEmail: 'novo@audiopro.com',
        proposalUrl: 'https://new-prop',
        nfeUrl: 'https://new-nfe',
        pixKey: 'pix-editada',
      }),
    })

    const res = await PATCH(req, rp)
    expect(res.status).toBe(200)
    expect(mockPrisma.supplierToken.update).toHaveBeenCalled()
  })
})

describe('DELETE /api/events/[id]/costs/[costId]/supplier-token', () => {
  it('returns 400 when supplierTokenId is missing', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    const req = new NextRequest('http://localhost', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })

    const res = await DELETE(req, rp)
    expect(res.status).toBe(400)
  })

  it('returns 404 when proposal does not exist', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce(null)
    const req = new NextRequest('http://localhost', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierTokenId: 'tok-x' }),
    })

    const res = await DELETE(req, rp)
    expect(res.status).toBe(404)
  })

  it('deletes an existing supplier proposal', async () => {
    mockGetUserId.mockResolvedValueOnce(AUTH_OK)
    mockGetOwnedEvent.mockResolvedValueOnce(OWNED)
    mockPrisma.supplierToken.findFirst.mockResolvedValueOnce({ id: 'tok-1' })
    mockPrisma.supplierToken.delete.mockResolvedValueOnce({ id: 'tok-1' })

    const req = new NextRequest('http://localhost', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierTokenId: 'tok-1' }),
    })

    const res = await DELETE(req, rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })
})
