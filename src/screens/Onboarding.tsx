import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { askPersistence, createChallenge, patchSettings, setKV } from '../db/repo'
import { generatePlan } from '../domain/plan'
import { averageSession, dayStatus } from '../domain/status'
import type { Challenge, PlanDay } from '../domain/types'
import { t } from '../i18n'
import { useApp } from '../state/app'
import { installPrompt, isIOS, isStandalone } from '../state/install'
import { Calendar } from '../ui/Calendar'
import { ShareIcon } from '../ui/icons'
import { Issues } from '../ui/Issues'
import { SpeciesPicker } from './Wardrobe'
import { Field, LanguagePicker } from '../ui/bits'
import type { CharacterData } from '../domain/rewards'
import { RestoreButton } from './Backup'
import { ChallengeForm, newDraft } from './ChallengeForm'

function Install({ onNext }: { onNext: () => void }) {
  const ios = isIOS()
  const prompt = installPrompt()
  return (
    <div className="grid gap-5">
      <LanguagePicker />
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="mx-auto size-28 rounded-[26px]" />
      <h1 className="text-center text-3xl">{t.install.title}</h1>
      {ios ? <>
        <p className="card border-2 border-bike font-semibold">{t.install.why}</p>
        <ol className="grid gap-3">
          {t.install.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="num grid size-9 shrink-0 place-items-center rounded-full bg-accent text-lg text-on-accent">{i + 1}</span>
              <span className="pt-1.5">{s}{i === 0 && <ShareIcon className="ml-2 inline text-swim" size={22} />}</span>
            </li>
          ))}
        </ol>
        <button className="btn" onClick={onNext}>{t.install.skip}</button>
      </> : <>
        <p className="text-center">{t.install.other}</p>
        {prompt && <button className="btn" onClick={() => void prompt.prompt()}>{t.install.button}</button>}
        <button className="btn btn-main" onClick={onNext}>{t.common.next}</button>
      </>}
    </div>
  )
}

export function Onboarding() {
  const { today, settings, character } = useApp()
  const nav = useNavigate()
  const [step, setStep] = useState<'install' | 'create' | 'character' | 'plan'>(isStandalone() ? 'create' : 'install')
  const [draft, setDraft] = useState(() => newDraft(settings.units))
  const [made, setMade] = useState<{ challenge: Challenge; days: PlanDay[] }>()
  const [me, setMe] = useState<CharacterData>(character)
  const go = (s: typeof step) => { setStep(s); window.scrollTo(0, 0) }

  const finish = async () => {
    if (!made) return
    await patchSettings({ units: draft.units })
    await setKV('character', { ...me, name: me.name.trim() })
    await createChallenge(made.challenge, made.days)
    void askPersistence()
    nav('/hoy', { replace: true })
  }

  if (step === 'install') return <Install onNext={() => go('create')} />
  if (step === 'create') return (<>
    {isStandalone() && <LanguagePicker />}
    <h1 className="mb-3 text-4xl">{t.create.title}</h1>
    <ChallengeForm draft={draft} onChange={setDraft} onDone={(c) => { setMade({ challenge: c, days: generatePlan(c) }); go('character') }} />
    <div className="mt-8 grid gap-2"><p className="text-center text-sm text-muted">{t.create.haveBackup}</p><RestoreButton /></div>
  </>)
  if (step === 'character') return (
    <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); go('plan') }}>
      <div><h1 className="text-4xl">{t.character.title}</h1><p className="mt-2 text-muted">{t.character.intro}</p></div>
      <SpeciesPicker value={me} onChange={setMe} />
      <Field label={t.character.name}><input className="field" maxLength={20} placeholder={t.character.namePlaceholder} value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></Field>
      <button className="btn btn-main">{t.character.pick}</button>
    </form>
  )
  if (!made) return null
  const avg = averageSession(made.days)
  const rests = made.days.filter((d) => d.kind === 'rest').length
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-4xl">{t.onboarding.planTitle}</h1>
        <p className="mt-1 font-bold">{t.create.summary(made.days.length - rests, rests)}</p>
        <p className="mt-2 text-muted">{t.onboarding.planIntro}</p>
      </div>
      <Issues challenge={made.challenge} days={made.days} activities={[]} today={made.challenge.startDate} units={draft.units}
        onApply={(p) => setMade({ challenge: p.challenge, days: p.days })} />
      <Calendar days={made.days} units={draft.units} today={today} status={(d) => dayStatus(d, [], made.challenge.startDate, avg)} />
      <button className="btn btn-main" onClick={() => void finish()}>{t.onboarding.go}</button>
      <button className="btn" onClick={() => go('create')}>{t.onboarding.edit}</button>
    </div>
  )
}
