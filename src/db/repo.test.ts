import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseBackup } from '../domain/backup'
import { generatePlan } from '../domain/plan'
import { act, challenge } from '../domain/testkit'
import { createChallenge, db, deleteActivity, exportBackup, patchSettings, restoreBackup, saveActivity, saveRecording } from './repo'

vi.mock('../state/clock', () => ({ isDev: () => false, today: () => '2026-06-02' }))
const c = challenge()
const plan = generatePlan(c)

beforeEach(async () => {
  await Promise.all(db.tables.map((x) => x.clear()))
  await createChallenge(c, plan)
})

describe('base de datos', () => {
  it('guardar y borrar deja el plan como estaba', async () => {
    const before = await db.planDays.toArray()
    await saveActivity(act('2026-06-02', 'bike', 90_000, { id: 'x' }))
    expect(await db.planDays.toArray()).not.toEqual(before)
    await deleteActivity('x')
    expect(await db.planDays.toArray()).toEqual(before)
  })
  it('una actividad GPS lleva su ruta: se copia, se restaura, se borra y se deshace', async () => {
    const a = act('2026-06-02', 'run', 5000, { id: 'g', source: 'gps' })
    const route = { activityId: 'g', segments: [[[40, -3], [40.1, -3]] as [number, number][]], gaps: [] }
    await db.recording.put({ id: 'current', discipline: 'run', date: '2026-06-02', legs: [{ from: 0, to: 9 }], beat: 9 })
    await db.points.add({ t: 1, lat: 40, lon: -3, acc: 5, leg: 0 })
    await saveRecording(a, route)
    expect([await db.recording.count(), await db.points.count(), await db.routes.count()]).toEqual([0, 0, 1])
    const r = parseBackup(await exportBackup())
    if (!r.ok) throw new Error(r.error)
    const gone = await deleteActivity('g')
    expect(gone).toEqual(route)
    expect(await db.routes.count()).toBe(0)
    await saveActivity(a, gone)
    expect(await db.routes.get('g')).toEqual(route)
    await deleteActivity('g')
    await restoreBackup(r.file)
    expect(await db.routes.toArray()).toEqual([route])
  })
  it('restaurar deja exactamente los datos de la copia', async () => {
    await saveActivity(act('2026-06-02', 'run', 5000))
    await patchSettings({ units: 'mi' })
    const text = await exportBackup()
    const saved = { d: await db.planDays.toArray(), a: await db.activities.toArray() }
    await saveActivity(act('2026-06-02', 'swim', 500))
    const r = parseBackup(text)
    if (!r.ok) throw new Error(r.error)
    await restoreBackup(r.file)
    expect({ d: await db.planDays.toArray(), a: await db.activities.toArray() }).toEqual(saved)
    expect((await db.kv.get('settings'))!.value).toEqual({ units: 'mi' })
  })
  it('si la restauración falla a medias no se pierde nada', async () => {
    const a = act('2026-06-02', 'run', 5000)
    await saveActivity(a)
    const bad = { app: 'lazy-iron' as const, schema: 1, exportedAt: '2026-06-02T00:00:00Z',
      data: { challenges: [c], planDays: plan, activities: [a, a], routes: [], kv: [] } }
    await expect(restoreBackup(bad)).rejects.toThrow()
    expect(await db.activities.count()).toBe(1)
  })
  it('crear otro reto archiva el anterior', async () => {
    await createChallenge({ ...c, id: 'c2' }, plan.map((d) => ({ ...d, challengeId: 'c2' })))
    expect((await db.challenges.get('c1'))!.status).toBe('archived')
    expect(await db.planDays.count()).toBe(60)
  })
})
