import type { ISODate } from '../domain/dates'
import { locale } from './lang'

const parse = (iso: ISODate) => new Date(`${iso}T00:00:00Z`)
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat(locale, { ...o, timeZone: 'UTC' }); return (iso: ISODate) => f.format(parse(iso)) }
export const longDate = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
export const monthDay = fmt({ day: 'numeric', month: 'short' })
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
