import { describe, expect, it } from 'vitest'
import { addDays, diffDays, isISODate, toISO, weekday } from './dates'

describe('fechas', () => {
  it('suma días cruzando meses, bisiestos y cambios de hora', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2)
    expect(diffDays('2026-10-26', '2026-10-24')).toBe(-2)
  })
  it('lunes es 0', () => expect(weekday('2026-12-21')).toBe(0))
  it('usa el día local', () => expect(toISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'))
  it('valida', () => {
    expect(isISODate('2026-02-30')).toBe(false)
    expect(isISODate('2026-2-3')).toBe(false)
    expect(isISODate('2026-02-03')).toBe(true)
  })
})
