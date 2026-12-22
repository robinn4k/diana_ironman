import { useState } from 'react'
import { Link } from 'react-router-dom'
import { applyPlan } from '../db/repo'
import { addDays } from '../domain/dates'
import { findIssues, isPending, redistribute, setKind, swapDays } from '../domain/plan'
import { DISCIPLINES, type PlanDay } from '../domain/types'
import { formatDistance } from '../domain/units'
import { t } from '../i18n/es'
import { cap, longDate, monthDay } from '../i18n/format'
import { useChallenge } from '../state/app'
import { Confirm, KindBadge, KindIcon, Sheet, Title } from '../ui/bits'
import { Calendar, StatusMark } from '../ui/Calendar'
import { Issues, issueText } from '../ui/Issues'

export function Plan() {
  const { challenge, days, activities, acts, today, settings, status } = useChallenge()
  const [open, setOpen] = useState<string>()
  const [moving, setMoving] = useState<string>()
  const [risky, setRisky] = useState<{ days: PlanDay[]; why: string[] }>()
  const day = days.find((d) => d.date === open)
  const units = settings.units
  const pending = (d: PlanDay) => isPending(d, activities, today)

  const change = (next: PlanDay[]) => {
    setOpen(undefined)
    setMoving(undefined)
    const result = redistribute(next, activities, challenge.goals, today)
    const before = new Set(findIssues(challenge, days, activities, today).map((i) => i.type + ('discipline' in i ? i.discipline : '')))
    const added = findIssues(challenge, result, activities, today).filter((i) => !before.has(i.type + ('discipline' in i ? i.discipline : '')))
    if (added.length) setRisky({ days: result, why: added.map((i) => issueText(i, units)) })
    else void applyPlan(challenge, result)
  }
  const pick = (d: PlanDay) => {
    if (!moving) return setOpen(d.date)
    if (d.date !== moving && pending(d)) change(swapDays(days, moving, d.date))
    else setMoving(undefined)
  }
  const mine = day ? acts.get(day.date) ?? [] : []

  return (
    <div className="grid gap-5">
      <div>
        <Title>{t.plan.title}</Title>
        <p className="-mt-3 text-muted">{t.plan.range(monthDay(challenge.startDate), monthDay(addDays(challenge.startDate, challenge.days - 1)))}</p>
      </div>
      <Issues challenge={challenge} days={days} activities={activities} today={today} units={units} onApply={(p) => void applyPlan(p.challenge, p.days)} />
      {moving && (
        <div role="status" className="card sticky top-2 z-10 flex items-center gap-3 border-2 border-ink">
          <p className="flex-1 font-semibold">{cap(longDate(moving))}. {t.plan.moveHint}</p>
          <button className="btn" onClick={() => setMoving(undefined)}>{t.common.cancel}</button>
        </div>
      )}
      <Calendar days={days} units={units} today={today} status={status} onPick={pick} selected={(d) => d.date === moving} />
      <ul aria-label={t.plan.legend} className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
        {[...DISCIPLINES, 'rest' as const].map((k) => <li key={k} className="flex items-center gap-1.5"><KindIcon kind={k} size={18} />{t.kind[k]}</li>)}
        {(['done', 'partial', 'missed'] as const).map((s) => <li key={s} className="flex items-center gap-1.5"><StatusMark status={s} />{t.status[s]}</li>)}
      </ul>

      {day && (
        <Sheet title={cap(longDate(day.date))} onClose={() => setOpen(undefined)}>
          <div className="card mb-4 flex items-center gap-4">
            <KindBadge kind={day.kind} size={56} />
            <div>
              <p className="font-bold">{day.kind === 'rest' ? t.status[status(day)] : `${t.kind[day.kind]} · ${t.status[status(day)]}`}</p>
              {day.kind !== 'rest' && day.meters > 0 && <p className="num mt-1 text-3xl">{formatDistance(day.meters, units, day.kind)}</p>}
              {day.kind !== 'rest' && day.meters === 0 && <p className="text-sm text-muted">{t.plan.freeDay}</p>}
              {day.wellbeing && <p className="text-sm text-muted">{t.plan.wellbeing}</p>}
              {mine.map((a) => <p key={a.id} className="mt-1 flex items-center gap-1.5 text-sm font-semibold"><KindIcon kind={a.discipline} size={18} />{t.plan.done}: {formatDistance(a.meters, units, a.discipline)}</p>)}
            </div>
          </div>
          {day.date <= today && <Link className="btn btn-main mb-4 w-full" to={`/actividad?date=${day.date}`}>{t.today.add}</Link>}
          {pending(day) ? (
            <div className="grid gap-3">
              <button className="btn" onClick={() => { setMoving(day.date); setOpen(undefined) }}>{t.plan.move}</button>
              <p className="font-bold">{t.plan.changeKind}</p>
              <div className="grid grid-cols-3 gap-2">
                {[...DISCIPLINES, 'rest' as const].filter((k) => k !== day.kind).map((k) => (
                  <button key={k} className="btn flex-col !gap-1 text-sm" onClick={() => change(setKind(days, day.date, k))}><KindIcon kind={k} />{t.kind[k]}</button>
                ))}
              </div>
            </div>
          ) : <p className="text-muted">{t.plan.frozen}</p>}
        </Sheet>
      )}
      {risky && <Confirm title={t.plan.confirmTitle} yes={t.plan.confirmYes} onClose={() => setRisky(undefined)}
        onYes={() => void applyPlan(challenge, risky.days)}
        body={<ul className="grid gap-2">{risky.why.map((w) => <li key={w}>{w}</li>)}</ul>} />}
    </div>
  )
}
