/**
 * Tests for GET /api/admin/users and PATCH/DELETE /api/admin/users/[id]
 */

const mockRequireAdmin = jest.fn()
jest.mock('@/lib/api-auth', () => ({
  getUserId: jest.fn(),
  getOwnedEvent: jest.fn(),
  requireAdmin: (...a: unknown[]) => mockRequireAdmin(...a),
}))

const mockPrisma = {
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { GET } from '@/app/api/admin/users/route'
import { PATCH, DELETE } from '@/app/api/admin/users/[id]/route'
import { NextRequest } from 'next/server'

const ADMIN_OK = { userId: 'admin-1' }
const ADMIN_FAIL = { response: new Response(JSON.stringify({ error: '403' }), { status: 403 }) }
const rp = (id: string) => ({ params: Promise.resolve({ id }) })

function makeReq(method: string, body?: Record<string, unknown>) {
  return new NextRequest('http://localhost', {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
}

function mockUser(role: 'USER' | 'ADMIN' = 'USER', id = 'user-1') {
  return {
    id,
    name: 'Alice',
    email: 'alice@test.com',
    role,
    approved: true,
    createdAt: new Date(),
    _count: { events: 3 },
  }
}

// ── GET /api/admin/users ──────────────────────────────────────────────────────
describe('GET /api/admin/users', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await GET()
    expect(res.status).toBe(403)
  })

  it('returns all users with event counts', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.findMany.mockResolvedValueOnce([mockUser('USER'), mockUser('ADMIN', 'admin-1')])

    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0].role).toBe('USER')
    expect(body[1].role).toBe('ADMIN')
    expect(body[0].approved).toBe(true)
    expect(body[0]._count.events).toBe(3)
    // Passwords must NOT be exposed
    expect(body[0].passwordHash).toBeUndefined()
  })
})

// ── PATCH /api/admin/users/[id] ───────────────────────────────────────────────
describe('PATCH /api/admin/users/[id]', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await PATCH(makeReq('PATCH', { role: 'ADMIN' }), rp('user-1'))
    expect(res.status).toBe(403)
  })

  it('promotes a user to ADMIN', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.update.mockResolvedValueOnce({ id: 'user-1', name: 'Alice', email: 'alice@test.com', role: 'ADMIN', approved: true })

    const res = await PATCH(makeReq('PATCH', { role: 'ADMIN' }), rp('user-1'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.role).toBe('ADMIN')
  })

  it('approves a user account', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.update.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@test.com',
      role: 'USER',
      approved: true,
    })

    const res = await PATCH(makeReq('PATCH', { approved: true }), rp('user-1'))
    expect(res.status).toBe(200)
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ approved: true }),
      })
    )
    const body = await res.json()
    expect(body.approved).toBe(true)
  })

  it('prevents demoting the last admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.count.mockResolvedValueOnce(1) // only 1 admin
    mockPrisma.user.findUnique.mockResolvedValueOnce({ role: 'ADMIN' })

    const res = await PATCH(makeReq('PATCH', { role: 'USER' }), rp('admin-1'))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/último administrador/i)
  })

  it('allows demoting an admin when more than one admin exists', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.count.mockResolvedValueOnce(2) // 2 admins
    mockPrisma.user.findUnique.mockResolvedValueOnce({ role: 'ADMIN' })
    mockPrisma.user.update.mockResolvedValueOnce({ id: 'admin-2', name: 'Bob', email: 'bob@test.com', role: 'USER' })

    const res = await PATCH(makeReq('PATCH', { role: 'USER' }), rp('admin-2'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.role).toBe('USER')
  })

  it('returns 400 when no valid fields provided', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    const res = await PATCH(makeReq('PATCH', { unknownField: 'x' }), rp('user-1'))
    expect(res.status).toBe(400)
  })
})

// ── DELETE /api/admin/users/[id] ──────────────────────────────────────────────
describe('DELETE /api/admin/users/[id]', () => {
  it('returns 403 when not admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_FAIL)
    const res = await DELETE(makeReq('DELETE'), rp('user-1'))
    expect(res.status).toBe(403)
  })

  it('prevents deleting own account', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK) // admin-1 is logged in
    const res = await DELETE(makeReq('DELETE'), rp('admin-1'))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/própria conta/i)
  })

  it('returns 404 when user does not exist', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.findUnique.mockResolvedValueOnce(null)

    const res = await DELETE(makeReq('DELETE'), rp('nonexistent'))
    expect(res.status).toBe(404)
  })

  it('prevents deleting the last admin', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.findUnique.mockResolvedValueOnce({ role: 'ADMIN' })
    mockPrisma.user.count.mockResolvedValueOnce(1) // only 1 admin

    const res = await DELETE(makeReq('DELETE'), rp('other-admin'))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/último administrador/i)
  })

  it('deletes a regular user', async () => {
    mockRequireAdmin.mockResolvedValueOnce(ADMIN_OK)
    mockPrisma.user.findUnique.mockResolvedValueOnce({ role: 'USER' })
    mockPrisma.user.delete.mockResolvedValueOnce({})

    const res = await DELETE(makeReq('DELETE'), rp('user-1'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
  })
})
