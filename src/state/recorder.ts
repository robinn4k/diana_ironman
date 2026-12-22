import { useSyncExternalStore } from 'react'
import { db } from '../db/repo'
import { closeAt, elapsedMs, Tracker, type GpsDiscipline, type Leg, type Track } from '../domain/gps'
import type { ISODate } from '../domain/dates'
import { today } from './clock'

export interface Recording {
  id: 'current'
  discipline: GpsDiscipline
  date: ISODate
  legs: Leg[]
  /** Última señal de vida: hasta aquí se sabe que la app estaba grabando. */
  beat: number
}
export type GpsState = 'off' | 'searching' | 'ok' | 'weak' | 'denied' | 'unavailable'
export interface RecorderView {
  rec: Recording | null
  recording: boolean
  /** La app se cerró a media grabación y se ha recuperado. */
  recovered: boolean
  gps: GpsState
  awake: boolean
  saveFailed: boolean
  track: Track
}

const EMPTY: Track = { meters: 0, segments: [], gaps: [], rejected: 0 }
let view: RecorderView = { rec: null, recording: false, recovered: false, gps: 'off', awake: false, saveFailed: false, track: EMPTY }
let tracker: Tracker | null = null
let watch: number | null = null
let beatTimer: ReturnType<typeof setInterval> | undefined
let lock: WakeLockSentinel | null = null
const subs = new Set<() => void>()

function set(patch: Partial<RecorderView>): void {
  view = { ...view, ...patch }
  subs.forEach((f) => f())
}
export const useRecorder = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => view)
export const elapsed = (rec: Recording): number => elapsedMs(rec.legs, Date.now())

async function save(rec: Recording): Promise<void> {
  set({ rec })
  try { await db.recording.put(rec) } catch { set({ saveFailed: true }) }
}

/** Al abrir la app: si quedó una grabación a medias, vuelve en pausa y con todo lo guardado. */
export async function loadRecorder(): Promise<void> {
  try {
    const rec = await db.recording.get('current')
    if (!rec) return
    tracker = new Tracker(rec.discipline)
    let alive = rec.beat
    for (const p of await db.points.orderBy('seq').toArray()) { tracker.add(p); alive = Math.max(alive, p.t) }
    const open = rec.legs.some((l) => l.to === undefined)
    set({ track: { ...tracker.track }, recovered: open })
    await save({ ...rec, legs: closeAt(rec.legs, alive) })
  } catch { /* sin almacenamiento no hay nada que recuperar */ }
}

export async function start(discipline: GpsDiscipline): Promise<void> {
  if (view.rec) return
  const t = Date.now()
  tracker = new Tracker(discipline)
  await db.points.clear()
  set({ track: EMPTY, recovered: false, saveFailed: false })
  await save({ id: 'current', discipline, date: today(), legs: [{ from: t }], beat: t })
  listen()
}
export async function pause(): Promise<void> {
  if (!view.rec) return
  const t = Date.now()
  stopListening()
  await save({ ...view.rec, legs: closeAt(view.rec.legs, t), beat: t })
}
export async function resume(): Promise<void> {
  if (!view.rec || view.recording) return
  const t = Date.now()
  set({ recovered: false })
  await save({ ...view.rec, legs: [...view.rec.legs, { from: t }], beat: t })
  listen()
}
/** Los datos los borra quien llama (al guardar la actividad van en la misma transacción). */
export function forget(): void {
  stopListening()
  tracker = null
  set({ rec: null, recovered: false, track: EMPTY, saveFailed: false, gps: 'off' })
}
export async function discard(): Promise<void> {
  await db.transaction('rw', db.recording, db.points, async () => { await db.recording.clear(); await db.points.clear() })
  forget()
}

function listen(): void {
  set({ recording: true, gps: 'searching' })
  startWatch()
  void keepAwake()
  beatTimer = setInterval(() => { if (view.rec) void save({ ...view.rec, beat: Date.now() }) }, 5000)
  document.addEventListener('visibilitychange', onVisible)
}
function stopListening(): void {
  if (watch !== null) navigator.geolocation.clearWatch(watch)
  watch = null
  clearInterval(beatTimer)
  document.removeEventListener('visibilitychange', onVisible)
  void lock?.release().catch(() => {})
  lock = null
  set({ recording: false, gps: 'off', awake: false })
}
/** iOS suelta el bloqueo de pantalla y puede dormir el GPS en segundo plano: al volver, se piden de nuevo. */
function onVisible(): void {
  if (document.visibilityState !== 'visible' || !view.recording) return
  startWatch()
  void keepAwake()
}

async function keepAwake(): Promise<void> {
  try {
    const got = await navigator.wakeLock.request('screen')
    if (!view.recording) { void got.release(); return }
    lock = got
    got.addEventListener('release', () => { if (lock === got) { lock = null; set({ awake: false }) } })
    set({ awake: true })
  } catch { set({ awake: false }) }
}

function startWatch(): void {
  if (!('geolocation' in navigator)) { set({ gps: 'unavailable' }); void pause().then(() => set({ gps: 'unavailable' })); return }
  if (watch !== null) navigator.geolocation.clearWatch(watch)
  watch = navigator.geolocation.watchPosition(onFix, onError, { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 })
}
function onFix(pos: GeolocationPosition): void {
  if (!view.rec || !view.recording || !tracker) return
  const now = Date.now()
  const leg = view.rec.legs.length - 1
  // Algún navegador da la hora con otro origen: si no cuadra, vale la de llegada.
  const t = Math.abs(now - pos.timestamp) < 60_000 ? pos.timestamp : now
  if (t < view.rec.legs[leg].from - 2000) return
  const fix = { t, lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy, leg }
  const before = tracker.track.rejected
  tracker.add(fix)
  set({ track: { ...tracker.track }, gps: tracker.track.rejected > before ? 'weak' : 'ok' })
  db.points.add(fix).then(() => { if (view.saveFailed) set({ saveFailed: false }) }, () => set({ saveFailed: true }))
}
function onError(e: GeolocationPositionError): void {
  if (e.code !== e.PERMISSION_DENIED) { set({ gps: 'searching' }); return }
  const empty = !view.track.segments.length
  void (empty ? discard() : pause()).then(() => set({ gps: 'denied' }))
}
