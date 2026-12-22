import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import * as G from './game'
import { generatePlan, redistribute, setKind } from './plan'
import type { DayStatus } from './status'
import { act, challenge } from './testkit'
import type { Activity, Discipline, PlanDay } from './types'

const c = challenge()
const plan = generatePlan(c)
const game = (activities: Activity[], today: string, days: PlanDay[] = plan, backups: string[] = []) =>
  G.computeGame({ challenge: { ...c, missions: G.fillMissions([], c, days, today) }, days, activities, backups, today })
const perfect = (until: string) => plan.filter((d) => d.kind !== 'rest' && d.date <= until).map((d) => act(d.date, d.kind as Discipline, d.meters))
const seq = (s: string) => {
  const map: Record<string, DayStatus> = { d: 'done', x: 'missed', p: 'partial', r: 'rest', u: 'restUsed', f: 'free' }
  return G.computeStreak([...s].map((k, i) => ({ date: addDays('2026-06-01', i), status: map[k] })), addDays('2026-06-01', s.length))
}

describe('XP', () => {
  it('10 % de cualquier disciplina vale 100 XP', () => {
    expect(game([act('2026-06-01', 'run', 4220)], '2026-06-01').lines.find((l) => l.id === 'run')!.xp).toBe(100)
    expect(game([act('2026-06-01', 'bike', 18_025)], '2026-06-01').lines.find((l) => l.id === 'bike')!.xp).toBe(100)
  })
  it('pasarse del 100 % no da más', () => {
    expect(game([act('2026-06-01', 'run', 99_000)], '2026-06-01').lines.find((l) => l.id === 'run')!.xp).toBe(1000)
  })
  it('partir una distancia en trozos no da XP extra', () => {
    const whole = game([act('2026-06-02', 'run', 5000)], '2026-06-02')
    const parts = game(Array.from({ length: 50 }, () => act('2026-06-02', 'run', 100)), '2026-06-02')
    expect(parts.lines.find((l) => l.id === 'run')).toEqual(whole.lines.find((l) => l.id === 'run'))
  })
  it('solo con las distancias se llega al nivel 10', () => {
    const g = game([act('2026-06-02', 'run', c.goals.run), act('2026-06-02', 'swim', c.goals.swim), act('2026-06-02', 'bike', c.goals.bike)], '2026-06-02')
    expect(g.lines.slice(0, 3).reduce((s, l) => s + l.xp, 0)).toBe(3000)
    expect(g.level.level).toBe(10)
    expect(g.finished).toBe(true)
  })
  it('borrar y volver a añadir deja lo mismo', () => {
    const acts = perfect('2026-06-12')
    const before = game(acts, '2026-06-12')
    const without = game(acts.slice(1), '2026-06-12')
    expect(without.xp).toBeLessThan(before.xp)
    expect(game([...acts.slice(1), acts[0]], '2026-06-12')).toEqual(before)
  })
  it('un descanso da 20 XP al terminar, no si se entrena ni si es por molestias', () => {
    const rests = (days: PlanDay[], acts: Activity[] = []) => game(acts, '2026-06-02', days).lines.find((l) => l.id === 'rests')!.xp
    expect(plan[0].kind).toBe('rest')
    expect(game([], '2026-06-01').lines.find((l) => l.id === 'rests')!.xp).toBe(0)
    expect(rests(plan)).toBe(20)
    expect(rests(plan, [act('2026-06-01', 'run', 100)])).toBe(0)
    expect(rests(plan.map((d, i) => (i ? d : { ...d, wellbeing: true })))).toBe(0)
  })
  it('la suma de las líneas es el total', () => {
    const g = game(perfect('2026-06-30'), '2026-07-01')
    expect(g.lines.reduce((s, l) => s + l.xp, 0)).toBe(g.xp)
  })
})

describe('niveles', () => {
  it('cambia justo en el umbral', () => {
    expect(G.LEVEL_XP).toHaveLength(10)
    expect(G.levelFor(99).level).toBe(1)
    expect(G.levelFor(100).level).toBe(2)
    expect(G.levelFor(2999).level).toBe(9)
    expect(G.levelFor(3000)).toMatchObject({ level: 10, next: null, progress: 1 })
    expect(G.levelFor(9000).level).toBe(10)
  })
})

describe('racha y escudos', () => {
  it('sube con días cumplidos y descansos', () => expect(seq('drd')).toMatchObject({ current: 3, best: 3, shields: 2 }))
  it('dos escudos protegen dos fallos y el tercero la rompe', () => {
    expect(seq('ddxxd')).toMatchObject({ current: 3, shields: 0, shielded: ['2026-06-03', '2026-06-04'], broken: false })
    expect(seq('ddxxx')).toMatchObject({ current: 0, best: 2, shields: 0, broken: true })
    expect(seq('ddxxxd')).toMatchObject({ current: 1, best: 2, broken: false })
  })
  it('gana uno cada 7 días con un máximo de 3', () => {
    expect(seq('ddddddd').shields).toBe(3)
    expect(seq('d'.repeat(21)).shields).toBe(3)
    expect(seq('xxddddddd').shields).toBe(1)
  })
  it('menos del 80 % gasta escudo; entrenar en descanso ni suma ni rompe', () => {
    expect(seq('dp')).toMatchObject({ current: 1, shields: 1 })
    expect(seq('du')).toMatchObject({ current: 1, shields: 2 })
  })
  it('hoy pendiente no resta y hoy cumplido ya suma', () => {
    const day = plan.find((d) => d.kind !== 'rest')!
    const kind = day.kind as Discipline
    expect(game([], day.date).streak).toMatchObject({ current: 1, shields: 2 })
    expect(game([act(day.date, kind, Math.ceil(day.meters * 0.8))], day.date).streak.current).toBe(2)
    expect(game([act(day.date, kind, Math.floor(day.meters * 0.79))], day.date).streak).toMatchObject({ current: 1, shields: 2 })
  })
  it('un descanso por molestias no rompe la racha ni gasta escudo', () => {
    const day = plan.find((d) => d.kind !== 'rest')!
    const days = redistribute(setKind(plan, day.date, 'rest', true), [], c.goals, day.date)
    expect(game([], addDays(day.date, 1), days).streak).toMatchObject({ current: 2, shields: 2 })
  })
  it('registrar tarde un día fallado lo repara', () => {
    const until = '2026-06-10'
    const acts = perfect(until)
    expect(game(acts.slice(1), until).streak.shielded).toHaveLength(1)
    expect(game(acts, until).streak.shielded).toHaveLength(0)
  })
})

describe('misiones', () => {
  it('3 por semana, con la cola unida a la última', () => {
    const w = G.fillMissions([], c, plan, '2026-06-30')
    expect(w.map((x) => [x.start, x.end])).toEqual([['2026-06-01', '2026-06-07'], ['2026-06-08', '2026-06-14'], ['2026-06-15', '2026-06-21'], ['2026-06-22', '2026-06-30']])
    expect(w.every((x) => x.items.length === 3 && new Set(x.items.map((i) => i.id)).size === 3)).toBe(true)
  })
  it('las semanas ya elegidas no cambian y las futuras no se eligen antes', () => {
    const one = G.fillMissions([], c, plan, '2026-06-03')
    expect(one).toHaveLength(1)
    expect(G.fillMissions(one, c, plan, '2026-06-07')).toBe(one)
    expect(G.fillMissions(one, c, plan, '2026-06-08')[0]).toBe(one[0])
  })
  it('nunca pide más sesiones de las planificadas', () => {
    for (const w of G.fillMissions([], c, plan, '2026-06-30')) for (const i of w.items) {
      const n = plan.filter((d) => d.date >= w.start && d.date <= w.end && d.kind === (i.id === 'rests' ? 'rest' : i.id)).length
      if (['swim', 'bike', 'run', 'rests'].includes(i.id)) expect(i.target).toBe(n)
    }
  })
  it('cumplir el plan sin pasarse completa la misión; si el plan baja, la misión también', () => {
    const g = game(perfect('2026-06-07'), '2026-06-08')
    expect(g.weeks[0].missions.slice(0, 2).map((m) => m.state)).toEqual(['done', 'done'])
    const swims = plan.filter((d) => d.kind === 'swim' && d.date <= '2026-06-07')
    const missions = G.fillMissions([], c, plan, '2026-06-01')
    const days = swims.reduce((p, s) => setKind(p, s.date, 'rest', true), plan)
    const w = G.computeGame({ challenge: { ...c, missions }, days, activities: [], backups: [], today: '2026-06-08' }).weeks[0]
    expect(w.missions[0].state).toBe('waived')
  })
  it('pasarse no cuenta para "ni más ni menos"', () => {
    const missions = [{ start: '2026-06-01', end: '2026-06-07', items: [{ id: 'steady', target: 1 }] }]
    const d = plan.find((x) => x.kind !== 'rest')!
    const run = (k: number) => G.computeGame({ challenge: { ...c, missions }, days: plan, backups: [], today: d.date,
      activities: [act(d.date, d.kind as Discipline, Math.round(d.meters * k))] }).weeks[0].missions[0].state
    expect([run(0.9), run(1.5)]).toEqual(['done', 'active'])
  })
})

describe('logros', () => {
  const ids = (g: G.Game) => g.achievements.filter((a) => a.unlocked).map((a) => a.id)
  it('empieza sin ninguno', () => expect(ids(game([], '2026-06-01'))).toEqual([]))
  it('se pierden al borrar la actividad que los daba', () => {
    const a = act('2026-06-02', 'swim', 825, { pool: { laps: 33, length: 25 } })
    expect(ids(game([a], '2026-06-02'))).toEqual(expect.arrayContaining(['first', 'firstSwim', 'oddLaps']))
    expect(ids(game([], '2026-06-02'))).toEqual([])
  })
  it('volver tras un fallo', () => {
    const [a, b] = plan.filter((d) => d.kind !== 'rest')
    expect(ids(game([act(b.date, b.kind as Discipline, b.meters)], b.date))).toContain('comeback')
    expect(ids(game([act(a.date, a.kind as Discipline, a.meters)], a.date))).not.toContain('comeback')
  })
  it('un reto perfecto da 100 % y todos los puntos de control', () => {
    const g = game(perfect('2026-06-30'), '2026-06-30')
    expect(ids(g)).toEqual(expect.arrayContaining(['p100', 'worldSwim', 'worldBike', 'worldRun', 'streak14', 'km100']))
    expect(g.checkpoints).toHaveLength(12)
  })
  it('sin terminar nunca marca el 100 %', () => {
    const acts = [act('2026-06-02', 'run', c.goals.run), act('2026-06-02', 'swim', c.goals.swim), act('2026-06-02', 'bike', c.goals.bike - 1)]
    expect(ids(game(acts, '2026-06-02'))).not.toContain('p100')
  })
})

describe('entrenar con cabeza', () => {
  it('detecta dolor o cansancio altos', () => {
    expect(G.needsRecovery({ pain: 2 })).toBe(true)
    expect(G.needsRecovery({ effort: 9 })).toBe(true)
    expect(G.needsRecovery({ pain: 1, effort: 7 })).toBe(false)
  })
})

it('una actividad GPS da los mismos XP que una manual', () => {
  const ch = challenge()
  const plan = generatePlan(ch)
  const xp = (source: 'gps' | 'manual') => G.computeGame({ challenge: ch, days: plan, backups: [], today: '2026-06-03', activities: [act('2026-06-02', 'run', 5000, { source })] }).xp
  expect(xp('gps')).toEqual(xp('manual'))
})
