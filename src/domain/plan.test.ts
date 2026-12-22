import { describe, expect, it } from 'vitest'
import { addDays, diffDays } from './dates'
import * as P from './plan'
import { act, challenge } from './testkit'
import { DISCIPLINES, type PlanDay } from './types'

const sumOf = (days: PlanDay[], d: string) => days.filter((x) => x.kind === d).reduce((s, x) => s + x.meters, 0)
const count = (days: PlanDay[], d: string) => days.filter((x) => x.kind === d).length
const at = (days: PlanDay[], date: string) => days.find((d) => d.date === date)!

describe('plan automático', () => {
  it('30 días con 8 descansos dan 5 / 9 / 8 sesiones', () => {
    const c = challenge({ restWeekdays: [4, 6] }) // junio de 2026: 4 viernes y 4 domingos
    const days = P.generatePlan(c)
    expect(count(days, 'rest')).toBe(8)
    expect([count(days, 'swim'), count(days, 'bike'), count(days, 'run')]).toEqual([5, 9, 8])
  })
  it('suma exacta, un día por fecha y sin carreras seguidas en muchas configuraciones', () => {
    for (let days = 10; days <= 90; days += 4) {
      for (const restWeekdays of [[], [0], [0, 3], [5, 6], [0, 2, 4]]) {
        const c = challenge({ days, restWeekdays, goals: { swim: 3861 + days, bike: 180_247, run: 42_195 } })
        const plan = P.generatePlan(c)
        expect(plan).toHaveLength(days)
        expect(new Set(plan.map((d) => d.date)).size).toBe(days)
        for (const d of DISCIPLINES) expect(sumOf(plan, d)).toBe(c.goals[d])
        for (let i = 1; i < plan.length; i++) expect(plan[i].kind === 'run' && plan[i - 1].kind === 'run').toBe(false)
      }
    }
  })
  it('sube la carga poco a poco', () => {
    const days = P.generatePlan(challenge())
    for (const d of DISCIPLINES) {
      const m = days.filter((x) => x.kind === d).map((x) => x.meters)
      expect(m).toEqual([...m].sort((a, b) => a - b))
      expect(m.at(-1)! / m[0]).toBeLessThan(1.8)
    }
  })
  it('respeta fechas sueltas de descanso', () => {
    const days = P.generatePlan(challenge({ restWeekdays: [], restDates: ['2026-06-10'] }))
    expect(at(days, '2026-06-10').kind).toBe('rest')
    expect(count(days, 'rest')).toBe(1)
  })
  it('funciona con el mínimo de días', () => {
    const c = challenge({ days: 3, restWeekdays: [] })
    const days = P.generatePlan(c)
    for (const d of DISCIPLINES) expect(sumOf(days, d)).toBe(c.goals[d])
  })
})

describe('redistribución', () => {
  const c = challenge()
  const plan = P.generatePlan(c)
  const first = plan.find((d) => d.kind !== 'rest')!
  const next = addDays(first.date, 1)
  const total = (days: PlanDay[], acts: ReturnType<typeof act>[], today: string) => DISCIPLINES.map((d) =>
    P.totals(acts)[d] + days.filter((x) => x.kind === d && P.isPending(x, acts, today)).reduce((s, x) => s + x.meters, 0))

  it('sin cambios devuelve el mismo plan', () => {
    expect(P.redistribute(plan, [], c.goals, c.startDate)).toEqual(plan)
  })
  it('cumplir exacto no altera lo pendiente', () => {
    expect(P.redistribute(plan, [act(first.date, first.kind as 'bike', first.meters)], c.goals, next)).toEqual(plan)
  })
  it('un día fallado se reparte y el pasado queda congelado', () => {
    const out = P.redistribute(plan, [], c.goals, next)
    expect(at(out, first.date)).toEqual(first)
    expect(total(out, [], next)).toEqual(DISCIPLINES.map((d) => c.goals[d]))
  })
  it('hacer más, menos u otra disciplina cuadra con el objetivo', () => {
    for (const a of [act(first.date, 'bike', 31_234), act(first.date, 'bike', 5_001), act(first.date, 'run', 7_777), act(first.date, 'swim', 1)]) {
      const out = P.redistribute(plan, [a], c.goals, first.date)
      expect(at(out, first.date)).toEqual(first)
      expect(total(out, [a], first.date)).toEqual(DISCIPLINES.map((d) => c.goals[d]))
    }
  })
  it('registrar y borrar devuelve el plan original', () => {
    const changed = P.redistribute(plan, [act(first.date, 'bike', 60_000)], c.goals, first.date)
    expect(changed).not.toEqual(plan)
    expect(P.redistribute(changed, [], c.goals, first.date)).toEqual(plan)
  })
  it('superar el objetivo deja a cero lo pendiente, nunca en negativo', () => {
    const out = P.redistribute(plan, [act(first.date, 'run', 50_000)], c.goals, next)
    expect(out.filter((d) => d.kind === 'run' && d.date >= next).every((d) => d.meters === 0)).toBe(true)
  })
})

describe('cambios manuales', () => {
  const c = challenge()
  const plan = P.generatePlan(c)
  const re = (d: PlanDay[]) => P.redistribute(d, [], c.goals, c.startDate)
  it('mover intercambia dos días y conserva la suma', () => {
    const [a, b] = plan.filter((d) => d.kind !== 'rest')
    const out = re(P.swapDays(plan, a.date, b.date))
    expect(at(out, a.date).kind).toBe(b.kind)
    for (const d of DISCIPLINES) expect(sumOf(out, d)).toBe(c.goals[d])
  })
  it('cambiar disciplina y añadir descanso conserva la suma', () => {
    const run = plan.find((d) => d.kind === 'run')!
    const swapped = re(P.setKind(plan, run.date, 'bike'))
    const rested = re(P.setKind(swapped, plan.find((d) => d.kind === 'swim')!.date, 'rest', true))
    for (const d of DISCIPLINES) expect(sumOf(rested, d)).toBe(c.goals[d])
    expect(rested.filter((d) => d.wellbeing)).toHaveLength(1)
  })
  it('aligerar baja ese día y sube los demás', () => {
    const run = plan.find((d) => d.kind === 'run')!
    const out = re(P.lightenDay(plan, run.date))
    expect(at(out, run.date).meters).toBeLessThan(run.meters * 0.7)
    expect(sumOf(out, 'run')).toBe(c.goals.run)
  })
})

describe('realismo', () => {
  it('el plan por defecto es razonable en todos los niveles', () => {
    for (const level of ['beginner', 'medium', 'advanced'] as const) {
      const c = challenge({ level, restWeekdays: [0, 4] })
      expect(P.findIssues(c, P.generatePlan(c), [], c.startDate)).toEqual([])
    }
  })
  it('avisa y propone alternativas que sí son realistas, sin tocar el original', () => {
    const c = challenge({ days: 16, level: 'beginner', restWeekdays: [0, 2, 4] })
    const plan = P.generatePlan(c)
    const copy = structuredClone({ c, plan })
    const props = P.propose(c, plan, [], c.startDate)
    expect(P.findIssues(c, plan, [], c.startDate).some((i) => i.type === 'tooLong')).toBe(true)
    expect(props.map((p) => p.type)).toContain('moreDays')
    expect(props.map((p) => p.type)).toContain('lessDistance')
    for (const p of props) {
      expect(P.findIssues(p.challenge, p.days, [], c.startDate)).toEqual([])
      for (const d of DISCIPLINES) expect(sumOf(p.days, d)).toBe(p.challenge.goals[d])
    }
    expect({ c, plan }).toEqual(copy)
  })
  it('menos descansos mantiene un máximo de días seguidos', () => {
    const c = challenge({ level: 'beginner', restWeekdays: [0, 2, 4, 6] })
    const p = P.propose(c, P.generatePlan(c), [], c.startDate).find((x) => x.type === 'fewerRests')!
    expect(P.longestActiveRun(p.days)).toBeLessThanOrEqual(P.STREAK_LIMIT.beginner)
  })
  it('con el reto vencido propone días desde hoy y conserva lo hecho', () => {
    const c = challenge()
    const plan = P.generatePlan(c)
    const acts = [act('2026-06-02', 'bike', 100_000)]
    const today = '2026-07-05'
    expect(P.findIssues(c, plan, acts, today).every((i) => i.type === 'unassigned')).toBe(true)
    const p = P.propose(c, plan, acts, today).find((x) => x.type === 'moreDays')!
    expect(p.days.slice(0, 30)).toEqual(plan)
    expect(p.days[30].date).toBe(today)
    expect(diffDays(c.startDate, p.days.at(-1)!.date) + 1).toBe(p.challenge.days)
  })
  it('sin ningún descanso avisa y propone añadirlos', () => {
    const c = challenge({ restWeekdays: [] })
    const plan = P.generatePlan(c)
    expect(P.findIssues(c, plan, [], c.startDate)).toEqual([{ type: 'noRest', days: 30, limit: 7 }])
    const p = P.propose(c, plan, [], c.startDate)
    expect(p[0].type).toBe('moreRests')
    expect(P.findIssues(p[0].challenge, p[0].days, [], c.startDate)).toEqual([])
  })
})
