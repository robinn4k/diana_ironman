/** Fechas como día local "AAAA-MM-DD": sin horas no hay sorpresas con zonas horarias ni cambios de hora. */
export type ISODate = string

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const utc = (iso: ISODate): number => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export const addDays = (iso: ISODate, n: number): ISODate => new Date(utc(iso) + n * 86_400_000).toISOString().slice(0, 10)

/** Días de `a` a `b` (negativo si b es anterior). */
export const diffDays = (a: ISODate, b: ISODate): number => Math.round((utc(b) - utc(a)) / 86_400_000)

/** 0 = lunes … 6 = domingo */
export const weekday = (iso: ISODate): number => (new Date(utc(iso)).getUTCDay() + 6) % 7

export const isISODate = (v: unknown): v is ISODate =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(utc(v)) && addDays(v, 0) === v

export const dateRange = (start: ISODate, days: number): ISODate[] => Array.from({ length: days }, (_, i) => addDays(start, i))
