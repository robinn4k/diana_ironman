import { useState } from 'react'
import { applyPlan, archiveChallenge, db, patchSettings } from '../db/repo'
import { diffDays } from '../domain/dates'
import { MAX_DAYS, replan } from '../domain/plan'
import { DISCIPLINES, LEVELS } from '../domain/types'
import { fromMeters, inputNumber, parseDecimal, toMeters } from '../domain/units'
import { t } from '../i18n'
import { useChallenge } from '../state/app'
import { Choice, Confirm, Field, Group, KindIcon, LanguagePicker, Sheet, Title, Toggle } from '../ui/bits'
import { Achievements, Missions } from '../ui/game'
import { isDev } from '../state/clock'
import { FontCard } from './FontCard'
import { DevPanel, toggleDev } from './Dev'
import { Prizes } from './Adventure'
import { CharacterCard } from './Wardrobe'
import { BackupCard } from './Backup'

function EditChallenge({ onClose }: { onClose: () => void }) {
  const { challenge, days, activities, today, settings: { units } } = useChallenge()
  const [text, setText] = useState(() => Object.fromEntries(DISCIPLINES.map((d) => [d, inputNumber(fromMeters(challenge.goals[d], units))])) as Record<'swim' | 'bike' | 'run', string>)
  const [goals, setGoals] = useState(challenge.goals)
  const [length, setLength] = useState(String(challenge.days))
  const [level, setLevel] = useState(challenge.level)
  // No se puede acortar por debajo de lo ya vivido.
  const min = Math.min(challenge.days, Math.max(3, diffDays(challenge.startDate, today) + 1))
  const n = /^\d+$/.test(length) ? Number(length) : 0
  const daysOk = n >= min && n <= MAX_DAYS
  const goalsOk = DISCIPLINES.every((d) => goals[d] > 0)
  const save = () => {
    const next = { ...challenge, goals, days: n, level }
    void applyPlan(next, replan(next, days, activities, today)).then(onClose)
  }
  return (
    <Sheet title={t.profile.editChallenge} onClose={onClose}>
      <div className="grid gap-5">
        <p className="text-sm text-muted">{t.profile.editHint}</p>
        <div className="grid gap-2">
          {DISCIPLINES.map((d) => (
            <label key={d} className="flex items-center gap-3">
              <KindIcon kind={d} /><span className="flex-1 font-semibold">{t.kind[d]}</span>
              <input className="field !w-32 text-right" inputMode="decimal" value={text[d]} aria-invalid={!(goals[d] > 0)}
                onChange={(e) => { const v = parseDecimal(e.target.value); setText({ ...text, [d]: e.target.value }); setGoals({ ...goals, [d]: v ? toMeters(v, units) : 0 }) }} />
              <span className="w-6">{units}</span>
            </label>
          ))}
          {!goalsOk && <p role="alert" className="text-sm font-semibold text-bad">{t.create.errors.goal}</p>}
        </div>
        <Field label={t.create.days} error={daysOk ? null : t.profile.editDays(min)}>
          <input className="field" inputMode="numeric" value={length} onChange={(e) => setLength(e.target.value)} />
        </Field>
        <Group label={t.create.level}><Choice label={t.create.level} value={level} onChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: t.create.levels[l] }))} /></Group>
        <button className="btn btn-main" disabled={!daysOk || !goalsOk} onClick={save}>{t.common.save}</button>
      </div>
    </Sheet>
  )
}

export function Profile() {
  const { settings, challenge, game } = useChallenge()
  const [open, setOpen] = useState<'edit' | 'new'>()
  return (
    <div className="grid gap-5">
      <Title>{t.profile.title}</Title>
      {game && <><CharacterCard /><Missions weeks={game.weeks} /><Achievements list={game.achievements} /><Prizes /></>}
      <BackupCard />
      {isDev() && <DevPanel />}
      <section className="card grid gap-4">
        <h2 className="text-2xl">{t.profile.settings}</h2>
        <LanguagePicker label />
        <Group label={t.create.units}><Choice label={t.create.units} value={settings.units} onChange={(units) => void patchSettings({ units })} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} /></Group>
        <Group label={t.profile.mode}><Choice label={t.profile.mode} value={settings.mode} onChange={(mode) => void patchSettings({ mode })}
          options={(['auto', 'light', 'dark'] as const).map((m) => ({ value: m, label: t.profile.modes[m] }))} /></Group>
        {!settings.simple && <Toggle label={t.profile.sound} on={settings.sound} onChange={(sound) => void patchSettings({ sound })} />}
        <Toggle label={t.profile.simple} hint={t.profile.simpleHint} on={settings.simple} onChange={(simple) => { void db.kv.delete('seen'); void patchSettings({ simple }) }} />
      </section>
      <FontCard />
      <section className="card grid gap-3">
        <h2 className="text-2xl">{t.profile.challenge}</h2>
        <button className="btn" onClick={() => setOpen('edit')}>{t.profile.editChallenge}</button>
        <button className="btn" onClick={() => setOpen('new')}>{t.profile.newChallenge}</button>
      </section>
      {!isDev() && <section className="card grid gap-2"><button className="btn" onClick={() => toggleDev(true)}>{t.dev.enter}</button><p className="text-sm text-muted">{t.dev.enterHint}</p></section>}
      {open === 'edit' && <EditChallenge onClose={() => setOpen(undefined)} />}
      {open === 'new' && <Confirm title={t.profile.newTitle} body={t.profile.newBody} yes={t.profile.newYes} danger onYes={() => void archiveChallenge(challenge.id)} onClose={() => setOpen(undefined)} />}
    </div>
  )
}
