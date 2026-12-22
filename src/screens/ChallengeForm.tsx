import { useState } from 'react'
import { dateRange, isISODate, weekday, type ISODate } from '../domain/dates'
import { DEFAULT_DAYS, DEFAULT_GOALS, MAX_DAYS, MIN_ACTIVE_DAYS } from '../domain/plan'
import { DISCIPLINES, LEVELS, type Challenge, type Discipline, type Level } from '../domain/types'
import { fromMeters, inputNumber, parseDecimal, toMeters, type Units } from '../domain/units'
import { t } from '../i18n/es'
import { shortDate } from '../i18n/format'
import { newId, now, today as clockToday } from '../state/clock'
import { Choice, Field, Group, KindIcon } from '../ui/bits'
import { XIcon } from '../ui/icons'

export interface Draft {
  start: ISODate; days: string; units: Units; level: Level
  goals: Record<Discipline, { text: string; meters: number | null }>
  restWeekdays: number[]; restDates: ISODate[]
}
const goalText = (m: number, u: Units) => ({ text: inputNumber(fromMeters(m, u)), meters: m })
export const newDraft = (units: Units = 'km'): Draft => ({
  start: clockToday(), days: String(DEFAULT_DAYS), units, level: 'medium',
  goals: { swim: goalText(DEFAULT_GOALS.swim, units), bike: goalText(DEFAULT_GOALS.bike, units), run: goalText(DEFAULT_GOALS.run, units) },
  restWeekdays: [0, 4], restDates: [],
})

export function ChallengeForm({ draft, onChange, onDone }: { draft: Draft; onChange: (d: Draft) => void; onDone: (c: Challenge) => void }) {
  const [tried, setTried] = useState(false)
  const [rest, setRest] = useState('')
  const set = (p: Partial<Draft>) => onChange({ ...draft, ...p })
  const days = /^\d+$/.test(draft.days.trim()) ? Number(draft.days) : 0
  const daysOk = days >= MIN_ACTIVE_DAYS && days <= MAX_DAYS
  const dateOk = isISODate(draft.start)
  const range = dateOk && daysOk ? dateRange(draft.start, days) : []
  const active = range.filter((d) => !draft.restWeekdays.includes(weekday(d)) && !draft.restDates.includes(d)).length
  const goalsOk = DISCIPLINES.every((d) => (draft.goals[d].meters ?? 0) > 0)
  const ok = daysOk && dateOk && goalsOk && active >= MIN_ACTIVE_DAYS

  // Los metros son la verdad: cambiar de unidad solo cambia el texto, sin perder precisión.
  const setUnits = (units: Units) => set({ units, goals: Object.fromEntries(DISCIPLINES.map((d) =>
    [d, draft.goals[d].meters ? goalText(draft.goals[d].meters, units) : draft.goals[d]])) as Draft['goals'] })
  const setGoal = (d: Discipline, text: string) => {
    const n = parseDecimal(text)
    set({ goals: { ...draft.goals, [d]: { text, meters: n === null ? null : toMeters(n, draft.units) } } })
  }
  const submit = () => {
    setTried(true)
    if (!ok) return
    onDone({ id: newId(), startDate: draft.start, days, level: draft.level, restWeekdays: draft.restWeekdays,
      restDates: draft.restDates.filter((d) => range.includes(d)), status: 'active', createdAt: now(), missions: [], prizes: {},
      goals: { swim: draft.goals.swim.meters!, bike: draft.goals.bike.meters!, run: draft.goals.run.meters! } })
  }

  return (
    <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); submit() }}>
      <p className="text-muted">{t.create.intro}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.create.start} error={dateOk ? null : t.create.errors.date}>
          <input className="field" type="date" value={draft.start} onChange={(e) => set({ start: e.target.value })} />
        </Field>
        <Field label={t.create.days} error={daysOk ? null : t.create.errors.days(MAX_DAYS)}>
          <input className="field" inputMode="numeric" value={draft.days} aria-invalid={!daysOk} onChange={(e) => set({ days: e.target.value })} />
        </Field>
      </div>
      {dateOk && draft.start < clockToday() && <p className="card text-sm">{t.create.past}</p>}
      <Group label={t.create.units}>
        <Choice label={t.create.units} value={draft.units} onChange={setUnits} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} />
      </Group>
      <Group label={t.create.goals}>
        <div className="grid gap-2">
          {DISCIPLINES.map((d) => (
            <label key={d} className="card flex items-center gap-3 !py-2">
              <KindIcon kind={d} size={28} />
              <span className="flex-1 font-semibold">{t.kind[d]}</span>
              <input className="field num !w-32 text-right !text-xl" inputMode="decimal" value={draft.goals[d].text}
                aria-invalid={!((draft.goals[d].meters ?? 0) > 0)} onChange={(e) => setGoal(d, e.target.value)} />
              <span className="w-7 font-semibold text-muted">{draft.units}</span>
            </label>
          ))}
        </div>
        {!goalsOk && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{t.create.errors.goal}</p>}
      </Group>
      <Group label={t.create.restDays}>
        <div className="grid grid-cols-7 gap-1">
          {t.weekdays.map((d, i) => (
            <button key={d} type="button" aria-label={t.weekdayNames[i]} aria-pressed={draft.restWeekdays.includes(i)} className="chip !min-w-0 !px-0"
              onClick={() => set({ restWeekdays: draft.restWeekdays.includes(i) ? draft.restWeekdays.filter((x) => x !== i) : [...draft.restWeekdays, i] })}>{d}</button>
          ))}
        </div>
      </Group>
      <Group label={t.create.restDates}>
        <div className="flex gap-2">
          <input className="field" type="date" aria-label={t.create.restDate} value={rest} min={draft.start} onChange={(e) => setRest(e.target.value)} />
          <button type="button" className="btn" disabled={!isISODate(rest)} onClick={() => { set({ restDates: [...new Set([...draft.restDates, rest])].sort() }); setRest('') }}>{t.common.add}</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {draft.restDates.map((d) => (
            <button key={d} type="button" className="chip" aria-label={`${t.common.remove} ${shortDate(d)}`}
              onClick={() => set({ restDates: draft.restDates.filter((x) => x !== d) })}>{shortDate(d)}<XIcon size={16} /></button>
          ))}
        </div>
      </Group>
      <Group label={t.create.level} hint={t.create.levelHint}>
        <Choice label={t.create.level} value={draft.level} onChange={(level) => set({ level })} options={LEVELS.map((l) => ({ value: l, label: t.create.levels[l] }))} />
      </Group>
      <div>
        {range.length > 0 && <p className="mb-3 text-center font-bold">{t.create.summary(active, range.length - active)}</p>}
        {(tried || active < MIN_ACTIVE_DAYS) && range.length > 0 && active < MIN_ACTIVE_DAYS && <p role="alert" className="mb-3 text-center text-sm font-semibold text-bad">{t.create.errors.active}</p>}
        <button className="btn btn-main w-full" disabled={tried && !ok}>{t.create.next}</button>
      </div>
    </form>
  )
}
