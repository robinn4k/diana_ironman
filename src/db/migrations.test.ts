import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { generatePlan } from '../domain/plan'
import { act, challenge } from '../domain/testkit'
import { LazyDB } from './db'

it('de la v1 a la actual no se pierde nada', async () => {
  const old = new Dexie('mig')
  old.version(1).stores({ challenges: 'id, status', planDays: '[challengeId+date], challengeId', activities: 'id, challengeId, date', kv: 'key' })
  const { missions: _m, prizes: _p, ...c } = challenge()
  const days = generatePlan(challenge())
  const a = act('2026-06-02', 'run', 5000)
  await old.table('challenges').add(c)
  await old.table('planDays').bulkAdd(days)
  await old.table('activities').add(a)
  await old.table('kv').add({ key: 'settings', value: { units: 'mi' } })
  old.close()

  const db = new LazyDB('mig')
  expect(await db.challenges.toArray()).toEqual([{ ...c, missions: [], prizes: {} }])
  expect(await db.planDays.toArray()).toEqual(days)
  expect(await db.activities.toArray()).toEqual([a])
  expect(await db.kv.get('settings')).toEqual({ key: 'settings', value: { units: 'mi' } })
  db.close()
})

it('de la v2 a la actual añade las rutas sin tocar lo demás', async () => {
  const old = new Dexie('mig2')
  const stores = { challenges: 'id, status', planDays: '[challengeId+date], challengeId', activities: 'id, challengeId, date', kv: 'key' }
  old.version(1).stores(stores)
  old.version(2).stores({})
  const a = act('2026-06-02', 'run', 5000)
  await old.table('challenges').add(challenge())
  await old.table('activities').add(a)
  old.close()
  const db = new LazyDB('mig2')
  expect(await db.challenges.toArray()).toEqual([challenge()])
  expect(await db.activities.toArray()).toEqual([a])
  expect([await db.routes.count(), await db.recording.count(), await db.points.count()]).toEqual([0, 0, 0])
  db.close()
})
