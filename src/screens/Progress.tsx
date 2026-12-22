import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db/repo'
import { totals } from '../domain/plan'
import { estimateEnd, fractions, overall, progressCurve, records } from '../domain/stats'
import { DISCIPLINES, type Discipline } from '../domain/types'
import { formatDistance, formatDuration, formatPace } from '../domain/units'
import { t } from '../i18n/es'
import { cap, longDate, shortDate } from '../i18n/format'
import { useChallenge } from '../state/app'
import { Bar, Choice, KindBadge, KindIcon, Title } from '../ui/bits'
import { RouteThumb } from '../ui/RouteThumb'
import { Curve } from '../ui/Curve'

export function Progress() {
  const { challenge, days, activities, today, settings: { units } } = useChallenge()
  const [which, setWhich] = useState<Discipline | 'all'>('all')
  const routes = useLiveQuery(() => db.routes.where('activityId').anyOf(activities.filter((a) => a.source === 'gps').map((a) => a.id)).toArray(), [activities]) ?? []
  const done = totals(activities)
  const f = fractions(challenge.goals, activities)
  const curve = useMemo(() => progressCurve(challenge, days, activities, today, which), [challenge, days, activities, today, which])
  const end = estimateEnd(challenge, activities, today)
  const recs = DISCIPLINES.map((d) => ({ d, ...records(activities, d) })).filter((r) => r.longest)
  const history = [...activities].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1))
  return (
    <div className="grid gap-5">
      <Title>{t.progress.title}</Title>
      <section className="card grid gap-5">
        {DISCIPLINES.map((d) => (
          <div key={d}>
            <div className="mb-2 flex items-center gap-3">
              <KindBadge kind={d} size={44} />
              <div className="flex-1"><p className="font-bold">{t.kind[d]}</p>
                <p className="text-sm text-muted">{t.progress.of(formatDistance(done[d], units, d), formatDistance(challenge.goals[d], units, d))}</p></div>
              <p className="num text-3xl">{Math.floor(f[d] * 100 + 1e-9)}%</p>
            </div>
            <Bar value={f[d]} kind={d} label={t.kind[d]} />
            <p className="mt-1 text-sm text-muted">{f[d] >= 1 ? t.progress.complete : t.progress.left(formatDistance(challenge.goals[d] - done[d], units, d))}</p>
          </div>
        ))}
      </section>
      <section className="card">
        <p className="text-muted">{overall(f) >= 1 ? t.progress.estimateDone : t.progress.estimate}</p>
        <p className={end ? 'num mt-1 text-2xl' : ''}>{end ? cap(longDate(end)) : t.progress.estimateNone}</p>
      </section>
      <section className="card">
        <h2 className="mb-3 text-2xl">{t.progress.curve}</h2>
        <div className="mb-3"><Choice label={t.progress.curve} value={which} onChange={setWhich}
          options={[{ value: 'all', label: t.progress.all }, ...DISCIPLINES.map((d) => ({ value: d, name: t.kind[d], label: <KindIcon kind={d} className={which === d ? '!text-card' : ''} /> }))]} /></div>
        {curve.length > 0 && <Curve points={curve} color={which === 'all' ? 'var(--ink)' : `var(--${which})`} />}
      </section>
      <section className="card">
        <h2 className="mb-2 text-2xl">{t.progress.records}</h2>
        {!recs.length && <p className="text-muted">{t.progress.noRecords}</p>}
        {recs.map((r) => (
          <div key={r.d} className="flex items-center gap-3 border-t border-line py-3 first-of-type:border-0">
            <KindIcon kind={r.d} size={28} />
            <dl className="grid flex-1 grid-cols-2 gap-2">
              <div><dt className="text-sm text-muted">{t.progress.longest}</dt><dd className="num text-xl">{formatDistance(r.longest!.meters, units, r.d)}</dd></div>
              {r.fastest && <div><dt className="text-sm text-muted">{t.progress.fastest}</dt><dd className="num text-xl">{formatPace(r.d, r.fastest.meters, r.fastest.seconds, units)}</dd></div>}
            </dl>
          </div>
        ))}
      </section>
      {routes.length > 0 && <section className="card">
        <h2 className="mb-3 text-2xl">{t.gps.routes}</h2>
        <ul className="flex gap-3 overflow-x-auto pb-1">
          {history.flatMap((a) => { const r = routes.find((x) => x.activityId === a.id); return r ? [
            <li key={a.id}><Link to={`/actividad/${a.id}`} className="grid justify-items-center gap-1 text-sm font-bold"><RouteThumb route={r} size={104} />
              <span className="flex items-center gap-1"><KindIcon kind={a.discipline} size={18} />{formatDistance(a.meters, units, a.discipline)}</span><span className="font-medium text-muted">{shortDate(a.date)}</span></Link></li>] : [] })}
        </ul>
      </section>}
      <section>
        <h2 className="text-2xl">{t.progress.history}</h2>
        {!history.length ? <p className="mt-2 text-muted">{t.progress.empty}</p> : <>
          <p className="mb-3 text-sm text-muted">{t.progress.totals(history.length, formatDuration(history.reduce((s, a) => s + a.seconds, 0)))}</p>
          <ul className="grid gap-2">
            {history.map((a) => (
              <li key={a.id}><Link to={`/actividad/${a.id}`} className="card flex items-center gap-3 !py-3">
                <KindIcon kind={a.discipline} size={28} />
                <span className="flex-1"><span className="num block text-xl">{formatDistance(a.meters, units, a.discipline)}</span>
                  <span className="text-sm text-muted">{shortDate(a.date)} · {formatDuration(a.seconds)}</span></span>
                <span className="text-sm font-bold">{formatPace(a.discipline, a.meters, a.seconds, units)}</span>
              </Link></li>
            ))}
          </ul></>}
      </section>
    </div>
  )
}
