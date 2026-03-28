/**
 * Tests for GET /api/admin/events and DELETE /api/admin/events/[id]
 */

const mockRequireAdmin = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: jest.fn(),
  getOwnedEvent: jest.fn(),
  requireAdmin: (...a: unknown[]) => mockRequireAdmin(...a),
}))

const mockPrisma = {
  event: { findMany: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/admin/events/route'
import { DELETE } from '@/app/api/admin/events/[id]/route'
import { NextRequest } from 'next/server'
import { d } from '../../helpers/mocks'

const ADMIN_OK = { userId: 'admin-1' }
const ADMIN_FAIL = { response: new Response('', { status: 403 }) }
const rp = (id: string) => ({ params: Promise.resolve({ id }) })

function mockEvent(id = 'event-1') {
  return {
    id,
    userId: 'user-1',
    name: 'Event ' + id,
    date: new Date('2026-06-01'),
    venue: 'Arena',
    anchorCapacity: 1000,
    status: 'SELLING',
    budgetCeiling: d(50000),
    createdAt: new Date(),
    updatedAt: new Date(),
    user: { id: 'user-1', name: 'Alice', email: 'alice@test.com' },
  }
}

// ── GET /api/admin/events ─────────────────────────────────────────────────────
describe('GET /api/admin/events', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await GET()
    expect(res.status).toBe(403)
  })

  it('returns all events with owner info', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.event.findMany.mockResolvedValueOnce([mockEvent('e1'), mockEvent('e2')])

    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0].user.name).toBe('Alice')
    expect(typeof body[0].budgetCeiling).toBe('number')
  })
})

// ── DELETE /api/admin/events/[id] ─────────────────────────────────────────────
describe('DELETE /api/admin/events/[id]', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await DELETE(new NextRequest('http://localhost'), rp('event-1'))
    expect(res.status).toBe(403)
  })

  it('returns 404 when event not found', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.event.findUnique.mockResolvedValueOnce(null)
    const res = await DELETE(new NextRequest('http://localhost'), rp('bad-id'))
    expect(res.status).toBe(404)
  })

  it('deletes an event and returns ok', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.event.findUnique.mockResolvedValueOnce(mockEvent())
    mockPrisma.event.delete.mockResolvedValueOnce({})

    const res = await DELETE(new NextRequest('http://localhost'), rp('event-1'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
  })
})
