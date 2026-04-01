/**
 * Tests for GET/POST /api/supplier/[token]
 * Covers: supplier portal – retrieve token info and submit supplier data
 */

const mockPrisma = {
  supplierToken: { findUnique: jest.fn(), create: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET, POST } from '@/app/api/supplier/[token]/route'
import { NextRequest } from 'next/server'
import { d } from '../../helpers/mocks'
import { SHARED_SUPPLIER_LINK_VENDOR } from '@/lib/supplier-link'

const rp = { params: Promise.resolve({ token: 'abc-token-123' }) }

function makeReq(method: string, body?: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/supplier/abc-token-123', {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
}

const tokenRecord = {
  id: 'tok-1',
  token: 'abc-token-123',
  eventId: 'event-1',
  costId: 'cost-1',
  vendorName: 'AudioPro',
  vendorEmail: 'a@audiopro.com',
  status: 'PENDING',
  proposalUrl: null,
  nfeUrl: null,
  pixKey: null,
  submittedAt: null,
  createdAt: new Date(),
  event: {
    id: 'event-1',
    name: 'Test Event',
    budgetCeiling: d(50000),
    date: new Date('2026-06-01'),
    venue: 'Arena',
    anchorCapacity: 1000,
    status: 'SETUP',
    userId: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
}

describe('GET /api/supplier/[token]', () => {
  it('returns 404 for unknown token', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValueOnce(null)
    const res = await GET(makeReq('GET'), rp)
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.error).toBeTruthy()
  })

  it('returns token data with event (budgetCeiling serialized)', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValueOnce(tokenRecord)
    const res = await GET(makeReq('GET'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.token).toBe('abc-token-123')
    expect(body.vendorName).toBe('AudioPro')
    expect(typeof body.event.budgetCeiling).toBe('number')
    expect(body.event.budgetCeiling).toBe(50000)
  })

  it('maps shared-link placeholder vendor name to user-friendly label', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValueOnce({
      ...tokenRecord,
      vendorName: SHARED_SUPPLIER_LINK_VENDOR,
    })
    const res = await GET(makeReq('GET'), rp)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.vendorName).toBe('Fornecedor')
  })
})

describe('POST /api/supplier/[token]', () => {
  it('creates a supplier proposal entry from shared link token', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValueOnce({
      eventId: 'event-1',
      costId: 'cost-1',
    })
    mockPrisma.supplierToken.create.mockResolvedValueOnce({
      ...tokenRecord,
      id: 'tok-2',
      token: 'generated-proposal-token',
      vendorName: 'Nova Empresa',
      vendorEmail: 'nova@empresa.com',
      status: 'SUBMITTED',
      proposalUrl: 'https://drive.google.com/prop.pdf',
      nfeUrl: 'https://nfe.example.com/123',
      pixKey: '99.999.999/0001-99',
      submittedAt: new Date(),
    })

    const res = await POST(
      makeReq('POST', {
        vendorName: 'Nova Empresa',
        vendorEmail: 'nova@empresa.com',
        proposalUrl: 'https://drive.google.com/prop.pdf',
        nfeUrl: 'https://nfe.example.com/123',
        pixKey: '99.999.999/0001-99',
      }),
      rp,
    )

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('SUBMITTED')
    expect(body.vendorName).toBe('Nova Empresa')
    expect(body.proposalUrl).toBeTruthy()
    expect(mockPrisma.supplierToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventId: 'event-1',
          costId: 'cost-1',
          vendorName: 'Nova Empresa',
          status: 'SUBMITTED',
        }),
      })
    )
  })

  it('returns 400 when vendor name is missing', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValueOnce({
      eventId: 'event-1',
      costId: 'cost-1',
    })
    const res = await POST(
      makeReq('POST', {
        proposalUrl: 'https://drive.google.com/prop.pdf',
      }),
      rp,
    )
    expect(res.status).toBe(400)
  })

  it('allows repeated submissions using the same shared link token', async () => {
    mockPrisma.supplierToken.findUnique.mockResolvedValue({
      eventId: 'event-1',
      costId: 'cost-1',
    })
    mockPrisma.supplierToken.create
      .mockResolvedValueOnce({
        ...tokenRecord,
        id: 'tok-2',
        token: 'proposal-1',
        vendorName: 'Empresa A',
        status: 'SUBMITTED',
      })
      .mockResolvedValueOnce({
        ...tokenRecord,
        id: 'tok-3',
        token: 'proposal-2',
        vendorName: 'Empresa B',
        status: 'SUBMITTED',
      })

    const payloadA = {
      vendorName: 'Empresa A',
      proposalUrl: 'https://drive.google.com/a',
    }
    const payloadB = {
      vendorName: 'Empresa B',
      proposalUrl: 'https://drive.google.com/b',
    }

    const resA = await POST(makeReq('POST', payloadA), rp)
    const resB = await POST(makeReq('POST', payloadB), rp)

    expect(resA.status).toBe(200)
    expect(resB.status).toBe(200)
    expect(mockPrisma.supplierToken.findUnique).toHaveBeenCalledTimes(2)
    expect(mockPrisma.supplierToken.create).toHaveBeenCalledTimes(2)
  })
})
