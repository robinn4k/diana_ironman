import { addDays, diffDays } from '../domain/dates'
import { formatDistance } from '../domain/units'
import { t } from '../i18n/es'
import { cap, longDate } from '../i18n/format'
import { useChallenge } from '../state/app'
import { KindBadge, Title } from '../ui/bits'

export function Today() {
  const { challenge, days, today, settings, status } = useChallenge()
  const day = days.find((d) => d.date === today)
  const left = diffDays(today, addDays(challenge.startDate, challenge.days))
  return (
    <div className="grid gap-5">
      <Title>{cap(longDate(today))}</Title>
      <section className="card flex items-center gap-4">
        {day ? <>
          <KindBadge kind={day.kind} size={64} />
          <div>
            <p className="font-bold">{day.kind === 'rest' ? t.status[status(day)] : `${t.kind[day.kind]} · ${t.status[status(day)]}`}</p>
            {day.kind !== 'rest' && <p className="num mt-1 text-4xl">{formatDistance(day.meters, settings.units, day.kind)}</p>}
          </div>
        </> : <p>{today < challenge.startDate ? t.today.startsIn(diffDays(today, challenge.startDate)) : t.today.noPlan}</p>}
      </section>
      <p className="text-center font-bold">{left > 0 ? t.today.left(left) : t.today.over}</p>
    </div>
  )
}
