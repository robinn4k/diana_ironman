import { useState } from 'react'
import { patchSettings, setKV } from '../db/repo'
import { isUnlocked, REWARDS, SLOTS, SPECIES, type CharacterData, type Slot } from '../domain/rewards'
import { t } from '../i18n/es'
import { useChallenge } from '../state/app'
import { Field, Sheet } from '../ui/bits'
import { Character } from '../ui/Character'
import { LockIcon } from '../ui/icons'
import { rewardHow } from '../ui/Rewards'

export function SpeciesPicker({ value, onChange }: { value: CharacterData; onChange: (c: CharacterData) => void }) {
  return (
    <div role="radiogroup" aria-label={t.character.species} className="grid grid-cols-3 gap-2">
      {SPECIES.map((s) => (
        <button key={s} type="button" role="radio" aria-checked={value.species === s} onClick={() => onChange({ ...value, species: s })}
          className={`grid justify-items-center gap-1 rounded-2xl border-3 bg-card p-2 pb-3 font-bold ${value.species === s ? 'border-ink' : 'border-transparent text-muted'}`}>
          <Character who={{ ...value, species: s }} pose={value.species === s ? 'cheer' : 'sleep'} className="h-28" />{t.character.names[s]}
        </button>
      ))}
    </div>
  )
}

export function CharacterCard() {
  const { character, who, game, settings } = useChallenge()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(character.name)
  const save = (c: CharacterData) => void setKV('character', c)
  const current = (slot: Slot) => (slot === 'theme' ? (settings.theme === 'verde' ? undefined : settings.theme) : who[slot])
  const wear = (slot: Slot, id?: string) => (slot === 'theme' ? void patchSettings({ theme: id ?? 'verde' }) : save({ ...character, [slot]: id }))
  return (
    <section className="card flex items-center gap-4">
      <Character who={who} className="h-36 shrink-0" />
      <div className="grid flex-1 gap-3"><h2 className="text-2xl">{who.name || t.character.names[who.species]}</h2><p className="-mt-2 text-sm text-muted">{game && t.game.levels[game.level.level - 1]}</p>
        <button className="btn" onClick={() => setOpen(true)}>{t.character.wardrobe}</button></div>
      {open && <Sheet title={t.character.wardrobe} onClose={() => { save({ ...character, name: name.trim() }); setOpen(false) }}>
        <div className="sticky top-0 z-10 -mx-4 bg-bg pb-2"><Character who={who} className="mx-auto h-40" /></div>
        <div className="grid gap-5">
          <Field label={t.character.name}><input className="field" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <SpeciesPicker value={character} onChange={save} />
          {SLOTS.map((slot) => (
            <div key={slot} role="radiogroup" aria-label={t.character.slots[slot]}>
              <p className="mb-2 font-bold">{t.character.slots[slot]}</p>
              <div className="grid gap-2">
                <button type="button" role="radio" aria-checked={!current(slot)} className="chip !justify-start" onClick={() => wear(slot)}>{t.character.none[slot]}</button>
                {REWARDS.filter((r) => r.slot === slot).map((r) => {
                  const on = isUnlocked(r, game!)
                  return <button key={r.id} type="button" role="radio" aria-checked={on && current(slot) === r.id} disabled={!on} className={`chip !justify-start text-left ${on ? '' : 'text-muted'}`} onClick={() => wear(slot, r.id)}>
                    {!on && <LockIcon size={18} />}<span>{t.rewards.names[r.id]}{!on && <span className="block text-xs font-normal">{rewardHow(r)}</span>}</span></button>
                })}
              </div>
            </div>
          ))}
        </div>
      </Sheet>}
    </section>
  )
}
