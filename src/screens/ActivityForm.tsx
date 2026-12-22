import { useLiveQuery } from 'dexie-react-hooks'
import { Suspense, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { db, deleteActivity, saveActivity, saveRecording } from '../db/repo'
import { isISODate, type ISODate } from '../domain/dates'
import { needsRecovery } from '../domain/game'
import { toRoute } from '../domain/gps'
import { DISCIPLINES, type Activity, type Discipline } from '../domain/types'
import { checkPlausible, formatDistance, formatDuration, formatPace, fromMeters, inputNumber, parseDecimal, toMeters, type Units } from '../domain/units'
import { t } from '../i18n/es'
import { newId, now } from '../state/clock'
import { useChallenge } from '../state/app'
import { elapsed, forget, useRecorder, type Recording } from '../state/recorder'
import { RouteMap } from './Record'
import { Choice, Field, Group, KindIcon, Title } from '../ui/bits'
import { WarnIcon } from '../ui/icons'
import { toast } from '../ui/toast'

const POOLS = [25, 50]
/** La natación siempre se anota en metros; bici y carrera, en la unidad elegida. */
const show = (d: Discipline, m: number, u: Units) => (m > 0 ? (d === 'swim' ? String(m) : inputNumber(fromMeters(m, u))) : '')
const int = (s: string) => (s.trim() === '' ? 0 : /^\d+$/.test(s.trim()) ? Number(s) : NaN)

function timeOf(h: string, m: string, s: string): number | null {
  const [a, b, c] = [int(h), int(m), int(s)]
  if ([a, b, c].some(Number.isNaN) || (a > 0 && b > 59) || (a + b > 0 && c > 59)) return null
  const total = a * 3600 + b * 60 + c
  return total > 0 && total < 172_800 ? total : null
}

export function ActivityForm() {
  const { id } = useParams()
  const { rec } = useRecorder()
  const wantsGps = useSearchParams()[0].get('gps') === '1'
  const { activities, challenge, today } = useChallenge()
  const old = activities.find((a) => a.id === id)
  if (id && !old) return <Navigate to="/progreso" replace />
  if (wantsGps && !rec) return <Navigate to="/hoy" replace />
  if (today < challenge.startDate) return <><Title back="/hoy">{t.activity.newTitle}</Title><p>{t.activity.notYet}</p></>
  return <Form key={id ?? (wantsGps ? 'gps' : 'new')} old={old} gps={wantsGps && rec ? rec : undefined} />
}

function Form({ old, gps }: { old?: Activity; gps?: Recording }) {
  const { track } = useRecorder()
  const saved = useLiveQuery(async () => (old ? await db.routes.get(old.id) : undefined), [old?.id])
  const route = gps ? track : saved
  // Con el GPS pausado, el tiempo ya no cambia.
  const gpsSeconds = gps ? Math.round(elapsed(gps) / 1000) : 0
  const { game, challenge, days, acts, today, settings } = useChallenge()
  const { units } = settings
  const nav = useNavigate()
  const [params] = useSearchParams()
  const asked = params.get('date')
  const plannedFor = (date: ISODate) => {
    const d = days.find((x) => x.date === date)
    return d && d.kind !== 'rest' && !acts.get(date)?.length ? { discipline: d.kind, meters: d.meters } : undefined
  }
  const startDate = old?.date ?? gps?.date ?? (asked && isISODate(asked) && asked >= challenge.startDate && asked <= today ? asked : today)
  const first = old ?? (gps && { discipline: gps.discipline, meters: Math.round(track.meters) }) ?? plannedFor(startDate)

  const [date, setDate] = useState(startDate)
  const [discipline, setDiscipline] = useState<Discipline>(first?.discipline ?? 'run')
  // Se conservan los metros exactos mientras no se toque el texto.
  const [dist, setDist] = useState({ text: show(first?.discipline ?? 'run', first?.meters ?? 0, units), meters: first?.meters ?? 0 })
  const [touched, setTouched] = useState(!!old || !!gps)
  const [byLaps, setByLaps] = useState(!!old?.pool)
  const [laps, setLaps] = useState(old?.pool ? String(old.pool.laps) : '')
  const [pool, setPool] = useState<number>(old?.pool?.length ?? 25)
  const [custom, setCustom] = useState(!!old?.pool && !POOLS.includes(old.pool.length))
  const [customText, setCustomText] = useState(old?.pool ? inputNumber(old.pool.length) : '')
  const initial = old?.seconds ?? gpsSeconds
  const [h, setH] = useState(initial >= 3600 ? String(Math.floor(initial / 3600)) : '')
  const [m, setM] = useState(initial ? String(Math.floor((initial % 3600) / 60)) : '')
  const [s, setS] = useState(initial ? String(initial % 60) : '')
  const [effort, setEffort] = useState(old?.effort)
  const [pain, setPain] = useState(old?.pain)
  const [sleep, setSleep] = useState(old?.sleepHours !== undefined ? inputNumber(old.sleepHours) : '')
  const [notes, setNotes] = useState(old?.notes ?? '')
  const [tried, setTried] = useState(false)
  const [accepted, setAccepted] = useState('')
  const [busy, setBusy] = useState(false)

  const isGps = !!gps || old?.source === 'gps'
  const usingLaps = discipline === 'swim' && byLaps
  const poolLen = custom ? parseDecimal(customText) ?? 0 : pool
  const lapN = int(laps) || 0
  const poolOk = poolLen >= 1 && poolLen <= 1000 && lapN > 0
  const meters = usingLaps ? (poolOk ? Math.round(lapN * poolLen) : 0) : dist.meters
  const seconds = timeOf(h, m, s)
  const sleepN = sleep.trim() ? parseDecimal(sleep) : undefined
  const dateOk = isISODate(date) && date >= challenge.startDate && date <= today
  const sleepOk = sleepN === undefined || (sleepN !== null && sleepN <= 24)
  const doubt = meters > 0 && seconds ? checkPlausible(discipline, meters, seconds) : null
  const doubtKey = `${discipline}|${meters}|${seconds}`
  const planned = days.find((d) => d.date === date)

  const prefill = (d: ISODate) => {
    const p = plannedFor(d)
    if (touched || !p) return
    setDiscipline(p.discipline)
    setDist({ text: show(p.discipline, p.meters, units), meters: p.meters })
  }
  const pickDiscipline = (d: Discipline) => {
    setDiscipline(d)
    if (d === discipline) return
    const p = plannedFor(date)
    if (!touched) setDist(p?.discipline === d ? { text: show(d, p.meters, units), meters: p.meters } : { text: '', meters: 0 })
    else setDist((x) => ({ text: show(d, x.meters, units), meters: x.meters }))
  }
  const typeDistance = (text: string) => {
    setTouched(true)
    const n = parseDecimal(text)
    setDist({ text, meters: n === null ? 0 : discipline === 'swim' ? Math.round(n) : toMeters(n, units) })
  }

  const submit = async () => {
    setTried(true)
    if (!(meters > 0) || !seconds || !dateOk || !sleepOk || busy) return
    if (doubt && accepted !== doubtKey) return setAccepted(doubtKey)
    setBusy(true)
    const a: Activity = {
      id: old?.id ?? newId(), challengeId: challenge.id, date, discipline, meters, seconds,
      ...(effort ? { effort } : {}), ...(pain !== undefined ? { pain } : {}),
      ...(typeof sleepN === 'number' ? { sleepHours: sleepN } : {}), ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(usingLaps ? { pool: { laps: lapN, length: poolLen } } : {}),
      source: old?.source ?? (gps ? 'gps' : 'manual'), createdAt: old?.createdAt ?? now(), updatedAt: now(),
    }
    if (gps) { await saveRecording(a, toRoute(a.id, track)); forget() }
    else await saveActivity(a)
    if (!game) toast(t.activity.saved)
    nav(old ? '/progreso' : '/hoy', { replace: true, state: { recover: date === today && needsRecovery(a) } })
  }
  const remove = async () => {
    if (!old) return
    const gone = await deleteActivity(old.id)
    nav('/progreso', { replace: true })
    toast(t.activity.deleted, { label: t.activity.undo, run: () => void saveActivity(old, gone) })
  }
  const timeField = (label: string, unit: string, v: string, set: (v: string) => void) => (
    <label className="flex flex-1 items-center gap-1.5">
      <input className="field num !px-2 text-center !text-2xl" inputMode="numeric" pattern="[0-9]*" placeholder="0" aria-label={label}
        value={v} maxLength={3} onFocus={(e) => e.target.select()} onChange={(e) => set(e.target.value)} />
      <span aria-hidden="true" className="text-sm font-bold text-muted">{unit}</span>
    </label>
  )

  return (
    <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
      <Title back={old ? '/progreso' : gps ? '/gps' : '/hoy'}>{old ? t.activity.editTitle : gps ? t.gps.review : t.activity.newTitle}</Title>
      {route && route.segments.length > 0 && <Suspense fallback={<div className="h-72 rounded-3xl bg-sunk" />}><RouteMap segments={route.segments} gaps={route.gaps} /></Suspense>}
      {gps && <p className="-mt-2 text-sm text-muted">{t.gps.fix}</p>}
      {route && route.gaps.length > 0 && <p className="card flex gap-3 text-sm font-semibold"><WarnIcon className="shrink-0 text-bike" />{t.gps.gapsBody(route.gaps.length, formatDuration(route.gaps.reduce((x, g) => x + g.seconds, 0)))}</p>}
      <div role="radiogroup" aria-label={t.activity.discipline} className={`grid gap-2 ${isGps ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {DISCIPLINES.filter((d) => !isGps || d !== 'swim').map((d) => (
          <button key={d} type="button" role="radio" aria-checked={d === discipline} onClick={() => pickDiscipline(d)}
            className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-3 bg-card font-bold ${d === discipline ? 'border-ink' : 'border-transparent text-muted'}`}>
            <KindIcon kind={d} size={30} />{t.kind[d]}
          </button>
        ))}
      </div>

      <Field label={t.activity.date} error={dateOk ? null : t.activity.errors.date}>
        <input className="field" type="date" value={date} min={challenge.startDate} max={today} onChange={(e) => { setDate(e.target.value); prefill(e.target.value) }} />
      </Field>
      {planned && !old && planned.kind !== discipline && <p className="-mt-2 text-sm text-muted">
        {planned.kind === 'rest' ? t.activity.restNote : t.activity.otherNote(t.kind[planned.kind])}</p>}

      {discipline === 'swim' && <Choice label={t.activity.howSwim} value={byLaps ? 'laps' : 'm'} onChange={(v) => setByLaps(v === 'laps')}
        options={[{ value: 'm', label: t.activity.meters }, { value: 'laps', label: t.activity.laps }]} />}
      {usingLaps ? (
        <div className="grid gap-4">
          <Field label={t.activity.laps} hint={poolOk ? t.activity.lapsTotal(formatDistance(meters, 'km', 'swim')) : undefined} error={tried && !(meters > 0) ? t.activity.errors.distance : null}>
            <input className="field num !min-h-16 !text-4xl" inputMode="numeric" value={laps} onChange={(e) => { setTouched(true); setLaps(e.target.value) }} />
          </Field>
          <Group label={t.activity.pool}>
            <Choice label={t.activity.pool} value={custom ? 0 : pool} onChange={(v) => { setCustom(v === 0); if (v) setPool(v) }}
              options={[...POOLS.map((p) => ({ value: p, label: `${p} m` })), { value: 0, label: t.activity.custom }]} />
            {custom && <input className="field mt-2" aria-label={t.activity.customPool} placeholder={t.activity.customPool} inputMode="decimal" value={customText} onChange={(e) => setCustomText(e.target.value)} />}
          </Group>
        </div>
      ) : (
        <Field label={`${t.activity.distance} (${discipline === 'swim' ? 'm' : units})`} error={tried && !(meters > 0) ? t.activity.errors.distance : null}>
          <input className="field num !min-h-16 !text-4xl" inputMode="decimal" value={dist.text} placeholder="0" onFocus={(e) => e.target.select()} onChange={(e) => typeDistance(e.target.value)} />
        </Field>
      )}

      <Group label={t.activity.time}>
        <div className="flex gap-2">
          {timeField(t.activity.hours, t.activity.h, h, setH)}
          {timeField(t.activity.minutes, t.activity.min, m, setM)}
          {timeField(t.activity.seconds, t.activity.s, s, setS)}
        </div>
        {tried && !seconds && <p role="alert" className="mt-1.5 text-sm font-semibold text-bad">{t.activity.errors.time}</p>}
      </Group>
      {meters > 0 && seconds && (
        <p className="flex items-baseline justify-between rounded-2xl bg-sunk px-4 py-3" aria-live="polite">
          <span className="font-bold">{discipline === 'bike' ? t.activity.speed : t.activity.pace}</span>
          <span className="num text-2xl">{formatPace(discipline, meters, seconds, units)}</span>
        </p>
      )}

      <details className="card" open={!!old && (effort !== undefined || pain !== undefined || !!sleep || !!notes)}>
        <summary className="flex min-h-10 items-center font-bold">{t.activity.more}</summary>
        <div className="mt-3 grid gap-5">
          <Group label={t.activity.effort} hint={t.activity.effortHint}>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-pressed={effort === n} className="chip !px-0" onClick={() => setEffort(effort === n ? undefined : n)}>{n}</button>
              ))}
            </div>
          </Group>
          <Group label={t.activity.pain}>
            <div className="grid grid-cols-2 gap-2">
              {t.activity.pains.map((p, i) => <button key={p} type="button" aria-pressed={pain === i} className="chip" onClick={() => setPain(pain === i ? undefined : i)}>{p}</button>)}
            </div>
          </Group>
          <Field label={t.activity.sleep} error={sleepOk ? null : t.activity.errors.sleep}>
            <input className="field" inputMode="decimal" value={sleep} onChange={(e) => setSleep(e.target.value)} />
          </Field>
          <Field label={t.activity.notes}>
            <textarea className="field" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </details>

      {doubt && <p role="alert" className="card flex items-center gap-3 border-2 border-bike font-semibold"><WarnIcon className="shrink-0 text-bike" />{t.activity.doubts[doubt]}</p>}
      <button className="btn btn-main w-full" disabled={busy}>{doubt && accepted === doubtKey ? t.activity.saveAnyway : t.common.save}</button>
      {old && <button type="button" className="btn btn-bad" onClick={() => void remove()}>{t.activity.delete}</button>}
    </form>
  )
}
