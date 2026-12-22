import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { CurvePoint } from '../domain/stats'
import { t } from '../i18n/es'
import { monthDay } from '../i18n/format'

const W = 340, H = 190, L = 34, R = 8, T = 10, B = 24
const pct = (v: number) => `${Math.round(v * 100)} %`

export function Curve({ points, color }: { points: CurvePoint[]; color: string }) {
  const [at, setAt] = useState<number>()
  const x = (i: number) => L + ((W - L - R) * i) / Math.max(1, points.length - 1)
  const y = (v: number) => T + (H - T - B) * (1 - v)
  const real = points.filter((p) => p.real !== null)
  const line = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const last = real.length - 1
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    setAt(Math.max(0, Math.min(points.length - 1, Math.round(((px - L) / (W - L - R)) * (points.length - 1)))))
  }
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    setAt((i) => Math.max(0, Math.min(points.length - 1, (i ?? Math.max(0, last)) + step)))
  }
  const p = points[at ?? Math.max(0, last)]
  return (
    <div>
      {/* La lectura vive encima del gráfico para que el dedo no la tape. */}
      <p className="mb-1 flex flex-wrap gap-x-4 text-sm" aria-live="polite">
        <span className="font-bold">{monthDay(p.date)}</span>
        {p.real !== null && <span className="flex items-center gap-1.5"><svg width="18" height="6" aria-hidden="true"><path d="M1 3h16" stroke={color} strokeWidth="3" strokeLinecap="round" /></svg>{t.progress.real} <b>{pct(p.real)}</b></span>}
        <span className="flex items-center gap-1.5"><svg width="18" height="6" aria-hidden="true"><path d="M1 3h16" stroke="var(--muted)" strokeWidth="2" strokeDasharray="4 3" /></svg>{t.progress.planned} <b>{pct(p.planned)}</b></span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none rounded-lg" style={{ touchAction: 'pan-y' }} role="img" aria-label={t.progress.chartHelp}
        tabIndex={0} onKeyDown={key} onPointerDown={move} onPointerMove={move} onPointerLeave={() => setAt(undefined)}>
        {[0, 0.5, 1].map((v) => <g key={v}><path d={`M${L} ${y(v)}H${W - R}`} stroke="var(--line)" strokeWidth="1" />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v * 100}%</text></g>)}
        {[0, points.length - 1].map((i) => <text key={i} x={x(i)} y={H - 6} textAnchor={i ? 'end' : 'start'} fontSize="11" fill="var(--muted)">{monthDay(points[i].date)}</text>)}
        <path d={line(points.map((q) => q.planned))} fill="none" stroke="var(--muted)" strokeWidth="2" strokeDasharray="5 4" />
        {last >= 0 && <>
          <path d={line(real.map((q) => q.real!))} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last)} cy={y(real[last].real!)} r="5" fill={color} stroke="var(--card)" strokeWidth="2" /></>}
        {at !== undefined && <><path d={`M${x(at)} ${T}V${H - B}`} stroke="var(--ink)" strokeWidth="1" />
          <circle cx={x(at)} cy={y(p.planned)} r="4" fill="var(--muted)" stroke="var(--card)" strokeWidth="2" />
          {p.real !== null && <circle cx={x(at)} cy={y(p.real)} r="5" fill={color} stroke="var(--card)" strokeWidth="2" />}</>}
      </svg>
      <details className="mt-1">
        <summary className="flex min-h-12 items-center text-sm font-bold text-muted">{t.progress.table}</summary>
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="text-left"><th>{t.progress.date}</th><th>{t.progress.planned}</th><th>{t.progress.real}</th></tr></thead>
          <tbody>{points.map((q) => <tr key={q.date} className="border-t border-line"><td className="py-1">{monthDay(q.date)}</td><td>{pct(q.planned)}</td><td>{q.real === null ? '–' : pct(q.real)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
