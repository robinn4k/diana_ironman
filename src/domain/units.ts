import { lang, locale } from '../i18n/lang'
import type { Discipline } from './types'

export type Units = 'km' | 'mi'
export const MILE = 1609.344

export const toMeters = (value: number, units: Units): number => Math.round(value * (units === 'km' ? 1000 : MILE))
export const fromMeters = (m: number, units: Units): number => m / (units === 'km' ? 1000 : MILE)

/** Acepta "5,3", "5.3" y "1.234,5" / "1,234.5" (el último separador es el decimal). */
export function parseDecimal(text: string): number | null {
  const s = text.trim().replace(/\s/g, '')
  if (!/^\d*(?:[.,]\d*)*$/.test(s) || !/\d/.test(s)) return null
  const cut = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'))
  if (cut < 0) return Number(s)
  const seps = s.replace(/\d/g, '')
  // Dos separadores iguales ("1.234.567") son miles; no se puede adivinar el decimal.
  if (seps.length > 1 && new Set(seps.slice(0, -1)).has(seps.at(-1)!)) return null
  return Number(`${s.slice(0, cut).replace(/[.,]/g, '') || '0'}.${s.slice(cut + 1) || '0'}`)
}

export const formatNumber = (n: number, max = 2, min = 0): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: max, minimumFractionDigits: min, useGrouping: true }).format(n)

/** Texto para precargar un campo: sin separador de miles y con el decimal del idioma. */
export const inputNumber = (n: number, max = 3): string => String(Number(n.toFixed(max))).replace('.', lang === 'en' ? '.' : ',')

/** La natación se muestra en metros por debajo de 10 km; lo demás, en km o millas. */
export function formatDistance(m: number, units: Units, discipline?: Discipline): string {
  if (discipline === 'swim' && units === 'km' && m < 10_000) return `${formatNumber(m, 0)} m`
  const v = fromMeters(m, units)
  return `${formatNumber(v, v >= 100 ? 1 : 2)} ${units}`
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds)
  const h = Math.floor(s / 3600)
  const mm = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`
}

/** Natación: min/100 m. Carrera: min/km o min/mi. Bici: km/h o mph. */
export function formatPace(d: Discipline, meters: number, seconds: number, units: Units): string {
  if (meters <= 0 || seconds <= 0) return '–'
  if (d === 'swim') return `${formatDuration((seconds / meters) * 100)} /100 m`
  const dist = fromMeters(meters, units)
  if (d === 'bike') return `${formatNumber(dist / (seconds / 3600), 1)} ${units === 'km' ? 'km/h' : 'mph'}`
  return `${formatDuration(seconds / dist)} /${units}`
}

/** Velocidades (m/s) fuera de las cuales el dato probablemente es una errata. */
const PLAUSIBLE: Record<Discipline, [number, number]> = { swim: [0.25, 2.2], bike: [1.5, 18], run: [0.9, 6.6] }
const MAX_METERS: Record<Discipline, number> = { swim: 10_000, bike: 250_000, run: 60_000 }

export type Doubt = 'tooFast' | 'tooSlow' | 'tooLong'
export function checkPlausible(d: Discipline, meters: number, seconds: number): Doubt | null {
  if (meters > MAX_METERS[d]) return 'tooLong'
  if (seconds <= 0) return null
  const v = meters / seconds
  return v > PLAUSIBLE[d][1] ? 'tooFast' : v < PLAUSIBLE[d][0] ? 'tooSlow' : null
}
