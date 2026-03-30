/**
 * Tests for auth helper functions: getUserId, getOwnedEvent, requireAdmin.
 * We mock `next-auth`'s getServerSession and `@/lib/prisma` directly.
 */

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
  },
  event: {
    findUnique: jest.fn(),
  },
}
jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ── next-auth mock ─────────────────────────────────────────────────────────────
const mockGetServerSession = jest.fn()
jest.mock('next-auth', () => ({ getServerSession: (...args: unknown[]) => mockGetServerSession(...args) }))
// Stub auth options import – the actual options don't matter here
jest.mock('@/lib/auth', () => ({ authOptions: {} }))
// Stub credentials provider
jest.mock('next-auth/providers/credentials', () => ({ default: jest.fn() }))

// Import AFTER mocks
import { getUserId, getOwnedEvent, requireAdmin } from '@/lib/api-auth'

// ── helpers ────────────────────────────────────────────────────────────────────
const session = (role = 'USER') => ({ user: { id: 'user-1', email: 't@t.com', name: 'T', role } })

async function status(r: { response?: Response }) {
  return (r as any).response?.status ?? null
}

describe('getUserId', () => {
  it('returns 401 when there is no session', async () => {
    mockGetServerSession.mockResolvedValueOnce(null)
    const result = await getUserId()
    expect('response' in result).toBe(true)
    expect(await status(result as any)).toBe(401)
  })

  it('returns userId when session is present', async () => {
    mockGetServerSession.mockResolvedValueOnce(session())
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1', approved: true })
    const result = await getUserId()
    expect('userId' in result).toBe(true)
    expect((result as any).userId).toBe('user-1')
  })

  it('returns 403 when session user is blocked', async () => {
    mockGetServerSession.mockResolvedValueOnce(session())
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1', approved: false })
    const result = await getUserId()
    expect('response' in result).toBe(true)
    expect(await status(result as any)).toBe(403)
  })
})

describe('getOwnedEvent', () => {
  it('returns 404 when event does not exist', async () => {
    mockPrisma.event.findUnique.mockResolvedValueOnce(null)
    const result = await getOwnedEvent('bad-id', 'user-1')
    expect('response' in result).toBe(true)
    expect(await status(result as any)).toBe(404)
  })

  it('returns 403 when event belongs to a different user', async () => {
    mockPrisma.event.findUnique.mockResolvedValueOnce({ id: 'event-1', userId: 'other-user' })
    const result = await getOwnedEvent('event-1', 'user-1')
    expect('response' in result).toBe(true)
    expect(await status(result as any)).toBe(403)
  })

  it('returns event when ownership matches', async () => {
    const event = { id: 'event-1', userId: 'user-1', name: 'My Event' }
    mockPrisma.event.findUnique.mockResolvedValueOnce(event)
    const result = await getOwnedEvent('event-1', 'user-1')
    expect('event' in result).toBe(true)
    expect((result as any).event.id).toBe('event-1')
  })
})

describe('requireAdmin', () => {
  it('returns 401 when there is no session', async () => {
    mockGetServerSession.mockResolvedValueOnce(null)
    const result = await requireAdmin()
    expect(await status(result as any)).toBe(401)
  })

  it('returns 403 when user is not ADMIN', async () => {
    mockGetServerSession.mockResolvedValueOnce(session('USER'))
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1', role: 'USER', approved: true })
    const result = await requireAdmin()
    expect(await status(result as any)).toBe(403)
  })

  it('returns userId when user is ADMIN', async () => {
    mockGetServerSession.mockResolvedValueOnce(session('ADMIN'))
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1', role: 'ADMIN', approved: true })
    const result = await requireAdmin()
    expect('userId' in result).toBe(true)
    expect((result as any).userId).toBe('user-1')
  })

  it('returns 403 when admin session user is blocked', async () => {
    mockGetServerSession.mockResolvedValueOnce(session('ADMIN'))
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1', role: 'ADMIN', approved: false })
    const result = await requireAdmin()
    expect(await status(result as any)).toBe(403)
  })
})
