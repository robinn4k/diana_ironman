import { describe, expect, it } from 'vitest'
import { checkPlausible, formatDistance, formatDuration, formatPace, fromMeters, parseDecimal, toMeters } from './units'

describe('unidades', () => {
  it('acepta coma y punto', () => {
    expect(parseDecimal('5,3')).toBe(5.3)
    expect(parseDecimal('5.3')).toBe(5.3)
    expect(parseDecimal(' 1.234,5 ')).toBe(1234.5)
    expect(parseDecimal('1,234.5')).toBe(1234.5)
    expect(parseDecimal(',5')).toBe(0.5)
    expect(parseDecimal('5,')).toBe(5)
  })
  it('rechaza lo que no es un número', () => {
    for (const s of ['', ',', 'abc', '-3', '1e5', '5km', '1.2.3']) expect(parseDecimal(s)).toBeNull()
  })
  it('convierte solo al mostrar', () => {
    expect(toMeters(26.2, 'mi')).toBe(42165)
    expect(toMeters(5.3, 'km')).toBe(5300)
    expect(fromMeters(180246, 'mi')).toBeCloseTo(112, 1)
    expect(toMeters(fromMeters(5312, 'mi'), 'mi')).toBe(5312)
  })
  it('formatea', () => {
    expect(formatDistance(772, 'km', 'swim')).toBe('772 m')
    expect(formatDistance(42195, 'km', 'run')).toBe('42,2 km')
    expect(formatDuration(3725)).toBe('1:02:05')
    expect(formatDuration(59.6)).toBe('1:00')
    expect(formatPace('run', 5000, 1500, 'km')).toBe('5:00 /km')
    expect(formatPace('swim', 1000, 1200, 'km')).toBe('2:00 /100 m')
    expect(formatPace('bike', 20000, 3600, 'km')).toBe('20 km/h')
  })
  it('detecta posibles erratas', () => {
    expect(checkPlausible('run', 5300, 1800)).toBeNull()
    expect(checkPlausible('run', 53000, 1800)).toBe('tooFast')
    expect(checkPlausible('bike', 2000, 3600)).toBe('tooSlow')
    expect(checkPlausible('swim', 77200, 0)).toBe('tooLong')
  })
})
