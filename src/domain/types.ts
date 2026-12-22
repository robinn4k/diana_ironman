import type { ISODate } from './dates'

export type Discipline = 'swim' | 'bike' | 'run'
export const DISCIPLINES: readonly Discipline[] = ['swim', 'bike', 'run']
export type PerDiscipline<T = number> = Record<Discipline, T>

export type Level = 'beginner' | 'medium' | 'advanced'
export const LEVELS: readonly Level[] = ['beginner', 'medium', 'advanced']

/** Misiones fijadas al empezar cada semana. Si se cumplen o no, siempre se calcula. */
export interface MissionWeek { start: ISODate; end: ISODate; items: { id: string; target: number }[] }

export interface Challenge {
  id: string
  startDate: ISODate
  days: number
  /** Metros enteros. */
  goals: PerDiscipline
  restWeekdays: number[]
  restDates: ISODate[]
  level: Level
  status: 'active' | 'archived'
  createdAt: number
  missions: MissionWeek[]
  /** Premios reales, por punto de control. */
  prizes: Record<string, string>
}

export interface PlanDay {
  challengeId: string
  date: ISODate
  kind: Discipline | 'rest'
  /** Lo que toca ese día. En días pasados o con actividad queda congelado. */
  meters: number
  /** Reparto original: es el peso con el que se redistribuye, así deshacer un cambio devuelve el plan anterior. */
  base: number
  /** Descanso tomado por molestias o cansancio. */
  wellbeing?: boolean
}

export interface Activity {
  id: string
  challengeId: string
  date: ISODate
  discipline: Discipline
  meters: number
  seconds: number
  effort?: number
  sleepHours?: number
  /** 0 nada, 1 leve, 2 molesta, 3 duele */
  pain?: number
  notes?: string
  pool?: { laps: number; length: number }
  source: 'manual' | 'gps'
  createdAt: number
  updatedAt: number
}
