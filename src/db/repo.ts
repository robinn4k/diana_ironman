import type { ISODate } from '../domain/dates'
import { redistribute } from '../domain/plan'
import type { Units } from '../domain/units'
import type { Challenge, PlanDay } from '../domain/types'
import { isDev, today as clockToday } from '../state/clock'
import { LazyDB } from './db'

export const db = new LazyDB(isDev() ? 'lazyiron-dev' : 'lazyiron')

export interface Settings {
  units: Units
  mode: 'auto' | 'light' | 'dark'
  theme: string
}
export const DEFAULT_SETTINGS: Settings = { units: 'km', mode: 'auto', theme: 'sol' }

export const setKV = (key: string, value: unknown) => db.kv.put({ key, value })
export async function patchSettings(patch: Partial<Settings>): Promise<void> {
  await db.transaction('rw', db.kv, async () => {
    const old = (await db.kv.get('settings'))?.value as Partial<Settings> | undefined
    await setKV('settings', { ...old, ...patch })
  })
}

const activeChallenge = () => db.challenges.where('status').equals('active').first()

/** Recalcula los días pendientes. Va dentro de la misma transacción que el cambio que lo provoca. */
export async function syncPlan(today: ISODate = clockToday()): Promise<void> {
  await db.transaction('rw', db.challenges, db.planDays, db.activities, async () => {
    const c = await activeChallenge()
    if (!c) return
    const days = await db.planDays.where('challengeId').equals(c.id).sortBy('date')
    const acts = await db.activities.where('challengeId').equals(c.id).toArray()
    const next = redistribute(days, acts, c.goals, today)
    await db.planDays.bulkPut(next.filter((d, i) => d !== days[i]))
  })
}

export async function createChallenge(c: Challenge, days: PlanDay[]): Promise<void> {
  await db.transaction('rw', db.challenges, db.planDays, async () => {
    await db.challenges.where('status').equals('active').modify({ status: 'archived' })
    await db.challenges.add(c)
    await db.planDays.bulkAdd(days)
  })
}

/** Guarda un plan ya confirmado por la persona. */
export async function applyPlan(c: Challenge, days: PlanDay[]): Promise<void> {
  await db.transaction('rw', db.challenges, db.planDays, db.activities, async () => {
    await db.challenges.put(c)
    await db.planDays.bulkPut(days)
    await syncPlan()
  })
}

export async function askPersistence(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}
