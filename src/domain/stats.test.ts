import { describe, expect, it } from 'vitest'
import { generatePlan } from './plan'
import { estimateEnd, progressCurve, records } from './stats'
import { act, challenge } from './testkit'

describe('progreso', () => {
  const c = challenge()
  const days = generatePlan(c)
  it('la curva prevista termina en 100 % y la real se corta hoy', () => {
    const curve = progressCurve(c, days, [act('2026-06-02', 'run', 42_195)], '2026-06-03', 'all')
    expect(curve.at(-1)!.planned).toBeCloseTo(1)
    expect(curve[0].real).toBe(0)
    expect(curve[1].real).toBeCloseTo(1 / 3)
    expect(curve[3].real).toBeNull()
  })
  it('estima el final al ritmo actual', () => {
    expect(estimateEnd(c, [act('2026-06-01', 'run', 42_195)], '2026-06-02')).toBeNull()
    expect(estimateEnd(c, [act('2026-06-01', 'run', 42_195)], '2026-06-10')).toBe('2026-06-30')
  })
  it('los récords ignoran sesiones minúsculas para el ritmo', () => {
    const a = act('2026-06-01', 'run', 500, { seconds: 60 })
    const b = act('2026-06-02', 'run', 5000, { seconds: 1500 })
    expect(records([a, b], 'run')).toEqual({ longest: b, fastest: b })
  })
})
