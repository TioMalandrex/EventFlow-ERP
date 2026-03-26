/**
 * Shared mock helpers for tests.
 */

/** Create a Prisma-like Decimal object */
export function d(n: number) {
  return { toNumber: () => n, toString: () => String(n) }
}

/** Mock authenticated session */
export const mockSession = (role = 'USER', id = 'user-1') => ({
  user: { id, email: 'test@test.com', name: 'Test User', role },
})

/** Mock admin session */
export const mockAdminSession = () => mockSession('ADMIN', 'admin-1')

/** Base mock event */
export const mockEvent = (overrides: Record<string, unknown> = {}) => ({
  id: 'event-1',
  userId: 'user-1',
  name: 'Test Event',
  date: new Date('2026-06-01'),
  venue: 'Test Venue',
  anchorCapacity: 1000,
  status: 'SETUP',
  budgetCeiling: d(50000),
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  ...overrides,
})

/** Mock NextRequest helper */
export function makeRequest(
  url: string,
  options: {
    method?: string
    body?: unknown
    headers?: Record<string, string>
  } = {}
) {
  const { NextRequest } = require('next/server')
  return new NextRequest(url, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  })
}

/** Build route params as Next.js 15 expects (Promise) */
export function params<T extends Record<string, string>>(p: T): { params: Promise<T> } {
  return { params: Promise.resolve(p) }
}

/** Build prisma mock object with common models */
export function buildPrismaMock() {
  return {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      upsert: jest.fn(),
      groupBy: jest.fn(),
    },
    event: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    sector: {
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    lot: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    sale: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    cost: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    cashFlowEntry: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    courtesyQuota: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    courtesy: {
      create: jest.fn(),
    },
    barItem: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    staffMember: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    asset: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    supplierToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  }
}
