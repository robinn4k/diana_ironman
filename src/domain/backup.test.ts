import { describe, expect, it } from 'vitest'
import { makeBackup, parseBackup, SCHEMA, type BackupData } from './backup'
import { generatePlan } from './plan'
import { act, challenge } from './testkit'

const data = (): BackupData => ({
  challenges: [challenge()], planDays: generatePlan(challenge()),
  activities: [act('2026-06-02', 'swim', 800, { pool: { laps: 32, length: 25 }, notes: 'bien', id: 'x' })],
  routes: [{ activityId: 'x', segments: [[[40, -3], [40.1, -3.1]]], gaps: [{ from: [40, -3], to: [41, -3], seconds: 60 }] }], kv: [{ key: 'settings', value: { units: 'mi' } }],
})
const broken = (f: (d: any) => void) => { const d = data(); f(d); return parseBackup(makeBackup(d, new Date())) }

describe('copias', () => {
  it('ida y vuelta sin perder nada', () => {
    const r = parseBackup(makeBackup(data(), new Date('2026-06-02T10:00:00Z')))
    expect(r.ok && { ...r.file.data, activities: r.file.data.activities.map((a) => a.meters) }).toEqual({ ...JSON.parse(JSON.stringify(data())), activities: [800] })
  })
  it('rechaza archivos ajenos, rotos o de una versión posterior', () => {
    expect(parseBackup('hola')).toEqual({ ok: false, error: 'notJson' })
    expect(parseBackup('{"a":1}')).toEqual({ ok: false, error: 'notOurs' })
    expect(parseBackup('null')).toEqual({ ok: false, error: 'notOurs' })
    expect(parseBackup(JSON.stringify({ app: 'lazy-iron', schema: SCHEMA + 1, data: {} }))).toEqual({ ok: false, error: 'newer' })
    expect(parseBackup(JSON.stringify({ app: 'lazy-iron', schema: 1, exportedAt: '2026-06-02', data: {} }))).toEqual({ ok: false, error: 'damaged' })
  })
  it('acepta copias de la versión 2, sin rutas', () => {
    const { routes: _r, ...d } = data()
    const r = parseBackup(JSON.stringify({ app: 'lazy-iron', schema: 2, exportedAt: '2026-06-02T00:00:00Z', data: d }))
    expect(r.ok && r.file.data.routes).toEqual([])
  })
  it('acepta copias de la versión 1 y las actualiza', () => {
    const d: any = data()
    delete d.routes
    for (const x of d.challenges) { delete x.missions; delete x.prizes }
    const r = parseBackup(JSON.stringify({ app: 'lazy-iron', schema: 1, exportedAt: '2026-06-02T00:00:00Z', data: d }))
    expect(r.ok && r.file.schema).toBe(SCHEMA)
    expect(r.ok && r.file.data).toEqual(JSON.parse(JSON.stringify({ ...d, routes: [], challenges: [{ ...d.challenges[0], missions: [], prizes: {} }] })))
  })
  it('rechaza datos incoherentes', () => {
    for (const f of [
      (d: any) => { d.activities[0].meters = -5 },
      (d: any) => { d.activities[0].meters = '800' },
      (d: any) => { d.activities[0].challengeId = 'otro' },
      (d: any) => { d.activities.push(d.activities[0]) },
      (d: any) => { d.planDays[0].date = '2026-02-31' },
      (d: any) => { d.challenges[0].goals.run = 0 },
      (d: any) => { d.challenges.push({ ...d.challenges[0], id: 'c2' }) },
      (d: any) => { delete d.kv },
      (d: any) => { d.routes[0].activityId = 'nadie' },
      (d: any) => { d.routes[0].segments[0][0] = [400, 0] },
      (d: any) => { d.routes.push(d.routes[0]) },
      (d: any) => { d.challenges[0].missions = [{ start: '2026-06-01', end: '2026-06-07', items: [{ id: 'volar', target: 1 }] }] },
    ]) expect(broken(f)).toEqual({ ok: false, error: 'damaged' })
  })
})
