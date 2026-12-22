import { useState } from 'react'
import { Link } from 'react-router-dom'
import { savePrize } from '../db/repo'
import { ALL_CHECKPOINTS, type Checkpoint } from '../domain/game'
import { REWARDS } from '../domain/rewards'
import { t } from '../i18n/es'
import { useChallenge } from '../state/app'
import { Field, Sheet, Title } from '../ui/bits'
import { GiftIcon } from '../ui/icons'
import { CHECKPOINT_PETS } from '../domain/pets'
import { PetFace } from '../ui/PetFace'
import { RewardPreview } from '../ui/Rewards'
import { toast } from '../ui/toast'
import { WorldMap } from '../ui/WorldMap'

export const placeName = (id: string) => {
  if (id === 'final') return t.adventure.goalLong
  const [d, p] = id.split('-')
  return `${t.adventure.worlds[d as 'swim']} · ${p} %`
}

export function PlaceSheet({ id, onClose }: { id: Checkpoint | 'final'; onClose: () => void }) {
  const { challenge, game, who } = useChallenge()
  const [text, setText] = useState(challenge.prizes[id] ?? '')
  const on = id === 'final' ? game!.finished : game!.checkpoints.includes(id)
  const reward = REWARDS.find((r) => 'checkpoint' in r.by && r.by.checkpoint === id)
  return (
    <Sheet title={placeName(id)} onClose={onClose}>
      <p className="mb-3 font-bold">{on ? t.adventure.reached : id === 'final' ? t.adventure.finalHow : t.adventure.notYet}</p>
      {id !== 'final' && <div className="card mb-3 flex items-center gap-4"><PetFace pet={CHECKPOINT_PETS[id]} mood={on ? 'happy' : 'sleep'} size={84} className={on ? 'anim-pop' : ''} /><p><b className="text-xl">{CHECKPOINT_PETS[id].name}</b><span className="block text-sm text-muted">{t.adventure.pet(CHECKPOINT_PETS[id].kind, on)}</span></p></div>}
      {reward && <div className="card mb-4 flex items-center gap-4"><RewardPreview reward={reward} who={who} /><p><span className="block text-sm text-muted">{t.adventure.reward}</span><b className="text-lg">{t.rewards.names[reward.id]}</b></p></div>}
      {id === 'final' && on && <Link className="btn btn-main mb-4 w-full" to="/tarjeta">{t.card.make}</Link>}
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void savePrize(challenge.id, id, text.trim()).then(() => toast(t.adventure.prizeSaved)); onClose() }}>
        <Field label={t.adventure.prize} hint={t.adventure.prizeHint}><input className="field" maxLength={120} value={text} placeholder={t.adventure.prizeExample} onChange={(e) => setText(e.target.value)} /></Field>
        <button className="btn">{t.common.save}</button>
      </form>
    </Sheet>
  )
}

export function Prizes() {
  const { challenge, game } = useChallenge()
  const [open, setOpen] = useState<Checkpoint | 'final'>()
  const mine = [...ALL_CHECKPOINTS, 'final' as const].filter((c) => challenge.prizes[c])
  const next = [...ALL_CHECKPOINTS, 'final' as const].find((c) => !challenge.prizes[c] && (c === 'final' || !game!.checkpoints.includes(c)))
  return (
    <section className="card">
      <h2 className="text-2xl">{t.adventure.prizes}</h2>
      <p className="mt-1 text-sm text-muted">{mine.length ? t.adventure.prizesHint : t.adventure.noPrizes}</p>
      <ul>{mine.map((c) => {
        const on = c === 'final' ? game!.finished : game!.checkpoints.includes(c)
        return <li key={c}><button className="flex min-h-14 w-full items-center gap-3 text-left" onClick={() => setOpen(c)}><GiftIcon className={on ? 'text-run' : 'text-muted'} /><span><b>{challenge.prizes[c]}</b><span className="block text-sm text-muted">{placeName(c)}{on ? ` · ${t.adventure.earned}` : ''}</span></span></button></li>
      })}</ul>
      {next && <button className="btn mt-3 w-full" onClick={() => setOpen(next)}>{t.adventure.addPrize}</button>}
      {open && <PlaceSheet key={open} id={open} onClose={() => setOpen(undefined)} />}
    </section>
  )
}

export function Adventure() {
  const { game, who } = useChallenge()
  const [open, setOpen] = useState<Checkpoint | 'final'>()
  if (!game) return null
  return (
    <div className="grid gap-4">
      <div><Title>{t.nav.adventure}</Title><p className="-mt-3 text-muted">{game.finished ? t.adventure.done : t.adventure.intro}</p></div>
      {game.finished && <Link className="btn btn-main" to="/tarjeta">{t.card.make}</Link>}
      <WorldMap game={game} who={who} onPick={setOpen} />
      <section className="card">
        <h2 className="text-2xl">{t.adventure.gang}</h2>
        <p className="mb-3 text-sm text-muted">{t.adventure.gangCount(game.checkpoints.length)}</p>
        <ul className="grid grid-cols-4 gap-y-3">{ALL_CHECKPOINTS.map((c) => {
          const on = game.checkpoints.includes(c)
          return <li key={c}><button className="grid w-full justify-items-center text-sm font-bold" onClick={() => setOpen(c)}>
            <PetFace pet={CHECKPOINT_PETS[c]} mood={on ? 'happy' : 'sleep'} size={56} style={on ? undefined : { opacity: 0.45 }} /><span className={on ? '' : 'text-muted'}>{CHECKPOINT_PETS[c].name}</span></button></li>
        })}</ul>
      </section>
      <Prizes />
      {open && <PlaceSheet key={open} id={open} onClose={() => setOpen(undefined)} />}
    </div>
  )
}
