import { isISODate } from './dates'
import type { MissionId } from './game'
import type { Route } from './gps'
import { DISCIPLINES, LEVELS, type Activity, type Challenge, type PlanDay } from './types'

/** Versión de los datos: la misma que usa Dexie. Al subirla, añade un paso en MIGRATIONS. */
export const SCHEMA = 3

export interface BackupData {
  challenges: Challenge[]
  planDays: PlanDay[]
  activities: Activity[]
  routes: Route[]
  kv: { key: string; value: unknown }[]
}
export interface BackupFile { app: 'lazy-iron'; schema: number; exportedAt: string; data: BackupData }

type Raw = Record<string, unknown[]>
/** Paso N: transforma datos de la versión N en datos de la N+1. */
export const MIGRATIONS: Record<number, (data: Raw) => Raw> = {
  1: (d) => ({ ...d, challenges: d.challenges.map((c) => addGameFields(c as object)) }),
  2: (d) => ({ ...d, routes: [] }),
}
/** v2: misiones y premios viven en el reto. */
export const addGameFields = <T extends object>(c: T) => ({ missions: [], prizes: {}, ...c })

export function migrate(data: Raw, from: number): Raw {
  let out = data
  for (let v = from; v < SCHEMA; v++) out = MIGRATIONS[v]?.(out) ?? out
  return out
}

export type BackupError = 'notJson' | 'notOurs' | 'newer' | 'damaged'
export type BackupResult = { ok: true; file: BackupFile } | { ok: false; error: BackupError }

const MISSIONS: MissionId[] = ['swim', 'bike', 'run', 'rests', 'steady', 'feelings', 'backup', 'sleep', 'note']
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => typeof v === 'string' && v.length > 0
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const opt = (v: unknown, f: (v: unknown) => boolean) => v === undefined || f(v)
const discipline = (v: unknown) => DISCIPLINES.includes(v as never)

const isChallenge = (v: unknown) => isObj(v) && str(v.id) && isISODate(v.startDate) && int(v.days, 1, 5000) &&
  isObj(v.goals) && DISCIPLINES.every((d) => int((v.goals as Record<string, unknown>)[d], 1, 1e9)) &&
  Array.isArray(v.restWeekdays) && v.restWeekdays.every((x) => int(x, 0, 6)) &&
  Array.isArray(v.restDates) && v.restDates.every(isISODate) &&
  LEVELS.includes(v.level as never) && (v.status === 'active' || v.status === 'archived') && num(v.createdAt, 0, 1e15) &&
  Array.isArray(v.missions) && v.missions.every((w) => isObj(w) && isISODate(w.start) && isISODate(w.end) &&
    Array.isArray(w.items) && w.items.every((i) => isObj(i) && MISSIONS.includes(i.id as never) && int(i.target, 1, 1000))) &&
  isObj(v.prizes) && Object.values(v.prizes).every((x) => typeof x === 'string')
const isPlanDay = (v: unknown) => isObj(v) && str(v.challengeId) && isISODate(v.date) && (v.kind === 'rest' || discipline(v.kind)) &&
  int(v.meters, 0, 1e9) && int(v.base, 0, 1e9) && opt(v.wellbeing, (x) => typeof x === 'boolean')
const isActivity = (v: unknown) => isObj(v) && str(v.id) && str(v.challengeId) && isISODate(v.date) && discipline(v.discipline) &&
  int(v.meters, 1, 1e9) && int(v.seconds, 0, 1e7) && opt(v.effort, (x) => int(x, 1, 10)) && opt(v.sleepHours, (x) => num(x, 0, 24)) &&
  opt(v.pain, (x) => int(x, 0, 3)) && opt(v.notes, (x) => typeof x === 'string') &&
  opt(v.pool, (x) => isObj(x) && int(x.laps, 1, 1e5) && num(x.length, 1, 1000)) &&
  (v.source === 'manual' || v.source === 'gps') && num(v.createdAt, 0, 1e15) && num(v.updatedAt, 0, 1e15)
const isPoint = (v: unknown) => Array.isArray(v) && v.length === 2 && num(v[0], -90, 90) && num(v[1], -180, 180)
const isRoute = (v: unknown) => isObj(v) && str(v.activityId) &&
  Array.isArray(v.segments) && v.segments.every((s) => Array.isArray(s) && s.length > 1 && s.every(isPoint)) &&
  Array.isArray(v.gaps) && v.gaps.every((g) => isObj(g) && isPoint(g.from) && isPoint(g.to) && num(g.seconds, 0, 1e7))
const isKV = (v: unknown) => isObj(v) && str(v.key) && 'value' in v

const unique = (xs: unknown[], key: (x: never) => string) => new Set(xs.map((x) => key(x as never))).size === xs.length

function isData(d: Raw): boolean {
  const all = (k: string, f: (v: unknown) => boolean) => Array.isArray(d[k]) && d[k].every(f)
  if (!all('challenges', isChallenge) || !all('planDays', isPlanDay) || !all('activities', isActivity) || !all('routes', isRoute) || !all('kv', isKV)) return false
  const ids = new Set((d.challenges as Challenge[]).map((c) => c.id))
  const acts = new Set((d.activities as Activity[]).map((a) => a.id))
  return unique(d.routes, (r: Route) => r.activityId) && (d.routes as Route[]).every((r) => acts.has(r.activityId)) &&
    unique(d.challenges, (c: Challenge) => c.id) && unique(d.activities, (a: Activity) => a.id) &&
    unique(d.planDays, (p: PlanDay) => `${p.challengeId}|${p.date}`) && unique(d.kv, (k: { key: string }) => k.key) &&
    (d.challenges as Challenge[]).filter((c) => c.status === 'active').length <= 1 &&
    [...(d.planDays as PlanDay[]), ...(d.activities as Activity[])].every((x) => ids.has(x.challengeId))
}

export function parseBackup(text: string): BackupResult {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { ok: false, error: 'notJson' } }
  if (!isObj(raw) || raw.app !== 'lazy-iron' || !int(raw.schema, 1, 1e6)) return { ok: false, error: 'notOurs' }
  if ((raw.schema as number) > SCHEMA) return { ok: false, error: 'newer' }
  if (!isObj(raw.data) || typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) return { ok: false, error: 'damaged' }
  try {
    const data = migrate(raw.data as Raw, raw.schema as number)
    if (!isData(data)) return { ok: false, error: 'damaged' }
    return { ok: true, file: { app: 'lazy-iron', schema: SCHEMA, exportedAt: raw.exportedAt, data: data as unknown as BackupData } }
  } catch { return { ok: false, error: 'damaged' } }
}

export const makeBackup = (data: BackupData, exportedAt: Date): string =>
  JSON.stringify({ app: 'lazy-iron', schema: SCHEMA, exportedAt: exportedAt.toISOString(), data } satisfies BackupFile)
