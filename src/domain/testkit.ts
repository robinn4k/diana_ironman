import { DEFAULT_GOALS } from './plan'
import type { Activity, Challenge, Discipline } from './types'

let n = 0
export const challenge = (over: Partial<Challenge> = {}): Challenge => ({
  id: 'c1', startDate: '2026-06-01', days: 30, goals: { ...DEFAULT_GOALS }, restWeekdays: [0, 4], restDates: [],
  level: 'medium', status: 'active', createdAt: 0, missions: [], prizes: {}, ...over,
})
export const act = (date: string, discipline: Discipline, meters: number, over: Partial<Activity> = {}): Activity => ({
  id: `a${++n}`, challengeId: 'c1', date, discipline, meters, seconds: Math.round(meters / 3), source: 'manual',
  createdAt: new Date(`${date}T12:00:00`).getTime(), updatedAt: 0, ...over,
})
