import { useMemo, useState } from 'react'
import { addDays, type ISODate } from '../domain/dates'
import { findIssues, propose, type Issue, type Proposal } from '../domain/plan'
import { DISCIPLINES, type Activity, type Challenge, type PlanDay } from '../domain/types'
import { formatDistance, type Units } from '../domain/units'
import { t } from '../i18n/es'
import { longDate, shortDate } from '../i18n/format'
import { Confirm, KindIcon } from './bits'
import { WarnIcon } from './icons'

export function issueText(i: Issue, units: Units): string {
  if (i.type === 'noRest') return t.issues.noRest(i.days, i.limit)
  const m = formatDistance(i.meters, units, i.discipline)
  return i.type === 'unassigned' ? t.issues.unassigned(t.kind[i.discipline], m)
    : t.issues.tooLong(t.kind[i.discipline], m, formatDistance(i.limit, units, i.discipline))
}

function proposalText(p: Proposal): string {
  if (p.type === 'moreDays') return t.issues.moreDays(p.extra, longDate(addDays(p.challenge.startDate, p.challenge.days - 1)))
  if (p.type === 'fewerRests') return t.issues.fewerRests(p.removed.length)
  if (p.type === 'moreRests') return t.issues.moreRests(p.added.length)
  return t.issues.lessDistance
}

export function Issues({ challenge, days, activities, today, units, onApply }: {
  challenge: Challenge; days: PlanDay[]; activities: Activity[]; today: ISODate; units: Units; onApply: (p: Proposal) => void
}) {
  const [picked, setPicked] = useState<Proposal>()
  const issues = useMemo(() => findIssues(challenge, days, activities, today), [challenge, days, activities, today])
  const proposals = useMemo(() => propose(challenge, days, activities, today), [challenge, days, activities, today])
  if (!issues.length) return null
  const dates = picked?.type === 'fewerRests' ? picked.removed : picked?.type === 'moreRests' ? picked.added : []
  return (
    <section className="card border-2 border-bike">
      <h2 className="mb-2 flex items-center gap-2 text-xl"><WarnIcon className="text-bike" />
        {issues.every((i) => i.type === 'unassigned') ? t.issues.overTitle : t.issues.title}</h2>
      <ul className="grid gap-1.5">{issues.map((i, k) => <li key={k}>{issueText(i, units)}</li>)}</ul>
      <p className="mb-2 mt-4 text-sm font-bold text-muted">{proposals.length ? t.issues.options : t.issues.none}</p>
      <div className="grid gap-2">
        {proposals.map((p) => <button key={p.type} className="btn justify-start text-left" onClick={() => setPicked(p)}>{proposalText(p)}</button>)}
      </div>
      {picked && (
        <Confirm title={t.issues.confirm} yes={t.issues.apply} onYes={() => onApply(picked)} onClose={() => setPicked(undefined)} body={<>
          <p className="mb-3 font-bold">{proposalText(picked)}</p>
          {picked.type === 'lessDistance' && <>
            <p>{t.issues.newGoals}</p>
            <ul className="my-2 grid gap-1">{DISCIPLINES.map((d) => (
              <li key={d} className="flex items-center gap-2"><KindIcon kind={d} />{t.kind[d]}: {formatDistance(challenge.goals[d], units, d)} → <strong>{formatDistance(picked.challenge.goals[d], units, d)}</strong></li>
            ))}</ul></>}
          {dates.length > 0 && <p className="mb-2">{t.issues.datesChanged}: {dates.map((d) => shortDate(d)).join(' · ')}</p>}
          <p className="text-muted">{t.issues.reorder}</p>
        </>} />
      )}
    </section>
  )
}
