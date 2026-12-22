import { useId, useState } from 'react'
import { LEVEL_XP, XP_MISSION, XP_REST, type Achievement, type AchievementId, type Game, type Mission, type Week } from '../domain/game'
import { t } from '../i18n/es'
import { monthDay } from '../i18n/format'
import { Bar, KindIcon, Sheet, type Kind } from './bits'
import { MISSION_PETS } from '../domain/pets'
import { MEDALS } from './medals'
import { PetFace } from './PetFace'
import { FlameIcon, LockIcon, ShieldIcon, TargetIcon } from './icons'

const nf = new Intl.NumberFormat('es-ES', { useGrouping: 'always' })

export function XpSheet({ game, onClose }: { game: Game; onClose: () => void }) {
  return (
    <Sheet title={t.game.xpTitle} onClose={onClose}>
      <ul className="card grid gap-3">
        {game.lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3">
            {l.id === 'missions' ? <TargetIcon /> : <KindIcon kind={(l.id === 'rests' ? 'rest' : l.id) as Kind} />}
            <span className="flex-1"><b>{t.game.lines[l.id]}</b>
              <span className="block text-sm text-muted">{l.id === 'rests' ? t.game.each(l.count!, XP_REST) : l.id === 'missions' ? t.game.each(l.count!, XP_MISSION) : t.game.ofMax}</span></span>
            <span className="num text-2xl">{nf.format(l.xp)}</span>
          </li>
        ))}
        <li className="flex items-center justify-between border-t-2 border-line pt-3 font-bold">{t.game.total}<span className="num text-3xl">{nf.format(game.xp)}</span></li>
      </ul>
      <p className="my-4 text-sm text-muted">{t.game.xpHow}</p>
      <h3 className="mb-2 text-xl">{t.game.levelsTitle}</h3>
      <ol className="grid gap-1">
        {t.game.levels.map((name, i) => {
          const on = game.level.level === i + 1
          const reached = game.xp >= LEVEL_XP[i]
          return <li key={name} aria-current={on || undefined} className={`flex min-h-10 items-center gap-3 rounded-xl px-3 ${on ? 'bg-accent font-bold text-on-accent' : reached ? 'font-semibold' : 'text-muted'}`}>
            <span className="num w-6">{i + 1}</span><span className="flex-1">{name}</span>{nf.format(LEVEL_XP[i])} XP</li>
        })}
      </ol>
    </Sheet>
  )
}

export function StreakSheet({ game, onClose }: { game: Game; onClose: () => void }) {
  const { streak: s } = game
  return (
    <Sheet title={t.game.streakTitle} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[[s.current, t.game.current], [s.best, t.game.best], [s.shields, t.game.shields]].map(([n, label]) => (
          <div key={label} className="card !p-3"><p className="num text-4xl">{n}</p><p className="mt-1 text-sm">{label}</p></div>
        ))}
      </div>
      {s.broken && <p className="card mt-3 font-semibold">{t.game.broken(s.best)}</p>}
      {s.shielded.length > 0 && <p className="mt-3">{t.game.shielded(s.shielded.map((d) => monthDay(d)).join(', '))}</p>}
      <p className="mt-3 text-muted">{t.game.streakHow}</p>
    </Sheet>
  )
}

/** Nivel, XP y racha: siempre visibles en Hoy; al tocar explican de dónde sale cada cosa. */
export function GameStrip({ game }: { game: Game }) {
  const [open, setOpen] = useState<'xp' | 'streak'>()
  const { level: l, streak: s } = game
  return (
    <div className="flex gap-2">
      <button className="card min-w-0 flex-1 !p-3 text-left" onClick={() => setOpen('xp')}>
        <span className="flex items-center gap-2.5">
          <span className="num grid size-10 shrink-0 place-items-center rounded-full bg-accent text-xl text-on-accent"><span className="sr-only">{t.game.level}</span>{l.level}</span>
          <span className="min-w-0 leading-tight"><b className="block truncate">{t.game.levels[l.level - 1]}</b>
            <span className="text-sm text-muted">{nf.format(game.xp)}{l.next ? ` / ${nf.format(l.next)}` : ''} XP</span></span>
        </span>
        <span className="mt-2 block"><Bar value={l.progress} label={t.game.levelProgress} /></span>
      </button>
      <button className="card flex w-24 flex-col items-center justify-center !p-2" onClick={() => setOpen('streak')} aria-label={t.game.streakLabel(s.current, s.shields)}>
        <span className="flex items-center gap-1"><FlameIcon size={22} className={s.current ? 'text-bike' : 'text-muted'} fill={s.current ? 'currentColor' : 'none'} /><span className="num text-3xl">{s.current}</span></span>
        <span className="mt-1.5 flex gap-0.5">{[0, 1, 2].map((i) => <ShieldIcon key={i} size={16} className={i < s.shields ? 'text-swim' : 'text-line'} fill={i < s.shields ? 'currentColor' : 'none'} />)}</span>
      </button>
      {open === 'xp' && <XpSheet game={game} onClose={() => setOpen(undefined)} />}
      {open === 'streak' && <StreakSheet game={game} onClose={() => setOpen(undefined)} />}
    </div>
  )
}

function MissionRow({ m }: { m: Mission }) {
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <PetFace pet={MISSION_PETS[m.id]} mood={m.state === 'done' ? 'happy' : m.state === 'active' ? 'awake' : 'sleep'} size={52} className="shrink-0" />
        <span className={`flex-1 font-semibold leading-snug ${m.state === 'waived' ? 'text-muted' : ''}`}><span className="block text-sm font-bold text-muted">{MISSION_PETS[m.id].name}{m.state === 'done' && ` · ${t.missions.happy}`}</span>{t.missions.names[m.id](m.target)}
          {m.state === 'waived' && <span className="block text-sm font-normal">{t.missions.waived}</span>}
          {m.state === 'missed' && <span className="block text-sm font-normal text-muted">{t.missions.missed}</span>}</span>
        {m.state !== 'waived' && <span className="num text-lg">{m.have}/{m.target}</span>}
      </div>
    </li>
  )
}

export function Missions({ weeks }: { weeks: Week[] }) {
  const now = weeks.find((w) => w.current)
  const old = weeks.filter((w) => !w.current).reverse()
  return (
    <section className="card">
      <h2 className="text-2xl">{t.missions.title}</h2>
      {now ? <><p className="text-sm text-muted">{t.missions.until(monthDay(now.end))}</p><ul className="mt-1">{now.missions.map((m) => <MissionRow key={m.id} m={m} />)}</ul></>
        : <p className="mt-1 text-muted">{t.missions.none}</p>}
      {old.length > 0 && <details><summary className="flex min-h-12 items-center font-bold text-muted">{t.missions.previous}</summary>
        {old.map((w) => <div key={w.start} className="mt-2"><p className="text-sm font-bold">{monthDay(w.start)} – {monthDay(w.end)}</p><ul>{w.missions.map((m) => <MissionRow key={m.id} m={m} />)}</ul></div>)}</details>}
    </section>
  )
}

const HUES = ['var(--swim)', 'var(--bike)', 'var(--run)', 'var(--rest)']
export function Medal({ id, index, unlocked, size = 60 }: { id: AchievementId; index: number; unlocked: boolean; size?: number }) {
  const art = MEDALS[id]
  const clip = useId()
  const hue = HUES[index % 4]
  // La forma cambia con el índice: cada insignia es distinta sin depender solo del color.
  const n = 5 + (index % 5)
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? 26 : 29.5
    const a = (Math.PI * i) / n - Math.PI / 2
    return `${(32 + r * Math.cos(a)).toFixed(1)},${(32 + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <polygon points={pts} fill={unlocked ? hue : 'var(--sunk)'} stroke={unlocked ? hue : 'var(--line)'} strokeWidth="5" strokeLinejoin="round" />
      {unlocked ? (typeof art === 'string'
        ? <><clipPath id={clip}><circle cx="32" cy="32" r="23" /></clipPath><image href={art} x="9" y="9" width="46" height="46" clipPath={`url(#${clip})`} /></>
        : <><circle cx="32" cy="32" r="23" fill="#f1f3e6" /><PetFace pet={art} mood="happy" x="14" y="13" size={36} /></>)
        : <g transform="translate(20 20)" color="var(--muted)"><LockIcon size={24} /></g>}
    </svg>
  )
}

export function Achievements({ list }: { list: Achievement[] }) {
  const [all, setAll] = useState(false)
  const order = list.map((a, i) => ({ a, i })).sort((x, y) => Number(y.a.unlocked) - Number(x.a.unlocked))
  return (
    <section className="card">
      <h2 className="text-2xl">{t.achievements.title}</h2>
      <p className="mb-3 text-sm text-muted">{t.achievements.count(list.filter((a) => a.unlocked).length, list.length)}</p>
      <ul className="grid gap-3">
        {order.slice(0, all ? undefined : 5).map(({ a, i }) => {
          const x = t.achievements.items[a.id]
          const hidden = a.secret && !a.unlocked
          return (
            <li key={a.id} className="flex items-center gap-3">
              <Medal id={a.id} index={i} unlocked={a.unlocked} />
              <div className="flex-1"><p className={`font-bold ${a.unlocked ? '' : 'text-muted'}`}>{hidden ? t.achievements.secret : x.name}</p>
                <p className="text-sm text-muted">{hidden ? x.hint : x.how}</p>
                {!a.unlocked && a.need > 1 && <div className="mt-1.5"><Bar value={a.have / a.need} label={x.name} /></div>}</div>
              {a.unlocked ? <span className="sr-only">{t.achievements.unlocked}</span> : a.need > 1 && <span className="num text-sm">{a.have}/{a.need}</span>}
            </li>
          )
        })}
      </ul>
      {!all && <button className="btn mt-4 w-full" onClick={() => setAll(true)}>{t.achievements.all}</button>}
    </section>
  )
}
