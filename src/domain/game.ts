import { addDays, type ISODate } from './dates'
import { totals } from './plan'
import { fractions } from './stats'
import { averageSession, byDate, dayRatio, dayStatus, type DayStatus } from './status'
import { DISCIPLINES, type Activity, type Challenge, type Discipline, type MissionWeek, type PerDiscipline, type PlanDay } from './types'

/**
 * Todo el juego se deriva de los datos guardados (plan, actividades, copias y misiones elegidas).
 * No hay contadores: editar, borrar o restaurar recalcula XP, nivel, racha y logros desde cero.
 */
export const XP_DISCIPLINE = 1000
export const XP_REST = 20
export const XP_MISSION = 100
export const LEVEL_XP = [0, 100, 300, 550, 850, 1200, 1600, 2050, 2500, 3000]
export const START_SHIELDS = 2
export const MAX_SHIELDS = 3
export const SHIELD_EVERY = 7
export const CHECKPOINTS = [25, 50, 75, 100] as const
export type Checkpoint = `${Discipline}-${(typeof CHECKPOINTS)[number]}`
export const ALL_CHECKPOINTS = DISCIPLINES.flatMap((d) => CHECKPOINTS.map((p) => `${d}-${p}` as Checkpoint))

export interface GameInput {
  challenge: Challenge; days: PlanDay[]; activities: Activity[]; backups: ISODate[]; today: ISODate
}

// ---------- Nivel ----------

export interface LevelInfo { level: number; floor: number; next: number | null; progress: number }
export function levelFor(xp: number): LevelInfo {
  let i = 0
  while (i + 1 < LEVEL_XP.length && xp >= LEVEL_XP[i + 1]) i++
  const next = LEVEL_XP[i + 1] ?? null
  return { level: i + 1, floor: LEVEL_XP[i], next, progress: next === null ? 1 : (xp - LEVEL_XP[i]) / (next - LEVEL_XP[i]) }
}

// ---------- Racha ----------

export interface Streak { current: number; best: number; shields: number; shielded: ISODate[]; broken: boolean }

/** Solo cuentan los días terminados; el de hoy suma en cuanto se cumple y nunca resta. */
export function computeStreak(days: { date: ISODate; status: DayStatus }[], today: ISODate): Streak {
  const s: Streak = { current: 0, best: 0, shields: START_SHIELDS, shielded: [], broken: false }
  for (const { date, status } of days) {
    if (date > today) break
    const over = date < today
    const up = status === 'done' || (over && (status === 'rest' || status === 'free'))
    if (up) {
      s.current++
      s.best = Math.max(s.best, s.current)
      s.broken = false
      if (s.current % SHIELD_EVERY === 0) s.shields = Math.min(MAX_SHIELDS, s.shields + 1)
    } else if (over && (status === 'missed' || status === 'partial')) {
      if (s.shields > 0) { s.shields--; s.shielded.push(date) }
      else { s.broken = s.broken || s.current > 0; s.current = 0 }
    }
  }
  return s
}

// ---------- Misiones ----------

export type MissionId = Discipline | 'rests' | 'steady' | 'feelings' | 'backup' | 'sleep' | 'note'
const HABITS: MissionId[] = ['feelings', 'backup', 'sleep', 'note']

/** Elige 3 misiones con el plan que hay al empezar la semana. Es determinista. */
export function pickWeek(index: number, start: ISODate, end: ISODate, days: PlanDay[]): MissionWeek {
  const week = days.filter((d) => d.date >= start && d.date <= end)
  const count = (k: PlanDay['kind']) => week.filter((d) => d.kind === k && (k === 'rest' || d.meters > 0)).length
  const sessions = DISCIPLINES.reduce((s, d) => s + count(d), 0)
  const items: MissionWeek['items'] = []
  const main = [0, 1, 2].map((i) => DISCIPLINES[(index + i) % 3]).find((d) => count(d) > 0)
  if (main) items.push({ id: main, target: count(main) })
  if (count('rest') > 0 && (index % 2 === 0 || !sessions)) items.push({ id: 'rests', target: count('rest') })
  else if (sessions) items.push({ id: 'steady', target: Math.min(2, sessions) })
  const habit = sessions ? HABITS[index % HABITS.length] : 'backup'
  items.push({ id: habit, target: habit === 'feelings' ? Math.min(3, sessions) : habit === 'sleep' ? Math.min(2, sessions) : 1 })
  return { start, end, items }
}

/** Añade las semanas que ya han empezado. Las anteriores quedan fijas aunque cambie el plan. */
export function fillMissions(weeks: MissionWeek[], c: Pick<Challenge, 'startDate' | 'days'>, days: PlanDay[], today: ISODate): MissionWeek[] {
  const last = addDays(c.startDate, c.days - 1)
  const out = [...weeks]
  for (;;) {
    const start = out.length ? addDays(out.at(-1)!.end, 1) : c.startDate
    if (start > today || start > last) break
    // Una cola de menos de 4 días se une a la última semana.
    const end = addDays(start, 10) > last ? (addDays(start, 9) >= last ? last : addDays(start, 6)) : addDays(start, 6)
    out.push(pickWeek(out.length, start, end, days))
  }
  return out.length === weeks.length ? weeks : out
}

export interface Mission { id: MissionId; have: number; target: number; state: 'done' | 'active' | 'missed' | 'waived' }
export interface Week { start: ISODate; end: ISODate; current: boolean; missions: Mission[] }

function evalMission(item: MissionWeek['items'][number], w: MissionWeek, g: GameInput, st: Map<ISODate, DayStatus>, acts: Map<ISODate, Activity[]>, avg: PerDiscipline): Mission {
  const id = item.id as MissionId
  const inWeek = g.days.filter((d) => d.date >= w.start && d.date <= w.end)
  const sessions = inWeek.filter((d) => d.kind !== 'rest' && st.get(d.date) !== 'free')
  const wa = g.activities.filter((a) => a.date >= w.start && a.date <= w.end)
  let have = 0
  let available = sessions.length
  if (id === 'swim' || id === 'bike' || id === 'run') {
    const mine = sessions.filter((d) => d.kind === id)
    available = mine.length
    have = mine.filter((d) => st.get(d.date) === 'done').length
  } else if (id === 'rests') {
    const rests = inWeek.filter((d) => d.kind === 'rest')
    available = rests.length
    have = rests.filter((d) => d.date < g.today && st.get(d.date) === 'rest').length
  } else if (id === 'steady') {
    have = sessions.filter((d) => {
      const r = dayRatio(d, acts.get(d.date) ?? [], avg)
      return r >= 0.8 - 1e-9 && r <= 1.1
    }).length
  } else if (id === 'feelings') have = wa.filter((a) => a.effort !== undefined).length
  else if (id === 'sleep') have = wa.filter((a) => a.sleepHours !== undefined).length
  else if (id === 'note') have = wa.filter((a) => a.notes).length
  else { have = g.backups.filter((b) => b >= w.start && b <= w.end).length; available = 1 }
  // Si el plan baja (por ejemplo, un descanso por molestias), la misión baja con él.
  const target = Math.min(item.target, Math.max(available, have))
  if (target === 0) return { id, have: 0, target: item.target, state: 'waived' }
  return { id, have: Math.min(have, target), target, state: have >= target ? 'done' : w.end >= g.today ? 'active' : 'missed' }
}

// ---------- Logros ----------

export type AchievementId = 'first' | 'firstSwim' | 'firstBike' | 'firstRun' | 'p25' | 'p50' | 'p75' | 'p100' | 'worldSwim' | 'worldBike' |
  'worldRun' | 'streak3' | 'streak7' | 'streak14' | 'comeback' | 'km100' | 'rests4' | 'missions3' | 'missions9' | 'backup' | 'feelings5' |
  'variety' | 'oddLaps' | 'nightOwl' | 'siesta'
export interface Achievement { id: AchievementId; have: number; need: number; unlocked: boolean; secret: boolean }
const SECRET: AchievementId[] = ['oddLaps', 'nightOwl', 'siesta']

// ---------- Conjunto ----------

export interface XpLine { id: Discipline | 'rests' | 'missions'; xp: number; count?: number }
export interface Game {
  xp: number; lines: XpLine[]; level: LevelInfo; streak: Streak; weeks: Week[]
  achievements: Achievement[]; checkpoints: Checkpoint[]; fractions: PerDiscipline; finished: boolean
}

export function computeGame(g: GameInput): Game {
  const { challenge: c, days, activities, today } = g
  const acts = byDate(activities)
  const avg = averageSession(days)
  const statuses = days.map((d) => ({ date: d.date, status: dayStatus(d, acts.get(d.date) ?? [], today, avg) }))
  const st = new Map(statuses.map((s) => [s.date, s.status]))
  const f = fractions(c.goals, activities)
  const done = totals(activities)

  const weeks: Week[] = c.missions.map((w) => ({ start: w.start, end: w.end, current: w.start <= today && w.end >= today,
    missions: w.items.map((i) => evalMission(i, w, g, st, acts, avg)) }))
  const missionsDone = weeks.flatMap((w) => w.missions).filter((m) => m.state === 'done').length
  // Los descansos por molestias protegen la racha, pero solo los planificados dan XP.
  const rests = days.filter((d) => d.kind === 'rest' && !d.wellbeing && d.date < today && st.get(d.date) === 'rest').length

  const lines: XpLine[] = [
    ...DISCIPLINES.map((d) => ({ id: d, xp: Math.floor(XP_DISCIPLINE * f[d] + 1e-9) })),
    { id: 'rests' as const, xp: rests * XP_REST, count: rests },
    { id: 'missions' as const, xp: missionsDone * XP_MISSION, count: missionsDone },
  ]
  const xp = lines.reduce((s, l) => s + l.xp, 0)
  const streak = computeStreak(statuses, today)
  const checkpoints = DISCIPLINES.flatMap((d) => CHECKPOINTS.filter((p) => done[d] * 100 >= c.goals[d] * p).map((p) => `${d}-${p}` as Checkpoint))
  const finished = DISCIPLINES.every((d) => f[d] >= 1)

  const pct = finished ? 100 : Math.min(99, Math.floor(((f.swim + f.bike + f.run) / 3) * 100 + 1e-9))
  const has = (d: Discipline) => (activities.some((a) => a.discipline === d) ? 1 : 0)
  const failed = statuses.findIndex((s) => s.date < today && (s.status === 'missed' || s.status === 'partial'))
  const need: Record<AchievementId, [number, number]> = {
    first: [activities.length, 1], firstSwim: [has('swim'), 1], firstBike: [has('bike'), 1], firstRun: [has('run'), 1],
    p25: [pct, 25], p50: [pct, 50], p75: [pct, 75], p100: [pct, 100],
    worldSwim: [Math.floor(f.swim * 100), 100], worldBike: [Math.floor(f.bike * 100), 100], worldRun: [Math.floor(f.run * 100), 100],
    streak3: [streak.best, 3], streak7: [streak.best, 7], streak14: [streak.best, 14],
    comeback: [failed >= 0 && statuses.slice(failed + 1).some((s) => s.status === 'done') ? 1 : 0, 1],
    km100: [Math.floor((done.swim + done.bike + done.run) / 1000), 100],
    rests4: [rests, 4], missions3: [missionsDone, 3], missions9: [missionsDone, 9],
    backup: [g.backups.length, 1], feelings5: [activities.filter((a) => a.effort !== undefined).length, 5],
    variety: [Math.max(0, ...weeks.map((w) => new Set(activities.filter((a) => a.date >= w.start && a.date <= w.end).map((a) => a.discipline)).size)), 3],
    oddLaps: [activities.some((a) => a.pool && a.pool.laps % 2 === 1) ? 1 : 0, 1],
    nightOwl: [activities.some((a) => new Date(a.createdAt).getHours() < 5) ? 1 : 0, 1],
    siesta: [days.some((d) => d.wellbeing && d.date <= today) ? 1 : 0, 1],
  }
  const achievements = (Object.entries(need) as [AchievementId, [number, number]][]).map(([id, [have, n]]) =>
    ({ id, have: Math.min(have, n), need: n, unlocked: have >= n, secret: SECRET.includes(id) }))

  return { xp, lines, level: levelFor(xp), streak, weeks, achievements, checkpoints, fractions: f, finished }
}

/** Dolor o cansancio altos: ofrecemos parar o aflojar, sin diagnosticar. */
export const needsRecovery = (a: Pick<Activity, 'pain' | 'effort'>): boolean => (a.pain ?? 0) >= 2 || (a.effort ?? 0) >= 9
