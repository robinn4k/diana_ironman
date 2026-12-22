import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n'
import { lang, LANGS, setLang, type Lang } from '../i18n/lang'
import type { Discipline } from '../domain/types'
import { BackIcon, BikeIcon, RestIcon, RunIcon, SwimIcon, XIcon } from './icons'

export type Kind = Discipline | 'rest'
const ICONS = { swim: SwimIcon, bike: BikeIcon, run: RunIcon, rest: RestIcon }
export const kindText: Record<Kind, string> = { swim: 'text-swim', bike: 'text-bike', run: 'text-run', rest: 'text-rest' }
export const kindBg: Record<Kind, string> = { swim: 'bg-swim', bike: 'bg-bike', run: 'bg-run', rest: 'bg-rest' }

export function KindIcon({ kind, size = 24, className = '' }: { kind: Kind; size?: number; className?: string }) {
  const I = ICONS[kind]
  return <I size={size} className={`shrink-0 ${kindText[kind]} ${className}`} />
}
export function KindBadge({ kind, size = 48 }: { kind: Kind; size?: number }) {
  const I = ICONS[kind]
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-2xl text-card ${kindBg[kind]}`} style={{ width: size, height: size }}>
      <I size={size * 0.58} />
    </span>
  )
}

export function Bar({ value, kind, label }: { value: number; kind?: Kind; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
      className="h-3 overflow-hidden rounded-full bg-sunk">
      <div className={`h-full rounded-full transition-[width] duration-700 ${kind ? kindBg[kind] : 'bg-accent'}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Title({ children, back }: { children: ReactNode; back?: string }) {
  return (
    <header className="mb-4 flex min-h-12 items-center gap-2">
      {back && <Link to={back} aria-label={t.common.back} className="-ml-3 grid size-12 place-items-center"><BackIcon /></Link>}
      <h1 className="text-[1.9rem] leading-tight">{children}</h1>
    </header>
  )
}

/** Panel inferior sobre <dialog>: el navegador se encarga del foco y de Escape. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="anim-rise fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] bg-bg p-0 text-ink backdrop:bg-black/50">
      <div className="safe-x pt-4" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id={id} className="text-2xl">{title}</h2>
          <button aria-label={t.common.close} onClick={onClose} className="-mr-2 grid size-12 shrink-0 place-items-center"><XIcon /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm({ title, body, yes, danger, onYes, onClose }: {
  title: string; body: ReactNode; yes: string; danger?: boolean; onYes: () => void; onClose: () => void
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="mb-5 leading-relaxed">{body}</div>
      <div className="grid gap-3">
        <button className={`btn ${danger ? 'btn-bad' : 'btn-main'}`} onClick={() => { onYes(); onClose() }}>{yes}</button>
        <button className="btn" onClick={onClose}>{t.common.cancel}</button>
      </div>
    </Sheet>
  )
}

export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: ReactNode; name?: string }[]; onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} aria-label={o.name} className="chip" onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function LanguagePicker({ label = false }: { label?: boolean }) {
  const pick = <Choice label={t.profile.language} value={lang} onChange={setLang} options={(Object.keys(LANGS) as Lang[]).map((l) => ({ value: l, label: <span lang={l}>{LANGS[l]}</span> }))} />
  return label ? <Group label={t.profile.language}>{pick}</Group> : <div className="mb-5 flex justify-center">{pick}</div>
}

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1.5 block text-sm font-semibold text-bad">{error}</span>}
    </label>
  )
}
/** Igual que Field pero para grupos de botones, que no pueden ir dentro de un <label>. */
export function Group({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 font-bold">{label}</p>
      {children}
      {hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  )
}

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center gap-3 text-left">
      <span className="flex-1"><b>{label}</b>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
      <span aria-hidden="true" className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${on ? 'justify-end bg-run' : 'bg-line'}`}><span className="size-6 rounded-full bg-card" /></span>
    </button>
  )
}
