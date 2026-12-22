import { useEffect, useMemo, useRef, useState } from 'react'
import { setKV } from '../db/repo'
import type { Celebration } from '../domain/celebrate'
import { REWARDS } from '../domain/rewards'
import { DISCIPLINES } from '../domain/types'
import { formatDistance } from '../domain/units'
import { t } from '../i18n/es'
import { useChallenge } from '../state/app'
import { playJingle } from '../state/sound'
import { Bar, KindIcon } from './bits'
import { Character } from './Character'
import { Medal } from './game'
import { GiftIcon } from './icons'
import { CHECKPOINT_PETS } from '../domain/pets'
import { PetFace } from './PetFace'
import { RewardPreview } from './Rewards'

const COLORS = ['#d58198', '#ae5369', '#a89c70', '#515335', '#503429', '#dccb8a']
function Confetti() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: (i * 37) % 100, delay: (i % 9) * 0.12, dur: 2.2 + (i % 5) * 0.35, c: COLORS[i % 6], r: i % 3 === 0 })), [])
  return <div aria-hidden="true" className="confetti pointer-events-none fixed inset-0 overflow-hidden">
    {bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.c, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, borderRadius: b.r ? '50%' : 2 }} />)}</div>
}

export function Celebrate({ data }: { data: Celebration }) {
  const { settings, who, challenge, game } = useChallenge()
  // Las barras arrancan donde estaban y avanzan hasta el valor nuevo.
  const [moved, setMoved] = useState(false)
  useEffect(() => { const id = setTimeout(() => setMoved(true), 350); return () => clearTimeout(id) }, [])
  useEffect(() => { if (settings.sound) playJingle(data.big) }, [data.big, settings.sound])
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); ref.current!.scrollTop = 0 }, [])
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  const close = () => void setKV('seen', data.after)
  const ds = DISCIPLINES.filter((d) => data.done[d] > 0)
  const rewards = REWARDS.filter((r) => ('level' in r.by ? data.levelUp && r.by.level <= data.levelUp && r.by.level > data.before.level : data.checkpoints.includes(r.by.checkpoint)))
  const worlds = data.checkpoints.filter((c) => c.endsWith('-100')).map((c) => c.split('-')[0] as 'swim')
  const prizes = [...data.checkpoints, ...(data.finished ? ['final'] : [])].filter((c) => challenge.prizes[c])
  const title = data.finished ? t.celebrate.finished : worlds.length ? t.celebrate.world(t.adventure.worlds[worlds[0]]) : data.levelUp ? t.celebrate.level(data.levelUp)
    : data.checkpoints.length ? t.celebrate.checkpoint(CHECKPOINT_PETS[data.checkpoints[0]].name) : ds.length ? t.celebrate.saved : t.celebrate.while
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }}
      className={`fixed m-0 mx-auto w-full max-w-none text-ink backdrop:bg-black/50 ${data.big ? 'inset-0 h-dvh max-h-none bg-bg' : 'inset-x-0 bottom-0 top-auto max-h-dvh bg-transparent'}`}>
      {data.big && <Confetti />}
      <div className={`anim-rise safe-x mx-auto flex w-full max-w-lg flex-col gap-4 ${data.big ? 'safe-top min-h-dvh justify-center' : 'max-h-dvh overflow-y-auto rounded-t-[28px] bg-bg pt-5'}`} style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
        <div className={data.big ? 'text-center' : 'flex items-center gap-4'}>
          <Character who={who} pose="cheer" className={data.big ? 'anim-pop mx-auto h-44' : 'anim-pop h-24 shrink-0'} />
          <div>
            <h2 className={data.big ? 'mt-2 text-4xl' : 'text-2xl'}>{title}</h2>
            {data.levelUp && <p className="mt-1 text-lg font-bold">{t.game.levels[data.levelUp - 1]}</p>}
            {data.finished && <p className="mt-1">{t.celebrate.finishedBody}</p>}
          </div>
        </div>
        <div className="card grid gap-3">
          {data.xp > 0 && <p className="flex items-baseline justify-between"><span className="font-bold">{t.celebrate.xp}</span><span className="num anim-pop text-4xl">+{data.xp}</span></p>}
          {ds.map((d) => (
            <div key={d}><p className="mb-1.5 flex items-center gap-2 font-bold"><KindIcon kind={d} />{formatDistance(data.done[d], settings.units, d)}<span className="ml-auto text-sm text-muted">{t.adventure.worlds[d]} {Math.floor(data.after.fractions[d] * 100 + 1e-9)}%</span></p>
              <Bar value={moved ? data.after.fractions[d] : data.before.fractions[d]} kind={d} label={t.adventure.worlds[d]} /></div>
          ))}
          {!ds.length && data.xp > 0 && <p className="text-sm text-muted">{t.celebrate.whileBody}</p>}
        </div>
        {data.checkpoints.length > 0 && <div className="card"><p className="mb-2 font-bold">{t.celebrate.pets(data.checkpoints.length)}</p>
          <ul className="flex flex-wrap gap-3">{data.checkpoints.map((c) => <li key={c} className="anim-pop grid justify-items-center text-sm font-semibold"><PetFace pet={CHECKPOINT_PETS[c]} mood="happy" size={64} />{CHECKPOINT_PETS[c].name}</li>)}</ul></div>}
        {rewards.length > 0 && <div className="card"><p className="mb-2 font-bold">{t.celebrate.unlocked}</p>
          <ul className="flex flex-wrap items-end gap-3">{rewards.map((r) => <li key={r.id} className="grid w-20 justify-items-center gap-1 text-center text-sm font-semibold"><RewardPreview reward={r} who={who} size={56} />{t.rewards.names[r.id]}</li>)}</ul></div>}
        {data.achievements.length > 0 && <ul className="card grid gap-2">{data.achievements.map((a) => <li key={a} className="flex items-center gap-3 font-bold"><Medal id={a} size={72} unlocked index={game?.achievements.findIndex((x) => x.id === a) ?? 0} />{t.achievements.items[a].name}</li>)}</ul>}
        {prizes.map((p) => <p key={p} className="card flex items-center gap-3 border-2 border-accent font-bold"><GiftIcon className="shrink-0" />{t.celebrate.prize(challenge.prizes[p])}</p>)}
        <button className={`btn btn-main w-full shrink-0 ${data.big ? 'sticky bottom-[max(16px,env(safe-area-inset-bottom))]' : ''}`} onClick={close}>{data.big ? t.celebrate.great : t.celebrate.ok}</button>
      </div>
    </dialog>
  )
}
