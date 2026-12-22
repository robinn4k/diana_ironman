import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GpsDiscipline } from '../domain/gps'
import { formatDistance, formatDuration, formatPace } from '../domain/units'
import { t } from '../i18n/es'
import { useChallenge } from '../state/app'
import { discard, elapsed, pause, resume, start, useRecorder } from '../state/recorder'
import { Confirm, KindBadge, KindIcon, Title } from '../ui/bits'
import { WarnIcon } from '../ui/icons'

export const RouteMap = lazy(() => import('../ui/RouteMap'))

export function Record() {
  const { rec, recording, recovered, gps, awake, saveFailed, track } = useRecorder()
  const { challenge, today, days, settings: { units } } = useChallenge()
  const nav = useNavigate()
  const planned = days.find((d) => d.date === today)?.kind
  const [pick, setPick] = useState<GpsDiscipline>(planned === 'bike' ? 'bike' : 'run')
  const [sure, setSure] = useState(false)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!recording) return
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [recording])

  if (today < challenge.startDate) return <><Title back="/hoy">{t.gps.title}</Title><p>{t.activity.notYet}</p></>
  if (!rec) return (
    <div className="grid gap-4">
      <Title back="/hoy">{t.gps.title}</Title>
      <div role="radiogroup" aria-label={t.activity.discipline} className="grid grid-cols-2 gap-2">
        {(['bike', 'run'] as const).map((d) => (
          <button key={d} type="button" role="radio" aria-checked={d === pick} onClick={() => setPick(d)}
            className={`flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border-3 bg-card font-bold ${d === pick ? 'border-ink' : 'border-transparent text-muted'}`}>
            <KindIcon kind={d} size={44} />{t.kind[d]}
          </button>
        ))}
      </div>
      {(gps === 'denied' || gps === 'unavailable') && <p role="alert" className="card border-2 border-bad font-semibold">{t.gps.errors[gps]}</p>}
      <section className="card flex gap-3"><WarnIcon className="shrink-0 text-bike" />
        <div><p className="font-bold">{t.gps.warnTitle}</p><p className="mt-1 text-sm">{t.gps.warn}</p></div></section>
      <button className="btn btn-main min-h-16 !text-xl" onClick={() => void start(pick)}>{t.gps.start}</button>
      <p className="text-sm text-muted">{t.gps.privacy}</p>
    </div>
  )

  const ms = elapsed(rec)
  return (
    <div className="grid gap-4">
      <Title back="/hoy">{recording ? t.gps.recording : t.gps.paused}</Title>
      {recovered && <p role="status" className="card border-2 border-bike font-semibold">{t.gps.recovered}</p>}
      <section className="card">
        <div className="flex items-center gap-4"><KindBadge kind={rec.discipline} size={52} />
          <p className="num text-6xl">{formatDistance(track.meters, units, rec.discipline)}</p></div>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div><dt className="text-sm text-muted">{t.activity.time}</dt><dd className="num text-3xl" role="timer">{formatDuration(Math.floor(ms / 1000))}</dd></div>
          <div><dt className="text-sm text-muted">{rec.discipline === 'bike' ? t.activity.speed : t.activity.pace}</dt>
            <dd className="num text-3xl">{track.meters > 50 ? formatPace(rec.discipline, track.meters, ms / 1000, units) : '–'}</dd></div>
        </dl>
        {recording && <p role="status" className={`mt-3 text-sm font-bold ${gps === 'ok' ? 'text-run' : 'text-muted'}`}>{gps === 'ok' || gps === 'weak' ? t.gps.signal[gps] : t.gps.signal.searching}</p>}
        {recording && <p className="text-sm text-muted">{awake ? t.gps.awake : t.gps.notAwake}</p>}
        {gps === 'denied' && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{t.gps.errors.denied}</p>}
        {track.gaps.length > 0 && <p className="mt-2 text-sm font-semibold">{t.gps.gaps(track.gaps.length)}</p>}
        {saveFailed && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{t.gps.errors.save}</p>}
      </section>
      {recording ? <button className="btn btn-main min-h-20 !text-xl" onClick={() => void pause()}>{t.gps.pause}</button> : (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn min-h-20 !text-xl" onClick={() => void resume()}>{t.gps.resume}</button>
          <button className="btn btn-main min-h-20 !text-xl" onClick={() => nav('/actividad?gps=1')}>{t.gps.finish}</button>
        </div>
      )}
      {track.segments.length > 0 && <Suspense fallback={<div className="h-72 rounded-3xl bg-sunk" />}><RouteMap segments={track.segments} gaps={track.gaps} live /></Suspense>}
      {!recording && <button className="btn btn-bad" onClick={() => setSure(true)}>{t.gps.discard}</button>}
      {sure && <Confirm title={t.gps.discardTitle} body={t.gps.discardBody} yes={t.gps.discard} danger onYes={() => void discard()} onClose={() => setSure(false)} />}
    </div>
  )
}
