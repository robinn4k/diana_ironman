import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { addDays, diffDays } from '../domain/dates'
import { findIssues } from '../domain/plan'
import { fractions, overall } from '../domain/stats'
import { DISCIPLINES } from '../domain/types'
import { formatDistance } from '../domain/units'
import { t } from '../i18n/es'
import { cap, longDate } from '../i18n/format'
import { useChallenge } from '../state/app'
import { useRecorder } from '../state/recorder'
import { Bar, KindBadge, KindIcon, Title } from '../ui/bits'
import { Character } from '../ui/Character'
import { GameStrip, Missions } from '../ui/game'
import { Recovery } from '../ui/Recovery'
import { PinIcon, PlusIcon, WarnIcon } from '../ui/icons'

const BACKUP_EVERY = 7

export function Today() {
  const nav = useNavigate()
  const { rec, recording } = useRecorder()
  const recover = (useLocation().state as { recover?: boolean } | null)?.recover
  const [stop, setStop] = useState(false)
  const { challenge, days, activities, acts, today, settings: { units }, status, backups, game, who, celebration } = useChallenge()
  const day = days.find((d) => d.date === today)
  const next = days.find((d) => d.date === addDays(today, 1))
  const s = day && status(day)
  const mine = acts.get(today) ?? []
  const left = diffDays(today, addDays(challenge.startDate, challenge.days))
  const f = fractions(challenge.goals, activities)
  const finished = overall(f) >= 1
  const issues = findIssues(challenge, days, activities, today)
  const last = backups.at(-1)
  const since = activities.length ? diffDays(last ?? activities[0].date, today) : 0
  const body = s === 'rest' ? t.today.restBody : s === 'restUsed' ? t.today.restUsed : s === 'done' ? t.today.doneBody
    : s === 'partial' ? t.today.partialBody : s === 'free' ? t.today.freeBody : ''

  return (
    <div className="grid gap-4">
      <Title>{cap(longDate(today))}</Title>
      {game && <GameStrip game={game} />}
      {finished ? <section className="card grid justify-items-center gap-3"><p className="num text-center text-3xl">{t.today.finished}</p>{game && <><Character who={who} pose="cheer" className="h-36" /><Link to="/tarjeta" className="btn w-full">{t.card.make}</Link></>}</section> : (
        <section className="card">
          {day && s ? <>
            <div className="flex items-center gap-4">
              <KindBadge kind={day.kind} size={56} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{day.kind === 'rest' ? t.status[s] : `${t.kind[day.kind]} · ${t.status[s]}`}</p>
                {day.kind !== 'rest' && day.meters > 0 && <p className="num mt-1 text-4xl">{formatDistance(day.meters, units, day.kind)}</p>}
              </div>
              {game && <Character who={who} pose={s === 'rest' || s === 'free' ? 'sleep' : s === 'done' ? 'cheer' : 'stand'} className="-my-1 h-28 shrink-0" />}
            </div>
            {body && <p className="mt-3">{body}</p>}
            {mine.map((a) => <Link key={a.id} to={`/actividad/${a.id}`} className="mt-2 flex min-h-12 items-center gap-2 rounded-xl bg-sunk px-3 font-bold">
              <KindIcon kind={a.discipline} />{t.plan.done}: {formatDistance(a.meters, units, a.discipline)}</Link>)}
          </> : <p>{today < challenge.startDate ? t.today.startsIn(diffDays(today, challenge.startDate)) : t.today.noPlan}</p>}
        </section>
      )}
      {today >= challenge.startDate && <Link to="/actividad" className="btn btn-main"><PlusIcon />{t.today.add}</Link>}
      {today >= challenge.startDate && (rec
        ? <Link to="/gps" className="card flex items-center gap-3 border-2 border-swim font-bold"><PinIcon className="shrink-0 text-swim" />{recording ? t.gps.goLive : t.gps.goPending}</Link>
        : <Link to="/gps" className="btn"><PinIcon />{t.gps.open}</Link>)}
      {s === 'pending' && <button className="btn" onClick={() => setStop(true)}><KindIcon kind="rest" size={20} />{t.recovery.ask}</button>}
      {game?.weeks.filter((w) => w.current).map((w) => <Missions key={w.start} weeks={[w]} />)}
      <section className="card grid gap-2">
        <div className="mb-1 flex items-baseline justify-between"><p><span className="num text-3xl">{Math.floor(overall(f) * 100 + 1e-9)}%</span> {t.today.totalDone}</p>
          <p className="font-bold">{left > 0 ? t.today.left(left) : t.today.over}</p></div>
        {DISCIPLINES.map((d) => <div key={d} className="flex items-center gap-3"><KindIcon kind={d} /><div className="flex-1"><Bar value={f[d]} kind={d} label={t.kind[d]} /></div></div>)}
      </section>
      {next && !finished && <p className="flex items-center justify-center gap-2 font-semibold text-muted">{t.today.tomorrow}: <KindIcon kind={next.kind} size={20} />{t.kind[next.kind]}{next.meters > 0 && next.kind !== 'rest' ? `, ${formatDistance(next.meters, units, next.kind)}` : ''}</p>}
      {issues.length > 0 && <Link to="/plan" className="card flex items-center gap-3 border-2 border-bike font-bold"><WarnIcon className="shrink-0 text-bike" />
        {issues.every((i) => i.type === 'unassigned') ? t.issues.overTitle : t.issues.title}</Link>}
      {recover && !celebration && <Recovery from="activity" onClose={() => nav('/hoy', { replace: true, state: null })} />}
      {stop && <Recovery from="today" onClose={() => setStop(false)} />}
      {since >= BACKUP_EVERY && (
        <section className="card">
          <h2 className="text-xl">{t.today.backupTitle}</h2>
          <p className="mb-3 mt-1 text-sm">{last ? t.today.backupOld(since) : t.today.backupNever}</p>
          <Link to="/perfil" className="btn w-full">{t.today.backupGo}</Link>
        </section>
      )}
    </div>
  )
}
