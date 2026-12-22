import { applyPlan } from '../db/repo'
import { addDays } from '../domain/dates'
import { isPending, lightenDay, redistribute, setKind } from '../domain/plan'
import { formatDistance } from '../domain/units'
import { t } from '../i18n/es'
import { shortDate } from '../i18n/format'
import { useChallenge } from '../state/app'
import { KindIcon, Sheet } from './bits'
import { toast } from './toast'

/** Se ofrece al registrar dolor o cansancio altos, o al pedir parar hoy. Nunca cambia nada por su cuenta. */
export function Recovery({ from, onClose }: { from: 'today' | 'activity'; onClose: () => void }) {
  const { challenge, days, activities, today, settings } = useChallenge()
  const restDate = from === 'today' ? today : addDays(today, 1)
  const target = days.find((d) => d.date === restDate)
  const canRest = target && target.kind !== 'rest' && isPending(target, activities, today)
  const next = days.find((d) => d.kind !== 'rest' && d.meters > 0 && d.date >= restDate && isPending(d, activities, today))
  const others = next && days.some((d) => d.kind === next.kind && d.date > next.date && isPending(d, activities, today))
  const lighter = next && others ? redistribute(lightenDay(days, next.date), activities, challenge.goals, today) : null
  const lighterMeters = lighter?.find((d) => d.date === next!.date)?.meters
  const apply = (d: typeof days) => { void applyPlan(challenge, d); toast(t.recovery.done); onClose() }
  return (
    <Sheet title={from === 'today' ? t.recovery.todayTitle : t.recovery.title} onClose={onClose}>
      <p className="mb-4 leading-relaxed">{t.recovery.body}</p>
      <div className="grid gap-3">
        {canRest && <button className="btn btn-main" onClick={() => apply(setKind(days, restDate, 'rest', true))}><KindIcon kind="rest" className="!text-on-accent" />{from === 'today' ? t.recovery.restToday : t.recovery.restTomorrow}</button>}
        {!canRest && target?.kind === 'rest' && <p className="card font-bold">{t.recovery.already}</p>}
        {lighter && <button className="btn" onClick={() => apply(lighter)}>{t.recovery.lighter(`${t.kind[next!.kind]}, ${shortDate(next!.date)}`, formatDistance(lighterMeters!, settings.units, next!.kind === 'swim' ? 'swim' : undefined))}</button>}
        <button className="btn" onClick={onClose}>{t.recovery.keep}</button>
      </div>
      <p className="mt-4 text-sm text-muted">{t.recovery.disclaimer}</p>
    </Sheet>
  )
}
