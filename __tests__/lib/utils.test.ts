import { formatCurrency, formatDate, formatPercent } from '@/lib/utils'

describe('formatCurrency', () => {
  it('formats a plain number as BRL currency', () => {
    const result = formatCurrency(1234.56)
    expect(result).toContain('1.234,56')
  })

  it('formats zero', () => {
    expect(formatCurrency(0)).toContain('0,00')
  })

  it('formats a Decimal-like object', () => {
    const decimalLike = { toNumber: () => 500 }
    const result = formatCurrency(decimalLike as any)
    expect(result).toContain('500,00')
  })

  it('formats a string number', () => {
    const result = formatCurrency('750')
    expect(result).toContain('750,00')
  })
})

describe('formatDate', () => {
  it('formats a Date object in pt-BR format', () => {
    const date = new Date('2026-06-15T00:00:00.000Z')
    const result = formatDate(date)
    // dd/MM/yyyy format
    expect(result).toMatch(/\d{2}\/\d{2}\/2026/)
  })

  it('formats an ISO string', () => {
    const result = formatDate('2026-06-15T00:00:00.000Z')
    expect(result).toMatch(/\d{2}\/\d{2}\/2026/)
  })
})

describe('formatPercent', () => {
  it('formats 50 as ~50%', () => {
    const result = formatPercent(50)
    expect(result).toContain('50')
    expect(result).toContain('%')
  })

  it('formats 0 as 0%', () => {
    expect(formatPercent(0)).toContain('0')
  })

  it('formats 100 as 100%', () => {
    expect(formatPercent(100)).toContain('100')
  })
})
