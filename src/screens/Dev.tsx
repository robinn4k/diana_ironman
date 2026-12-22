import { useEffect, useState } from 'react'
import { db, saveActivity, syncPlan } from '../db/repo'
import type { Discipline } from '../domain/types'
import { t } from '../i18n/es'
import { dayOffset, isDev, newId, now, setDayOffset, setDev, today } from '../state/clock'
import { useChallenge } from '../state/app'

const SPEED: Record<Discipline, number> = { swim: 0.8, bike: 5.5, run: 2.7 }
const refresh = () => window.dispatchEvent(new Event('pageshow'))

export function toggleDev(on: boolean) { setDev(on); location.hash = '#/hoy'; location.reload() }

export function DevBanner() {
  const [day, setDay] = useState(today)
  useEffect(() => {
    const f = () => setDay(today())
    window.addEventListener('pageshow', f)
    return () => window.removeEventListener('pageshow', f)
  }, [])
  if (!isDev()) return null
  return (
    <p className="flex items-center justify-between gap-2 bg-rest px-4 text-sm font-bold text-card" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {t.dev.banner(day)}<button className="min-h-12 underline" onClick={() => toggleDev(false)}>{t.dev.exit}</button>
    </p>
  )
}

export function DevPanel() {
  const { challenge, days } = useChallenge()
  /** Avanza `n` días; `ratio` es la fracción de lo previsto que se registra cada día. */
  const simulate = async (n: number, ratio: number) => {
    for (let i = 0; i < n; i++) {
      const day = await db.planDays.get([challenge.id, today()])
      if (ratio > 0 && day && day.kind !== 'rest' && day.meters > 0 && !(await db.activities.where('date').equals(today()).count())) {
        const meters = Math.max(1, Math.round(day.meters * ratio))
        await saveActivity({ id: newId(), challengeId: challenge.id, date: today(), discipline: day.kind, meters,
          seconds: Math.round(meters / SPEED[day.kind]), effort: 5, source: 'manual', createdAt: now(), updatedAt: now() })
      }
      setDayOffset(dayOffset() + 1)
      await syncPlan(today())
    }
    refresh()
  }
  const buttons: [string, () => Promise<void>][] = [
    [t.dev.fulfil(1), () => simulate(1, 1)], [t.dev.fulfil(7), () => simulate(7, 1)],
    [t.dev.half, () => simulate(1, 0.5)], [t.dev.fail, () => simulate(1, 0)],
    [t.dev.all, () => simulate(Math.max(1, days.length), 1)],
    [t.dev.reset, async () => { await db.delete(); setDayOffset(0); location.reload() }],
  ]
  return (
    <section className="card grid gap-2 border-2 border-rest">
      <h2 className="text-2xl">{t.dev.title}</h2>
      <p className="text-sm text-muted">{t.dev.hint}</p>
      <div className="grid grid-cols-2 gap-2">{buttons.map(([label, run]) => <button key={label} className="btn !px-2 text-sm" onClick={() => void run()}>{label}</button>)}</div>
    </section>
  )
}
