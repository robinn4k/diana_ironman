import type { Route } from '../domain/gps'

/** Silueta de la ruta: se ve siempre, también sin conexión. */
export function RouteThumb({ route, size = 64 }: { route: Pick<Route, 'segments' | 'gaps'>; size?: number }) {
  const all = route.segments.flat()
  if (!all.length) return null
  const lats = all.map((p) => p[0])
  const k = Math.cos((lats[0] * Math.PI) / 180)
  const xs = all.map((p) => p[1] * k)
  const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity)
  const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity)
  const [x0, x1, y0, y1] = [min(xs), max(xs), min(lats), max(lats)]
  const s = 48 / Math.max(x1 - x0, y1 - y0, 1e-5)
  const at = ([lat, lon]: [number, number]) => `${(32 + (lon * k - (x0 + x1) / 2) * s).toFixed(1)} ${(32 - (lat - (y0 + y1) / 2) * s).toFixed(1)}`
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="shrink-0 rounded-2xl bg-sunk" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {route.gaps.map((g, i) => <path key={i} d={`M${at(g.from)}L${at(g.to)}`} stroke="var(--muted)" strokeWidth="2" strokeDasharray="1 4" />)}
      {route.segments.map((x, i) => <path key={i} d={`M${x.map(at).join('L')}`} stroke="var(--swim)" strokeWidth="3" />)}
    </svg>
  )
}
