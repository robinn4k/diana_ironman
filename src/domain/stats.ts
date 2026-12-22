import { addDays, diffDays, type ISODate } from './dates'
import { totals } from './plan'
import { DISCIPLINES, type Activity, type Challenge, type Discipline, type PerDiscipline, type PlanDay } from './types'

/** Fracción completada por disciplina, con tope en 1. */
export function fractions(goals: PerDiscipline, activities: Activity[]): PerDiscipline {
  const done = totals(activities)
  const out = { swim: 0, bike: 0, run: 0 }
  for (const d of DISCIPLINES) out[d] = goals[d] > 0 ? Math.min(1, done[d] / goals[d]) : 0
  return out
}
export const overall = (f: PerDiscipline): number => (f.swim + f.bike + f.run) / 3

export interface CurvePoint { date: ISODate; planned: number; real: number | null }

/** Avance acumulado (0–1). Lo previsto usa el reparto original, así refleja el plan y no lo redistribuido. */
export function progressCurve(c: Challenge, days: PlanDay[], activities: Activity[], today: ISODate, which: Discipline | 'all'): CurvePoint[] {
  const ds = which === 'all' ? DISCIPLINES : [which]
  const total = { swim: 0, bike: 0, run: 0 }
  for (const d of days) if (d.kind !== 'rest') total[d.kind] += d.base
  const acc = { swim: 0, bike: 0, run: 0 }
  return days.map((day) => {
    if (day.kind !== 'rest') acc[day.kind] += day.base
    const planned = ds.reduce((s, d) => s + (total[d] ? acc[d] / total[d] : 0), 0) / ds.length
    const f = day.date <= today ? fractions(c.goals, activities.filter((a) => a.date <= day.date)) : null
    return { date: day.date, planned, real: f ? ds.reduce((s, d) => s + f[d], 0) / ds.length : null }
  })
}

/** Fecha de fin al ritmo actual. Con menos de 3 días no hay datos para estimar. */
export function estimateEnd(c: Challenge, activities: Activity[], today: ISODate): ISODate | null {
  const p = overall(fractions(c.goals, activities))
  if (p >= 0.99999) return activities.reduce((m, a) => (a.date > m ? a.date : m), c.startDate)
  const elapsed = diffDays(c.startDate, today) + 1
  if (elapsed < 3 || p <= 0) return null
  const days = Math.ceil(elapsed / p)
  return days > 3650 ? null : addDays(c.startDate, days - 1)
}

export interface Records { longest?: Activity; fastest?: Activity }
export function records(activities: Activity[], d: Discipline): Records {
  const mine = activities.filter((a) => a.discipline === d)
  // Para el ritmo ignoramos sesiones minúsculas, que darían récords falsos.
  const min = { swim: 200, bike: 5000, run: 1000 }[d]
  const speed = (a: Activity) => a.meters / a.seconds
  const best = (xs: Activity[], f: (a: Activity) => number) => xs.length ? xs.reduce((a, b) => (f(b) > f(a) ? b : a)) : undefined
  return { longest: best(mine, (a) => a.meters), fastest: best(mine.filter((a) => a.seconds > 0 && a.meters >= min), speed) }
}
