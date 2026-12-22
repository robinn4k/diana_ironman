import { addDays, toISO, type ISODate } from '../domain/dates'

/** El modo desarrollo usa otra base de datos y un reloj desplazable, así nunca toca los datos reales. */
const DEV = 'lazyiron.dev'
const OFFSET = 'lazyiron.dev.offset'
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }

export const isDev = (): boolean => read(DEV) === '1'
export const setDev = (on: boolean) => { write(DEV, on ? '1' : null); write(OFFSET, null) }
export const dayOffset = (): number => (isDev() ? Number(read(OFFSET)) || 0 : 0)
export const setDayOffset = (n: number) => write(OFFSET, String(n))

export const today = (): ISODate => addDays(toISO(new Date()), dayOffset())
export const now = (): number => Date.now() + dayOffset() * 86_400_000
export const newId = (): string => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
