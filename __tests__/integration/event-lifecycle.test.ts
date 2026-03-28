/**
 * Full event lifecycle integration test
 * ─────────────────────────────────────────────────────────────────────────────
 * This test walks through the complete lifecycle of an event in EventFlow:
 *
 *   1. Create event (status: SETUP)
 *   2. Add sector + lot (setup ticketing)
 *   3. Open sales: transition to SELLING
 *   4. Record ticket sales (manual + import)
 *   5. Add costs (FORECAST → PROVISIONED → PAID)
 *   6. Add cashflow entries
 *   7. Transition to DAY_OF
 *   8. Staff checkin / checkout
 *   9. Bar item sold update
 *  10. Add courtesy quotas and issue courtesies
 *  11. Close event: transition to CLOSED
 *  12. Verify final metrics
 *
 * Each step mocks its Prisma call and route handler independently, simulating
 * a realistic production flow.
 */

// ── api-auth mock: always authenticated as user-1 ────────────────────────────
const mockGetUserId = jest.fn()
const mockGetOwnedEvent = jest.fn()

jest.mock('@/lib/api-auth', () => ({
  getUserId: (...a: unknown[]) => mockGetUserId(...a),
  getOwnedEvent: (...a: unknown[]) => mockGetOwnedEvent(...a),
  requireAdmin: jest.fn(),
}))

// ── Prisma mock ────────────────────────────────────────────────────────────────
const mockTransaction = jest.fn()
const mockPrisma = {
  event: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  sector: { create: jest.fn(), findMany: jest.fn() },
  lot: { create: jest.fn(), count: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  sale: { create: jest.fn() },
  cost: { create: jest.fn(), findMany: jest.fn(), update: jest.fn(), delete: jest.fn() },
  cashFlowEntry: { create: jest.fn(), findMany: jest.fn(), update: jest.fn(), delete: jest.fn() },
  courtesyQuota: { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  courtesy: { create: jest.fn() },
  barItem: { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  staffMember: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
  $transaction: (...a: unknown[]) => mockTransaction(...a),
}

jest.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))
jest.mock('bcryptjs', () => ({ hash: jest.fn().mockResolvedValue('x'), compare: jest.fn().mockResolvedValue(true) }))

// ── Route handlers ─────────────────────────────────────────────────────────────
import { POST as createEvent, GET as listEvents } from '@/app/api/events/route'
import { GET as getEvent, PUT as updateEvent } from '@/app/api/events/[id]/route'
import { POST as createSector } from '@/app/api/events/[id]/sectors/route'
import { POST as createLot } from '@/app/api/events/[id]/sectors/[sectorId]/lots/route'
import { POST as createSale } from '@/app/api/events/[id]/sales/route'
import { POST as importSales } from '@/app/api/events/[id]/import/route'
import { POST as createCost } from '@/app/api/events/[id]/costs/route'
import { PUT as updateCost } from '@/app/api/events/[id]/costs/[costId]/route'
import { POST as createCashflow } from '@/app/api/events/[id]/cashflow/route'
import { POST as createCourtesy } from '@/app/api/events/[id]/courtesies/route'
import { POST as manageStaff } from '@/app/api/events/[id]/staff/route'
import { POST as manageBar } from '@/app/api/events/[id]/bar/route'
import { GET as getMetrics } from '@/app/api/events/[id]/metrics/route'

import { NextRequest } from 'next/server'

// ── Helpers ────────────────────────────────────────────────────────────────────
function d(n: number) { return { toNumber: () => n } }

function req(url: string, method: string, body: Record<string, unknown>) {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const EID = 'event-1'
const SID = 'sector-1'
const LID = 'lot-1'
const BASE_URL = 'http://localhost'

const rp = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ id: EID, ...extra }),
})

// ── Lifecycle test ──────────────────────────────────────────────────────────────
describe('Full event lifecycle: SETUP → SELLING → DAY_OF → CLOSED', () => {

  beforeEach(() => {
    mockGetUserId.mockResolvedValue({ userId: 'user-1' })
    mockGetOwnedEvent.mockImplementation((_id: string, _userId: string) =>
      Promise.resolve({ event: { id: 'event-1', userId: 'user-1' } })
    )
  })

  // STEP 1: Create event
  it('1. Creates a new event in SETUP status', async () => {
    mockPrisma.event.create.mockResolvedValueOnce({
      id: EID,
      userId: 'user-1',
      name: 'Festival Rock 2026',
      date: new Date('2026-08-01'),
      venue: 'Arena São Paulo',
      anchorCapacity: 5000,
      status: 'SETUP',
      budgetCeiling: d(200000),
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const res = await createEvent(
      req(BASE_URL, 'POST', { name: 'Festival Rock 2026', date: '2026-08-01', venue: 'Arena São Paulo', anchorCapacity: 5000, budgetCeiling: 200000 })
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('SETUP')
    expect(body.name).toBe('Festival Rock 2026')
    expect(body.budgetCeiling).toBe(200000)
  })

  // STEP 2: Add sector
  it('2. Creates a sector (Pista)', async () => {
    mockPrisma.sector.create.mockResolvedValueOnce({ id: SID, eventId: EID, name: 'Pista', lots: [] })

    const res = await createSector(req(BASE_URL, 'POST', { name: 'Pista' }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Pista')
  })

  // STEP 3: Add lot to sector
  it('3. Creates a lot (Lote 1) with price and quantity', async () => {
    mockPrisma.lot.count.mockResolvedValueOnce(0)
    mockPrisma.lot.create.mockResolvedValueOnce({
      id: LID,
      sectorId: SID,
      name: 'Lote 1',
      price: d(80),
      quantity: 1000,
      sold: 0,
      status: 'ACTIVE',
      order: 1,
    })

    const res = await createLot(
      req(BASE_URL, 'POST', { name: 'Lote 1', price: 80, quantity: 1000 }),
      rp({ sectorId: SID }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.price).toBe(80)
    expect(body.quantity).toBe(1000)
    expect(body.order).toBe(1)
  })

  // STEP 4: Transition to SELLING
  it('4. Transitions event to SELLING status', async () => {
    mockPrisma.event.update.mockResolvedValueOnce({
      id: EID, name: 'Festival Rock 2026', date: new Date('2026-08-01'), venue: 'Arena São Paulo',
      anchorCapacity: 5000, status: 'SELLING', budgetCeiling: d(200000),
      userId: 'user-1', createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await updateEvent(req(BASE_URL, 'PUT', { status: 'SELLING' }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('SELLING')
  })

  // STEP 5: Record manual sale
  it('5. Records a manual ticket sale (updates lot sold count)', async () => {
    const saleRecord = {
      id: 'sale-1', lotId: LID, quantity: 200,
      grossValue: d(16000), platformFee: d(800), netValue: d(15200),
      source: 'MANUAL', importedAt: new Date(),
    }
    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create.mockResolvedValueOnce(saleRecord)
      mockPrisma.lot.update.mockResolvedValueOnce({})
      return fn({ sale: { create: mockPrisma.sale.create }, lot: { update: mockPrisma.lot.update } })
    })

    const res = await createSale(
      req(BASE_URL, 'POST', { lotId: LID, quantity: 200, grossValue: 16000, platformFee: 800, netValue: 15200 }),
      rp(),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.quantity).toBe(200)
    expect(body.grossValue).toBe(16000)
    expect(body.source).toBe('MANUAL')
  })

  // STEP 6: Import CSV sales
  it('6. Imports additional sales from CSV (400 more tickets)', async () => {
    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.sale.create.mockResolvedValue({ id: 's-csv' })
      mockPrisma.lot.update.mockResolvedValue({})
      return fn({ sale: { create: mockPrisma.sale.create }, lot: { update: mockPrisma.lot.update } })
    })

    const rows = Array.from({ length: 4 }, (_, i) => ({
      lotId: LID, quantity: 100, grossValue: 8000, platformFee: 400, netValue: 7600,
    }))

    const res = await importSales(req(BASE_URL, 'POST', { rows }), rp())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.imported).toBe(4)
  })

  // STEP 7: Add forecast cost
  it('7. Adds a FORECAST cost (sound system)', async () => {
    mockPrisma.cost.create.mockResolvedValueOnce({
      id: 'cost-1', eventId: EID, description: 'Sound System', vendor: 'AudioPro',
      forecast: d(30000), provisioned: null, paid: null, status: 'FORECAST',
      dueDate: null, paymentDate: null, receiptUrl: null, categoryId: null,
      createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await createCost(
      req(BASE_URL, 'POST', { description: 'Sound System', vendor: 'AudioPro', forecast: 30000 }),
      rp(),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('FORECAST')
    expect(body.forecast).toBe(30000)
  })

  // STEP 8: Provision cost
  it('8. Moves cost from FORECAST to PROVISIONED', async () => {
    mockPrisma.cost.update.mockResolvedValueOnce({
      id: 'cost-1', eventId: EID, description: 'Sound System', vendor: 'AudioPro',
      forecast: d(30000), provisioned: d(29000), paid: null, status: 'PROVISIONED',
      dueDate: null, paymentDate: null, receiptUrl: null, categoryId: null,
      createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await updateCost(
      req(BASE_URL, 'PUT', { status: 'PROVISIONED', provisioned: 29000 }),
      rp({ costId: 'cost-1' }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('PROVISIONED')
    expect(body.provisioned).toBe(29000)
  })

  // STEP 9: Add cashflow entry
  it('9. Adds a cashflow OUTFLOW entry (cost payment)', async () => {
    mockPrisma.cashFlowEntry.create.mockResolvedValueOnce({
      id: 'cf-1', eventId: EID, type: 'OUTFLOW', description: 'Sound System Payment',
      amount: d(29000), dueDate: new Date('2026-07-15'), isPaid: false,
    })

    const res = await createCashflow(
      req(BASE_URL, 'POST', { type: 'OUTFLOW', description: 'Sound System Payment', amount: 29000, dueDate: '2026-07-15' }),
      rp(),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.type).toBe('OUTFLOW')
    expect(body.amount).toBe(29000)
  })

  // STEP 10: Transition to DAY_OF
  it('10. Transitions event to DAY_OF status', async () => {
    mockPrisma.event.update.mockResolvedValueOnce({
      id: EID, name: 'Festival Rock 2026', date: new Date('2026-08-01'), venue: 'Arena São Paulo',
      anchorCapacity: 5000, status: 'DAY_OF', budgetCeiling: d(200000),
      userId: 'user-1', createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await updateEvent(req(BASE_URL, 'PUT', { status: 'DAY_OF' }), rp())
    const body = await res.json()
    expect(body.status).toBe('DAY_OF')
  })

  // STEP 11: Staff checkin
  it('11. Checks in a staff member', async () => {
    mockPrisma.staffMember.update.mockResolvedValueOnce({
      id: 'staff-1', eventId: EID, name: 'João', role: 'Security',
      hourlyRate: d(60), hoursWorked: null, checkedIn: true,
      checkInAt: new Date(), checkOutAt: null,
    })

    const res = await manageStaff(req(BASE_URL, 'POST', { action: 'checkin', id: 'staff-1' }), rp())
    const body = await res.json()
    expect(body.checkedIn).toBe(true)
  })

  // STEP 12: Staff checkout (calculates hours)
  it('12. Checks out a staff member and calculates hours worked', async () => {
    const checkInAt = new Date(Date.now() - 6 * 60 * 60 * 1000) // 6 hours ago
    mockPrisma.staffMember.findUnique.mockResolvedValueOnce({
      id: 'staff-1', eventId: EID, name: 'João', role: 'Security',
      hourlyRate: d(60), hoursWorked: null, checkedIn: true,
      checkInAt, checkOutAt: null,
    })
    mockPrisma.staffMember.update.mockResolvedValueOnce({
      id: 'staff-1', eventId: EID, name: 'João', role: 'Security',
      hourlyRate: d(60), hoursWorked: d(6), checkedIn: false,
      checkInAt, checkOutAt: new Date(),
    })

    const res = await manageStaff(req(BASE_URL, 'POST', { action: 'checkout', id: 'staff-1' }), rp())
    const body = await res.json()
    expect(body.checkedIn).toBe(false)
    expect(body.hoursWorked).toBe(6)
  })

  // STEP 13: Bar sold update
  it('13. Updates bar item sold quantities', async () => {
    mockPrisma.barItem.update.mockResolvedValueOnce({
      id: 'bar-1', eventId: EID, name: 'Cerveja', purchasedQty: 500,
      purchasedCost: d(2500), soldQty: 420, soldRevenue: d(4200),
    })

    const res = await manageBar(
      req(BASE_URL, 'POST', { action: 'update_sold', id: 'bar-1', soldQty: 420, soldRevenue: 4200 }),
      rp(),
    )
    const body = await res.json()
    expect(body.soldQty).toBe(420)
    expect(body.soldRevenue).toBe(4200)
  })

  // STEP 14: Issue courtesy
  it('14. Issues a courtesy pass via transaction', async () => {
    const courtesyRecord = { id: 'c-1', quotaId: 'quota-1', name: 'VIP Guest', overhead: d(0), issuedAt: new Date() }
    mockTransaction.mockImplementationOnce(async (fn: Function) => {
      mockPrisma.courtesy.create.mockResolvedValueOnce(courtesyRecord)
      mockPrisma.courtesyQuota.update.mockResolvedValueOnce({})
      return fn({ courtesy: { create: mockPrisma.courtesy.create }, courtesyQuota: { update: mockPrisma.courtesyQuota.update } })
    })

    const res = await createCourtesy(
      req(BASE_URL, 'POST', { type: 'courtesy', quotaId: 'quota-1', name: 'VIP Guest', overhead: 0 }),
      rp(),
    )
    const body = await res.json()
    expect(body.name).toBe('VIP Guest')
  })

  // STEP 15: Close event
  it('15. Transitions event to CLOSED status', async () => {
    mockPrisma.event.update.mockResolvedValueOnce({
      id: EID, name: 'Festival Rock 2026', date: new Date('2026-08-01'), venue: 'Arena São Paulo',
      anchorCapacity: 5000, status: 'CLOSED', budgetCeiling: d(200000),
      userId: 'user-1', createdAt: new Date(), updatedAt: new Date(),
    })

    const res = await updateEvent(req(BASE_URL, 'PUT', { status: 'CLOSED' }), rp())
    const body = await res.json()
    expect(body.status).toBe('CLOSED')
  })

  // STEP 16: Verify final metrics
  it('16. Verifies final metrics reflect the full lifecycle', async () => {
    mockPrisma.event.findUnique.mockResolvedValueOnce({
      id: EID,
      budgetCeiling: d(200000),
      sectors: [
        {
          id: SID,
          lots: [
            {
              id: LID,
              quantity: 1000,
              sold: 600,
              sales: [
                { grossValue: d(16000), netValue: d(15200) },
                { grossValue: d(32000), netValue: d(30400) },
              ],
            },
          ],
        },
      ],
      costs: [
        { forecast: d(30000), provisioned: d(29000), paid: d(29000) },
        { forecast: d(10000), provisioned: null, paid: null },
      ],
      courtesyQuotas: [
        { usedSlots: 5, courtesies: [{ overhead: d(0) }] },
      ],
      barItems: [{ soldRevenue: d(4200), purchasedCost: d(2500) }],
      staffMembers: [
        { hourlyRate: d(60), hoursWorked: d(6) },
      ],
    })

    const res = await getMetrics(new NextRequest(BASE_URL), rp())
    expect(res.status).toBe(200)
    const body = await res.json()

    // Revenue: 16000 + 32000 = 48000 gross
    expect(body.revenue.gross).toBe(48000)
    expect(body.revenue.ticketsSold).toBe(600)
    expect(body.revenue.capacity).toBe(1000)
    expect(body.revenue.occupancyRate).toBeCloseTo(60)

    // Costs: 30000 + 10000 = 40000 forecast
    expect(body.costs.forecast).toBe(40000)
    expect(body.costs.paid).toBe(29000)

    // Bar margin: 4200 - 2500 = 1700
    expect(body.bar.margin).toBe(1700)

    // Staff cost: 60 * 6 = 360
    expect(body.staff.cost).toBe(360)

    // Summary gross margin: 48000 - 40000 = 8000
    expect(body.summary.grossMargin).toBe(8000)
    expect(body.summary.budgetCeiling).toBe(200000)
    expect(body.summary.budgetRemaining).toBe(200000 - 40000)
  })
})
