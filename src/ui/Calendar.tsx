import { weekday, type ISODate } from '../domain/dates'
import type { DayStatus } from '../domain/status'
import type { PlanDay } from '../domain/types'
import type { Units } from '../domain/units'
import { formatDistance, formatNumber, fromMeters } from '../domain/units'
import { t } from '../i18n/es'
import { longDate, monthDay } from '../i18n/format'
import { KindIcon } from './bits'
import { CheckIcon, HalfIcon, XIcon } from './icons'

export function StatusMark({ status, size = 14 }: { status: DayStatus; size?: number }) {
  if (status === 'done') return <CheckIcon size={size} className="text-run" />
  if (status === 'partial') return <HalfIcon size={size} className="text-bike" />
  if (status === 'missed') return <XIcon size={size} strokeWidth={3} className="text-muted" />
  return null
}

const compact = (d: PlanDay, units: Units) => (d.kind === 'swim' && units === 'km' ? formatDistance(d.meters, units, 'swim') : formatNumber(fromMeters(d.meters, units), 1))

export function Calendar({ days, status, units, today, onPick, selected }: {
  days: PlanDay[]; status: (d: PlanDay) => DayStatus; units: Units; today: ISODate
  onPick?: (d: PlanDay) => void; selected?: (d: PlanDay) => boolean
}) {
  if (!days.length) return null
  return (
    <div>
      <div aria-hidden="true" className="mb-1 grid grid-cols-7 text-center text-sm font-bold text-muted">
        {t.weekdays.map((d) => <span key={d}>{d}</span>)}
      </div>
      <ul className="grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const s = status(d)
          const isToday = d.date === today
          const text = [longDate(d.date), isToday ? t.plan.today : '', t.kind[d.kind],
            d.kind !== 'rest' && d.meters ? formatDistance(d.meters, units, d.kind) : '', t.status[s]].filter(Boolean).join(', ')
          const first = i === 0 || d.date.endsWith('-01')
          const body = (<>
            <span className={`text-[11px] font-bold leading-none ${isToday ? 'rounded-full bg-accent px-1.5 py-0.5 text-on-accent' : 'text-muted'}`}>
              {first ? monthDay(d.date) : Number(d.date.slice(8))}
            </span>
            <KindIcon kind={d.kind} size={22} />
            <span className="flex h-3.5 items-center text-[11px] font-bold leading-none">
              {s === 'pending' && d.kind !== 'rest' ? compact(d, units) : <StatusMark status={s} />}
            </span>
          </>)
          const cls = `flex h-[68px] w-full flex-col items-center justify-between rounded-xl py-1.5 ${
            d.kind === 'rest' ? 'bg-sunk' : 'bg-card'} ${selected?.(d) ? 'ring-3 ring-ink' : isToday ? 'ring-3 ring-accent' : ''}`
          return (
            <li key={d.date} style={i === 0 ? { gridColumnStart: weekday(d.date) + 1 } : undefined}>
              {onPick ? <button className={cls} aria-label={text} onClick={() => onPick(d)}>{body}</button>
                : <div className={cls}><span className="sr-only">{text}</span><span aria-hidden="true" className="contents">{body}</span></div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
