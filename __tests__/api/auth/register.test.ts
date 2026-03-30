/**
 * Tests for POST /api/auth/register
 */

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ── bcryptjs mock (avoid expensive hashing in tests) ──────────────────────────
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
}))

import { POST } from '@/app/api/auth/register/route'
import { NextRequest } from 'next/server'

function req(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/auth/register', () => {
  it('returns 400 when fields are missing', async () => {
    const res = await POST(req({ name: 'Alice' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toBeTruthy()
  })

  it('returns 400 when password is too short', async () => {
    const res = await POST(req({ name: 'Alice', email: 'alice@test.com', password: '123' }))
    expect(res.status).toBe(400)
  })

  it('returns 409 when email already exists', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'u1' })
    const res = await POST(req({ name: 'Alice', email: 'alice@test.com', password: 'secret123' }))
    expect(res.status).toBe(409)
  })

  it('creates a new user and returns 201', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null)
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 'u1',
      name: 'Alice',
      email: 'alice@test.com',
    })

    const res = await POST(req({ name: 'Alice', email: 'alice@test.com', password: 'secret123' }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.email).toBe('alice@test.com')
    expect(body.id).toBe('u1')
    expect(body.message).toMatch(/aguarde aprovação/i)
    // password hash must NOT be exposed
    expect(body.passwordHash).toBeUndefined()
    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          approved: false,
        }),
      })
    )
  })

  it('lowercases the email', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null)
    mockPrisma.user.create.mockResolvedValueOnce({ id: 'u2', name: 'Bob', email: 'bob@test.com' })

    await POST(req({ name: 'Bob', email: 'BOB@TEST.COM', password: 'secret123' }))

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'bob@test.com' },
    })
  })
})
