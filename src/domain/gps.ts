/** Lectura del GPS. `leg` sube cada vez que se reanuda: entre tramos no se suma distancia. */
export interface Fix { t: number; lat: number; lon: number; acc: number; leg: number }
export type LatLon = [number, number]
export type GpsDiscipline = 'bike' | 'run'
export interface Leg { from: number; to?: number }
export interface Gap { from: LatLon; to: LatLon; seconds: number }
export interface Route { activityId: string; segments: LatLon[][]; gaps: Gap[] }
export interface Track { meters: number; segments: LatLon[][]; gaps: Gap[]; rejected: number }

/** Precisión peor que esto (radio en metros): el punto no se usa. */
export const MAX_ACCURACY = 35
/** Sin lecturas durante más de esto y habiéndose movido: es un hueco. */
export const GAP_SECONDS = 20
const GAP_METERS = 50
/** Velocidad máxima creíble, en m/s. */
const TOP_SPEED: Record<GpsDiscipline, number> = { bike: 25, run: 9 }
/** Margen para el temblor normal de dos lecturas buenas. */
const SLACK = 10
/** Lecturas seguidas y coherentes en otro sitio para aceptar que de verdad estás ahí. */
const AGREE = 3

export function haversine([lat1, lon1]: LatLon, [lat2, lon2]: LatLon): number {
  const r = Math.PI / 180
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return 2 * 6_371_008.8 * Math.asin(Math.min(1, Math.sqrt(a)))
}

const at = (f: Fix): LatLon => [f.lat, f.lon]
const valid = (f: Fix) => [f.t, f.lat, f.lon, f.acc].every(Number.isFinite) && Math.abs(f.lat) <= 90 && Math.abs(f.lon) <= 180 && f.acc >= 0

/** Convierte lecturas en distancia y ruta, de una en una para poder usarlo en directo. */
export class Tracker {
  readonly track: Track = { meters: 0, segments: [], gaps: [], rejected: 0 }
  private last: Fix | null = null
  private anchor: LatLon | null = null
  private odd: Fix[] = []
  constructor(private readonly discipline: GpsDiscipline) {}

  add(f: Fix): void {
    if (!valid(f) || f.acc > MAX_ACCURACY || (this.last && f.t <= this.last.t)) { this.track.rejected++; return }
    const { last } = this
    if (!last || last.leg !== f.leg) return this.restart(f)
    const seconds = (f.t - last.t) / 1000
    const moved = haversine(at(last), at(f))
    if (seconds > GAP_SECONDS && moved > GAP_METERS) return this.gap(last, f)
    if (this.jump(last, f)) {
      this.track.rejected++
      const prev = this.odd.at(-1)
      this.odd = prev && f.t > prev.t && !this.jump(prev, f) ? [...this.odd, f] : [f]
      if (this.odd.length >= AGREE) {
        const [first, ...rest] = this.odd
        this.track.rejected -= this.odd.length
        this.gap(last, first)
        rest.forEach((x) => this.add(x))
      }
      return
    }
    this.odd = []
    this.last = f
    // Parado, el GPS tiembla: solo cuenta cuando te alejas de verdad del último punto dibujado.
    const step = haversine(this.anchor!, at(f))
    if (step < Math.max(5, f.acc * 0.6)) return
    this.track.meters += step
    this.anchor = at(f)
    this.track.segments.at(-1)!.push(this.anchor)
  }
  private jump = (a: Fix, b: Fix) => haversine(at(a), at(b)) > (TOP_SPEED[this.discipline] * (b.t - a.t)) / 1000 + SLACK
  private gap(a: Fix, b: Fix) {
    this.track.gaps.push({ from: at(a), to: at(b), seconds: Math.round((b.t - a.t) / 1000) })
    this.restart(b)
  }
  private restart(f: Fix) {
    this.last = f
    this.anchor = at(f)
    this.odd = []
    this.track.segments.push([this.anchor])
  }
}

export function buildTrack(discipline: GpsDiscipline, fixes: readonly Fix[]): Track {
  const tracker = new Tracker(discipline)
  fixes.forEach((f) => tracker.add(f))
  return tracker.track
}

/** Tiempo en marcha con marcas de reloj: no depende de que la pantalla o los temporizadores sigan vivos. */
export const elapsedMs = (legs: readonly Leg[], now: number): number =>
  legs.reduce((s, l) => s + Math.max(0, (l.to ?? now) - l.from), 0)

/** Si la app se cerró con un tramo abierto, se cierra en la última señal de vida. */
export const closeAt = (legs: readonly Leg[], beat: number): Leg[] =>
  legs.map((l) => (l.to === undefined ? { ...l, to: Math.max(l.from, beat) } : l))

const round = ([a, b]: LatLon): LatLon => [Number(a.toFixed(5)), Number(b.toFixed(5))]
export const toRoute = (activityId: string, t: Track): Route => ({
  activityId,
  segments: t.segments.filter((s) => s.length > 1).map((s) => s.map(round)),
  gaps: t.gaps.map((g) => ({ from: round(g.from), to: round(g.to), seconds: g.seconds })),
})
