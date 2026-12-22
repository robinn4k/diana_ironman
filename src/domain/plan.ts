import { addDays, dateRange, diffDays, weekday, type ISODate } from './dates'
import { DISCIPLINES, type Activity, type Challenge, type Discipline, type Level, type PerDiscipline, type PlanDay } from './types'

export const DEFAULT_GOALS: PerDiscipline = { swim: 3862, bike: 180_246, run: 42_195 }
export const DEFAULT_DAYS = 30
export const MAX_DAYS = 180
export const MIN_ACTIVE_DAYS = 3

/** Reparto de referencia: 5 / 9 / 8 sesiones para los objetivos por defecto. */
const REF_SESSIONS: PerDiscipline = { swim: 5, bike: 9, run: 8 }
const STEP: PerDiscipline = { swim: 25, bike: 100, run: 100 }

/** Distancia máxima razonable por sesión según nivel. Orientativa, no es consejo médico. */
export const SESSION_LIMIT: Record<Level, PerDiscipline> = {
  beginner: { swim: 1200, bike: 30_000, run: 7000 },
  medium: { swim: 2000, bike: 55_000, run: 12_000 },
  advanced: { swim: 4000, bike: 110_000, run: 22_000 },
}
/** Días activos seguidos a partir de los cuales avisamos. */
export const STREAK_LIMIT: Record<Level, number> = { beginner: 6, medium: 7, advanced: 10 }

const zero = (): PerDiscipline => ({ swim: 0, bike: 0, run: 0 })
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Reparte `total` en enteros proporcionales a los pesos, redondeando a `step`. La suma es siempre exacta. */
export function allocate(total: number, weights: number[], step = 1): number[] {
  const n = weights.length
  if (!n) return []
  if (total <= 0) return weights.map(() => 0)
  const w = sum(weights) > 0 ? weights : weights.map(() => 1)
  const tw = sum(w)
  const s = total / n >= step * 8 ? step : 1
  const parts = w.map((x) => Math.floor((total * x) / tw / s + 1e-6) * s)
  parts[n - 1] += total - sum(parts)
  return parts
}

/** Cuántas sesiones lleva cada disciplina en `n` días activos. */
export function sessionCounts(n: number, remaining: PerDiscipline): PerDiscipline {
  const counts = zero()
  const load = zero()
  for (const d of DISCIPLINES) load[d] = remaining[d] > 0 ? (REF_SESSIONS[d] * remaining[d]) / DEFAULT_GOALS[d] : 0
  const active = DISCIPLINES.filter((d) => load[d] > 0).sort((a, b) => load[b] - load[a])
  for (let i = 0; i < n && active.length; i++) {
    const empty = active.find((d) => counts[d] === 0)
    // La siguiente sesión va a quien tenga más carga por sesión.
    const next = empty ?? active.reduce((a, b) => (load[b] / counts[b] > load[a] / counts[a] + 1e-9 ? b : a))
    counts[next]++
  }
  return counts
}

const ramp = (n: number) => Array.from({ length: n }, (_, i) => (n > 1 ? 0.8 + (0.4 * i) / (n - 1) : 1))

/** Orden de disciplinas: primero intercalado uniforme y después intercambios que reducen repeticiones. */
function arrange(dates: ISODate[], counts: PerDiscipline, before?: { date: ISODate; kind: PlanDay['kind'] }): Discipline[] {
  const seq = DISCIPLINES.flatMap((d) =>
    Array.from({ length: counts[d] }, (_, k) => ({ d, at: ((k + 0.5) / counts[d]) * dates.length })))
    .sort((a, b) => a.at - b.at).map((x) => x.d)
  const pair = (i: number): number => {
    const prev = i === 0 ? before?.kind : seq[i - 1]
    const prevDate = i === 0 ? before?.date : dates[i - 1]
    if (prev !== seq[i] || !prevDate) return 0
    const adjacent = diffDays(prevDate, dates[i]) === 1
    return adjacent ? (seq[i] === 'run' ? 100 : 20) : 4
  }
  const around = (i: number, j: number) => {
    const idx = new Set([i, i + 1, j, j + 1])
    let c = 0
    for (const k of idx) if (k < seq.length) c += pair(k)
    return c
  }
  for (let pass = 0; pass < 20; pass++) {
    let improved = false
    for (let i = 0; i < seq.length; i++) {
      for (let j = i + 1; j < seq.length; j++) {
        if (seq[i] === seq[j]) continue
        const old = around(i, j)
        if (old === 0) continue
        ;[seq[i], seq[j]] = [seq[j], seq[i]]
        if (around(i, j) < old) improved = true
        else [seq[i], seq[j]] = [seq[j], seq[i]]
      }
    }
    if (!improved) break
  }
  return seq
}

/** Construye los días indicados: una disciplina por día activo y la carga subiendo poco a poco. */
function buildDays(challengeId: string, dates: ISODate[], rests: Set<ISODate>, remaining: PerDiscipline,
  before?: { date: ISODate; kind: PlanDay['kind'] }): PlanDay[] {
  const active = dates.filter((d) => !rests.has(d))
  const counts = sessionCounts(active.length, remaining)
  const seq = arrange(active, counts, before)
  const loads = zero() as unknown as PerDiscipline<number[]>
  for (const d of DISCIPLINES) loads[d] = allocate(remaining[d], ramp(counts[d]), STEP[d])
  const seen = zero()
  const byDate = new Map(active.map((date, i) => [date, seq[i]]))
  return dates.map((date) => {
    const kind = byDate.get(date)
    if (!kind) return { challengeId, date, kind: 'rest', meters: 0, base: 0 }
    const meters = loads[kind][seen[kind]++]
    return { challengeId, date, kind, meters, base: meters }
  })
}

export function generatePlan(c: Challenge): PlanDay[] {
  const dates = dateRange(c.startDate, c.days)
  const rests = new Set(dates.filter((d) => c.restWeekdays.includes(weekday(d)) || c.restDates.includes(d)))
  return buildDays(c.id, dates, rests, c.goals)
}

export function totals(activities: Pick<Activity, 'discipline' | 'meters'>[]): PerDiscipline {
  const out = zero()
  for (const a of activities) out[a.discipline] += a.meters
  return out
}

export function remainingOf(goals: PerDiscipline, activities: Activity[]): PerDiscipline {
  const done = totals(activities)
  const out = zero()
  for (const d of DISCIPLINES) out[d] = Math.max(0, goals[d] - done[d])
  return out
}

export const isPending = (day: PlanDay, activities: Activity[], today: ISODate): boolean =>
  day.date >= today && !activities.some((a) => a.date === day.date)

/**
 * Reparte lo que queda entre los días pendientes. Los días pasados o con actividad no se tocan.
 * Es una función pura de (pesos, actividades): repetirla o deshacer una actividad no acumula desvíos.
 */
export function redistribute(days: PlanDay[], activities: Activity[], goals: PerDiscipline, today: ISODate): PlanDay[] {
  const remaining = remainingOf(goals, activities)
  const next = new Map<ISODate, number>()
  for (const d of DISCIPLINES) {
    const pending = days.filter((p) => p.kind === d && isPending(p, activities, today))
    const parts = allocate(remaining[d], pending.map((p) => p.base), STEP[d])
    pending.forEach((p, i) => next.set(p.date, parts[i]))
  }
  return days.map((p) => (next.has(p.date) && next.get(p.date) !== p.meters ? { ...p, meters: next.get(p.date)! } : p))
}

// ---------- Cambios manuales (después hay que llamar a redistribute) ----------

export function swapDays(days: PlanDay[], a: ISODate, b: ISODate): PlanDay[] {
  const da = days.find((d) => d.date === a)
  const db = days.find((d) => d.date === b)
  if (!da || !db) return days
  return days.map((d) => (d.date === a ? { ...db, date: a } : d.date === b ? { ...da, date: b } : d))
}

export function setKind(days: PlanDay[], date: ISODate, kind: PlanDay['kind'], wellbeing = false): PlanDay[] {
  const same = days.filter((d) => d.kind === kind && d.date !== date && d.base > 0)
  const base = kind === 'rest' ? 0 : same.length ? Math.round(sum(same.map((d) => d.base)) / same.length) : 1000
  return days.map((d) => {
    if (d.date !== date || d.kind === kind) return d
    const { wellbeing: _old, ...rest } = d
    return { ...rest, kind, base, meters: 0, ...(wellbeing ? { wellbeing: true } : {}) }
  })
}

/** Baja la carga de un día al 60 %; el resto lo absorben las demás sesiones de esa disciplina. */
export const lightenDay = (days: PlanDay[], date: ISODate): PlanDay[] =>
  days.map((d) => (d.date === date ? { ...d, base: Math.round(d.base * 0.6) } : d))

// ---------- Realismo y propuestas ----------

export type Issue =
  | { type: 'unassigned'; discipline: Discipline; meters: number }
  | { type: 'tooLong'; discipline: Discipline; meters: number; limit: number }
  | { type: 'noRest'; days: number; limit: number }

export function longestActiveRun(days: PlanDay[]): number {
  let best = 0
  let run = 0
  let prev: ISODate | undefined
  for (const d of days) {
    run = d.kind === 'rest' ? 0 : prev && diffDays(prev, d.date) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d.date
  }
  return best
}

export function findIssues(c: Challenge, days: PlanDay[], activities: Activity[], today: ISODate): Issue[] {
  const remaining = remainingOf(c.goals, activities)
  const pending = days.filter((d) => isPending(d, activities, today))
  const issues: Issue[] = []
  for (const d of DISCIPLINES) {
    const mine = pending.filter((p) => p.kind === d)
    const missing = remaining[d] - sum(mine.map((p) => p.meters))
    if (missing > 0) issues.push({ type: 'unassigned', discipline: d, meters: missing })
    const max = Math.max(0, ...mine.map((p) => p.meters))
    const limit = SESSION_LIMIT[c.level][d]
    if (max > limit) issues.push({ type: 'tooLong', discipline: d, meters: max, limit })
  }
  const run = longestActiveRun(pending)
  if (run > STREAK_LIMIT[c.level]) issues.push({ type: 'noRest', days: run, limit: STREAK_LIMIT[c.level] })
  return issues
}

export type Proposal = { challenge: Challenge; days: PlanDay[] } & (
  | { type: 'moreDays'; extra: number }
  | { type: 'fewerRests'; removed: ISODate[] }
  | { type: 'moreRests'; added: ISODate[] }
  | { type: 'lessDistance' }
)

function maxSession(n: number, remaining: PerDiscipline): PerDiscipline {
  const counts = sessionCounts(n, remaining)
  const out = zero()
  for (const d of DISCIPLINES) {
    out[d] = remaining[d] <= 0 ? 0 : counts[d] ? Math.max(...allocate(remaining[d], ramp(counts[d]), STEP[d])) : Infinity
  }
  return out
}
const fits = (n: number, remaining: PerDiscipline, level: Level) => {
  const max = maxSession(n, remaining)
  return DISCIPLINES.every((d) => max[d] <= SESSION_LIMIT[level][d])
}

/** Alternativas para un plan poco realista. Solo se calculan: nada se aplica sin confirmación. */
export function propose(c: Challenge, days: PlanDay[], activities: Activity[], today: ISODate): Proposal[] {
  const issues = findIssues(c, days, activities, today)
  if (!issues.length) return []
  const remaining = remainingOf(c.goals, activities)
  const pendingDays = days.filter((d) => isPending(d, activities, today))
  const pendingSet = new Set(pendingDays.map((d) => d.date))
  const kept = days.filter((d) => !pendingSet.has(d.date))
  const dates = [...pendingSet]
  const rests = new Set(pendingDays.filter((d) => d.kind === 'rest').map((d) => d.date))
  const wellbeing = new Set(pendingDays.filter((d) => d.wellbeing).map((d) => d.date))
  const active = dates.length - rests.size

  const rebuild = (ds: ISODate[], rs: Set<ISODate>, rem = remaining): PlanDay[] => {
    const last = kept.filter((d) => !ds.length || d.date < ds[0]).at(-1)
    const built = buildDays(c.id, ds, rs, rem, last && { date: last.date, kind: last.kind })
      .map((d) => (wellbeing.has(d.date) ? { ...d, wellbeing: true } : d))
    return [...kept, ...built].sort((a, b) => (a.date < b.date ? -1 : 1))
  }
  const out: Proposal[] = []

  if (issues.some((i) => i.type !== 'noRest')) {
    // Más días
    const end = addDays(c.startDate, c.days - 1)
    let cursor = end >= today ? addDays(end, 1) : today
    const extraDates: ISODate[] = []
    const extraRests = new Set(rests)
    let n = active
    while (diffDays(c.startDate, cursor) < MAX_DAYS) {
      extraDates.push(cursor)
      if (c.restWeekdays.length < 7 && c.restWeekdays.includes(weekday(cursor))) extraRests.add(cursor)
      else n++
      cursor = addDays(cursor, 1)
      if (fits(n, remaining, c.level)) {
        out.push({ type: 'moreDays', extra: extraDates.length,
          challenge: { ...c, days: diffDays(c.startDate, extraDates.at(-1)!) + 1 },
          days: rebuild([...dates, ...extraDates], extraRests) })
        break
      }
    }

    // Menos descansos, sin pasar nunca del límite de días activos seguidos
    const left = new Set(rests)
    const removed: ISODate[] = []
    const runWith = (rs: Set<ISODate>) => longestActiveRun([...kept, ...dates.map((date) => ({
      challengeId: c.id, date, kind: rs.has(date) ? 'rest' as const : 'bike' as const, meters: 0, base: 0 }))])
    while (!fits(active + removed.length, remaining, c.level)) {
      const options = [...left].filter((r) => !wellbeing.has(r)).map((r) => {
        const rs = new Set(left)
        rs.delete(r)
        return { r, run: runWith(rs) }
      }).filter((o) => o.run <= STREAK_LIMIT[c.level]).sort((a, b) => a.run - b.run || (a.r < b.r ? 1 : -1))
      if (!options.length) { removed.length = 0; break }
      left.delete(options[0].r)
      removed.push(options[0].r)
    }
    if (removed.length) out.push({ type: 'fewerRests', removed: removed.sort(), challenge: c, days: rebuild(dates, left) })

    // Menos distancia
    if (active > 0) {
      const rem = { ...remaining }
      for (let i = 0; i < 40 && !fits(active, rem, c.level); i++) {
        const max = maxSession(active, rem)
        for (const d of DISCIPLINES) {
          const limit = SESSION_LIMIT[c.level][d]
          if (max[d] === Infinity) rem[d] = 0
          else if (max[d] > limit) rem[d] = Math.max(0, Math.floor((rem[d] * limit) / max[d] / STEP[d]) * STEP[d] - STEP[d])
        }
      }
      const done = totals(activities)
      const goals = zero()
      for (const d of DISCIPLINES) goals[d] = rem[d] === remaining[d] ? c.goals[d] : done[d] + rem[d]
      if (fits(active, rem, c.level) && DISCIPLINES.every((d) => goals[d] > 0)) {
        out.push({ type: 'lessDistance', challenge: { ...c, goals }, days: rebuild(dates, rests, rem) })
      }
    }
  } else {
    // Solo faltan descansos: proponemos añadirlos si las sesiones siguen siendo razonables.
    const rs = new Set(rests)
    const added: ISODate[] = []
    let run = 0
    for (const date of dates) {
      run = rs.has(date) ? 0 : run + 1
      if (run > STREAK_LIMIT[c.level]) { rs.add(date); added.push(date); run = 0 }
    }
    if (added.length && fits(active - added.length, remaining, c.level)) {
      out.push({ type: 'moreRests', added, challenge: c, days: rebuild(dates, rs) })
    }
  }
  return out.filter((p) => !findIssues(p.challenge, p.days, activities, today).some((i) => i.type !== 'noRest'))
}

/** Rehace los días pendientes tras editar el reto (objetivos, nivel o duración). Lo pasado no se toca. */
export function replan(c: Challenge, days: PlanDay[], activities: Activity[], today: ISODate): PlanDay[] {
  const kept = days.filter((d) => !isPending(d, activities, today))
  const known = new Map(days.map((d) => [d.date, d]))
  const dates = dateRange(c.startDate, c.days).filter((d) => d >= today && !kept.some((k) => k.date === d))
  const rests = new Set(dates.filter((d) => (known.has(d) ? known.get(d)!.kind === 'rest' : c.restWeekdays.includes(weekday(d)))))
  const last = kept.at(-1)
  const built = buildDays(c.id, dates, rests, remainingOf(c.goals, activities), last && { date: last.date, kind: last.kind })
    .map((d) => (known.get(d.date)?.wellbeing && d.kind === 'rest' ? { ...d, wellbeing: true } : d))
  return [...kept, ...built].sort((a, b) => (a.date < b.date ? -1 : 1))
}
