import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n/es'
import { installedFonts, installFonts, removeFonts } from '../state/font'
import { toast } from '../ui/toast'

export function FontCard() {
  const [names, setNames] = useState<string[]>([])
  const [error, setError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const refresh = () => installedFonts().then(setNames, () => setNames([]))
  useEffect(() => { void refresh() }, [])
  const load = async (files: File[]) => {
    if (!files.length) return
    setError(false)
    try { await installFonts(files); toast(t.font.done); await refresh() } catch { setError(true) }
  }
  return (
    <section className="card grid gap-3">
      <h2 className="text-2xl">{t.font.title}</h2>
      <p className="text-sm text-muted">{t.font.body}</p>
      {names.length > 0 && <p className="text-sm font-bold">{names.join(' · ')}</p>}
      <button className="btn" onClick={() => input.current?.click()}>{t.font.load}</button>
      {/* Sin "accept": iOS no reconoce bien los tipos de fuente y los dejaría en gris. */}
      <input ref={input} type="file" multiple hidden aria-label={t.font.load} onChange={(e) => { void load([...(e.target.files ?? [])]); e.target.value = '' }} />
      {names.length > 0 && <button className="btn" onClick={() => void removeFonts().then(refresh)}>{t.font.remove}</button>}
      {error && <p role="alert" className="text-sm font-semibold text-bad">{t.font.error}</p>}
    </section>
  )
}
