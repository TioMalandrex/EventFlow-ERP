const mockCompare = jest.fn()
const mockFindUnique = jest.fn()

jest.mock('bcryptjs', () => ({
  compare: (...args: unknown[]) => mockCompare(...args),
}))

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}))

jest.mock('next-auth/providers/credentials', () => ({
  __esModule: true,
  default: (config: unknown) => config,
}))

import { authOptions } from '@/lib/auth'

describe('authOptions credentials authorize', () => {
  const provider = (authOptions.providers?.[0] as { authorize?: (credentials: any) => Promise<any> }) || {}
  const authorize = provider.authorize as (credentials: any) => Promise<any>

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('blocks login for non-approved users', async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: 'u1',
      name: 'Alice',
      email: 'alice@test.com',
      role: 'USER',
      approved: false,
      passwordHash: 'hash',
    })
    mockCompare.mockResolvedValueOnce(true)

    await expect(authorize({ email: 'alice@test.com', password: 'secret123' })).rejects.toThrow('ACCOUNT_NOT_APPROVED')
  })

  it('allows login for approved users with valid credentials', async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: 'u1',
      name: 'Alice',
      email: 'alice@test.com',
      role: 'USER',
      approved: true,
      passwordHash: 'hash',
    })
    mockCompare.mockResolvedValueOnce(true)

    const result = await authorize({ email: 'alice@test.com', password: 'secret123' })
    expect(result).toEqual({
      id: 'u1',
      name: 'Alice',
      email: 'alice@test.com',
      role: 'USER',
    })
  })
})
