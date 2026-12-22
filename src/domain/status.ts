import type { ISODate } from './dates'
import { DEFAULT_GOALS } from './plan'
import { DISCIPLINES, type Activity, type PerDiscipline, type PlanDay } from './types'

/**
 * done ≥ 80 % · partial · missed · pending (hoy o futuro) · free (objetivo ya cumplido)
 * rest · restUsed (se entrenó en un descanso)
 */
export type DayStatus = 'done' | 'partial' | 'missed' | 'pending' | 'free' | 'rest' | 'restUsed'
export const DONE_RATIO = 0.8

/** Sesión media de cada disciplina: sirve para comparar cuando se hace otra distinta a la prevista. */
export function averageSession(days: PlanDay[]): PerDiscipline {
  const out = { swim: 0, bike: 0, run: 0 }
  for (const d of DISCIPLINES) {
    const xs = days.filter((x) => x.kind === d && x.base > 0)
    out[d] = xs.length ? xs.reduce((s, x) => s + x.base, 0) / xs.length : DEFAULT_GOALS[d] / 8
  }
  return out
}

/** Fracción cumplida de lo previsto. Otra disciplina cuenta en proporción a su sesión media. */
export function dayRatio(day: PlanDay, acts: Activity[], avg: PerDiscipline): number {
  if (day.kind === 'rest' || day.meters <= 0) return 0
  return acts.reduce((s, a) => s + a.meters / (a.discipline === day.kind ? day.meters : avg[a.discipline]), 0)
}

export function dayStatus(day: PlanDay, acts: Activity[], today: ISODate, avg: PerDiscipline): DayStatus {
  if (day.kind === 'rest') return acts.length ? 'restUsed' : 'rest'
  if (day.meters <= 0) return acts.length ? 'done' : 'free'
  if (!acts.length) return day.date < today ? 'missed' : 'pending'
  return dayRatio(day, acts, avg) >= DONE_RATIO - 1e-9 ? 'done' : 'partial'
}

export function byDate(activities: Activity[]): Map<ISODate, Activity[]> {
  const m = new Map<ISODate, Activity[]>()
  for (const a of activities) m.set(a.date, [...(m.get(a.date) ?? []), a])
  return m
}
