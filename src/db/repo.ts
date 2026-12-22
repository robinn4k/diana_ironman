import { toISO, type ISODate } from '../domain/dates'
import { makeBackup, type BackupData, type BackupFile } from '../domain/backup'
import { fillMissions } from '../domain/game'
import { redistribute } from '../domain/plan'
import type { Route } from '../domain/gps'
import type { Units } from '../domain/units'
import type { Activity, Challenge, PlanDay } from '../domain/types'
import { isDev, today as clockToday } from '../state/clock'
import { LazyDB } from './db'

export const db = new LazyDB(isDev() ? 'lazyiron-dev' : 'lazyiron')

export interface Settings {
  units: Units
  mode: 'auto' | 'light' | 'dark'
  theme: string
  /** Oculta el juego y deja solo plan y progreso. */
  simple: boolean
  sound: boolean
}
export const DEFAULT_SETTINGS: Settings = { units: 'km', mode: 'auto', theme: 'verde', simple: false, sound: false }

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
    const missions = fillMissions(c.missions, c, next, today)
    if (missions !== c.missions) await db.challenges.update(c.id, { missions })
  })
}

export async function createChallenge(c: Challenge, days: PlanDay[]): Promise<void> {
  await db.transaction('rw', db.challenges, db.planDays, async () => {
    await db.challenges.where('status').equals('active').modify({ status: 'archived' })
    await db.challenges.add(c)
    await db.planDays.bulkAdd(days)
  })
  await syncPlan()
}

/** Guarda un plan ya confirmado por la persona. */
export async function applyPlan(c: Challenge, days: PlanDay[]): Promise<void> {
  await db.transaction('rw', db.challenges, db.planDays, db.activities, async () => {
    await db.challenges.put(c)
    const keep = new Set(days.map((d) => d.date))
    await db.planDays.where('challengeId').equals(c.id).filter((d) => !keep.has(d.date)).delete()
    await db.planDays.bulkPut(days)
    await syncPlan()
  })
}

export async function askPersistence(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}

// ---------- Actividades: el cambio y el reparto van en la misma transacción ----------

const activityTx = <T>(fn: () => Promise<T>) =>
  db.transaction('rw', [db.challenges, db.planDays, db.activities, db.routes, db.recording, db.points], async () => {
    const out = await fn()
    await syncPlan()
    return out
  })
export const saveActivity = (a: Activity, route?: Route) => activityTx(async () => {
  await db.activities.put(a)
  if (route) await db.routes.put(route)
})
/** Devuelve la ruta borrada, para poder deshacer. */
export const deleteActivity = (id: string) => activityTx(async () => {
  const route = await db.routes.get(id)
  await db.activities.delete(id)
  await db.routes.delete(id)
  return route
})
/** La grabación solo se borra si la actividad queda guardada. */
export const saveRecording = (a: Activity, route: Route) => activityTx(async () => {
  await db.activities.put(a)
  if (route.segments.length) await db.routes.put(route)
  await db.recording.clear()
  await db.points.clear()
})

export async function savePrize(id: string, place: string, text: string): Promise<void> {
  await db.challenges.where('id').equals(id).modify((c) => {
    if (text) c.prizes = { ...c.prizes, [place]: text }
    else { const { [place]: _gone, ...rest } = c.prizes; c.prizes = rest }
  })
}

export const archiveChallenge = (id: string) => db.challenges.update(id, { status: 'archived' })

// ---------- Copias de seguridad ----------

const allTables = () => [db.challenges, db.planDays, db.activities, db.routes, db.kv]

export async function exportBackup(): Promise<string> {
  const data = await db.transaction('r', allTables(), async (): Promise<BackupData> => ({
    challenges: await db.challenges.toArray(), planDays: await db.planDays.toArray(),
    activities: await db.activities.toArray(), routes: await db.routes.toArray(), kv: await db.kv.toArray(),
  }))
  return makeBackup(data, new Date())
}

/** Días en los que se guardó una copia. */
export async function logBackup(date: ISODate): Promise<void> {
  await db.transaction('rw', db.kv, async () => {
    const old = ((await db.kv.get('backups'))?.value as ISODate[] | undefined) ?? []
    await setKV('backups', [...new Set([...old, date])].sort())
  })
}

/** Reemplaza todo en una sola transacción: si algo falla, los datos anteriores siguen intactos. */
export async function restoreBackup(file: BackupFile): Promise<void> {
  await db.transaction('rw', allTables(), async () => {
    for (const table of allTables()) await table.clear()
    await db.challenges.bulkAdd(file.data.challenges)
    await db.planDays.bulkAdd(file.data.planDays)
    await db.activities.bulkAdd(file.data.activities)
    await db.routes.bulkAdd(file.data.routes)
    await db.kv.bulkAdd(file.data.kv)
    await logBackup(toISO(new Date(file.exportedAt)))
    await syncPlan()
  })
}
