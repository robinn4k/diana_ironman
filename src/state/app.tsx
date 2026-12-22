import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db, DEFAULT_SETTINGS, syncPlan, type Settings } from '../db/repo'
import type { ISODate } from '../domain/dates'
import { computeGame, type Game } from '../domain/game'
import { averageSession, byDate, dayStatus, type DayStatus } from '../domain/status'
import type { Activity, Challenge, PlanDay } from '../domain/types'
import { today as clockToday } from './clock'

export interface AppData {
  today: ISODate
  settings: Settings
  backups: ISODate[]
  challenge: Challenge | undefined
  days: PlanDay[]
  activities: Activity[]
  acts: Map<ISODate, Activity[]>
  /** null en modo simple */
  game: Game | null
  status: (day: PlanDay) => DayStatus
}

const Ctx = createContext<AppData | null>(null)
export const useApp = (): AppData => useContext(Ctx)!
/** Para pantallas que solo existen con un reto activo. */
export const useChallenge = (): AppData & { challenge: Challenge } => useApp() as AppData & { challenge: Challenge }

/** El día puede cambiar con la app abierta o suspendida en segundo plano. */
function useToday(): ISODate {
  const [day, setDay] = useState(clockToday)
  useEffect(() => {
    const check = () => setDay(clockToday())
    const id = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('pageshow', check) }
  }, [])
  return day
}

export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const today = useToday()
  const [synced, setSynced] = useState<ISODate>()
  useEffect(() => { void syncPlan(today).finally(() => setSynced(today)) }, [today])

  const raw = useLiveQuery(async () => {
    const challenge = await db.challenges.where('status').equals('active').first()
    const [days, activities, kv] = await Promise.all([
      challenge ? db.planDays.where('challengeId').equals(challenge.id).sortBy('date') : [],
      challenge ? db.activities.where('challengeId').equals(challenge.id).sortBy('date') : [],
      db.kv.toArray(),
    ])
    return { challenge, days, activities, kv: Object.fromEntries(kv.map((r) => [r.key, r.value])) }
  })

  const value = useMemo<AppData | null>(() => {
    if (!raw) return null
    const acts = byDate(raw.activities)
    const avg = averageSession(raw.days)
    const settings = { ...DEFAULT_SETTINGS, ...(raw.kv.settings as Partial<Settings>) }
    const backups = (raw.kv.backups as ISODate[] | undefined) ?? []
    return {
      today, challenge: raw.challenge, days: raw.days, activities: raw.activities, acts,
      settings, backups,
      game: raw.challenge && !settings.simple ? computeGame({ challenge: raw.challenge, days: raw.days, activities: raw.activities, backups, today }) : null,
      status: (d) => dayStatus(d, acts.get(d.date) ?? [], today, avg),
    }
  }, [raw, today])

  const mode = value?.settings.mode ?? 'auto'
  const theme = value?.settings.theme ?? 'sol'
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = mode === 'dark' || (mode === 'auto' && mq.matches)
      document.documentElement.dataset.mode = dark ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', dark ? '#12162f' : '#eaf1f8'))
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [mode, theme])

  if (!value || !synced) return fallback
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
