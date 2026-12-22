import { useEffect, useRef, useState } from 'react'
import { restoreBackup } from '../db/repo'
import { parseBackup, type BackupFile } from '../domain/backup'
import { toISO } from '../domain/dates'
import { formatDistance } from '../domain/units'
import { totals } from '../domain/plan'
import { DISCIPLINES } from '../domain/types'
import { t } from '../i18n/es'
import { longDate, monthDay } from '../i18n/format'
import { useApp } from '../state/app'
import { downloadFile, prepareBackup, rememberBackup, shareFile } from '../state/backup'
import { Confirm } from '../ui/bits'
import { ShareIcon } from '../ui/icons'
import { toast } from '../ui/toast'

export function RestoreButton() {
  const { settings: { units } } = useApp()
  const [incoming, setIncoming] = useState<BackupFile>()
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const read = async (f?: File) => {
    setError('')
    if (!f) return
    const r = parseBackup(await f.text())
    if (r.ok) setIncoming(r.file)
    else setError(t.backup.errors[r.error])
  }
  const restore = async (f: BackupFile) => {
    try { await restoreBackup(f); toast(t.backup.restored) } catch { setError(t.backup.errors.failed) }
  }
  const active = incoming?.data.challenges.find((c) => c.status === 'active')
  const acts = incoming?.data.activities.filter((a) => a.challengeId === active?.id) ?? []
  return (<>
    <button type="button" className="btn w-full !px-2 text-sm" onClick={() => input.current?.click()}>{t.backup.restore}</button>
    <input ref={input} type="file" accept=".json,application/json" hidden aria-label={t.backup.restore}
      onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
    {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
    {incoming && <Confirm title={t.backup.confirmTitle} yes={t.backup.confirmYes} danger onClose={() => setIncoming(undefined)} onYes={() => void restore(incoming)} body={<>
      <p>{t.backup.confirmBody}</p>
      <dl className="card mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
        <dt className="text-muted">{t.backup.summary.exported}</dt><dd className="font-bold">{longDate(toISO(new Date(incoming.exportedAt)))}</dd>
        <dt className="text-muted">{t.backup.summary.challenge}</dt><dd className="font-bold">{active ? `${monthDay(active.startDate)} · ${active.days} d` : t.backup.summary.none}</dd>
        <dt className="text-muted">{t.backup.summary.activities}</dt><dd className="font-bold">{acts.length}</dd>
        {active && DISCIPLINES.map((d) => <div key={d} className="contents"><dt className="text-muted">{t.kind[d]}</dt><dd className="font-bold">{t.progress.of(formatDistance(totals(acts)[d], units, d), formatDistance(active.goals[d], units, d))}</dd></div>)}
      </dl></>} />}
  </>)
}

export function BackupCard() {
  const app = useApp()
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  const [persisted, setPersisted] = useState<boolean>()
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersisted) }, [])
  useEffect(() => {
    let live = true
    prepareBackup().then((f) => live && setFile(f), () => live && setError(t.backup.failed))
    return () => { live = false }
  }, [app])

  const done = async () => { await rememberBackup(); toast(t.backup.saved) }
  const save = async () => { if (file && (await shareFile(file)) === 'saved') await done() }
  const last = app.backups.at(-1)
  return (
    <section className="card grid gap-3">
      <h2 className="text-2xl">{t.backup.title}</h2>
      <p className="font-bold">{last ? t.backup.last(longDate(last)) : t.backup.never}</p>
      <p className="text-sm text-muted">{t.backup.warning} {persisted !== undefined && (persisted ? t.backup.persisted : t.backup.notPersisted)}</p>
      <button className="btn btn-main" disabled={!file} onClick={() => void save()}><ShareIcon />{t.backup.save}</button>
      <p className="text-sm text-muted">{t.backup.saveHint}</p>
      <button className="btn !px-2 text-sm" disabled={!file} onClick={() => { downloadFile(file!); void done() }}>{t.backup.download}</button>
      {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
      <RestoreButton />
    </section>
  )
}
