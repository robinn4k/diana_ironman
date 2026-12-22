import { CHECKPOINTS, type Checkpoint, type Game } from '../domain/game'
import type { CharacterData } from '../domain/rewards'
import type { Discipline } from '../domain/types'
import { t } from '../i18n/es'
import { Character } from './Character'
import { CHECKPOINT_PETS } from '../domain/pets'
import { GiftIcon, LockIcon } from './icons'
import { PetFace } from './PetFace'

const W = 360
const H = 1080
/** Cada mundo es una franja; el camino serpentea y sube hacia el siguiente. */
const WORLDS: { d: Discipline; top: number; dir: 1 | -1 }[] = [
  { d: 'run', top: 230, dir: 1 }, { d: 'bike', top: 510, dir: -1 }, { d: 'swim', top: 790, dir: 1 },
]
const at = (w: (typeof WORLDS)[number], f: number) => {
  const x = 40 + 280 * f
  return { x: w.dir === 1 ? x : W - x, y: w.top + 195 - 45 * f - 38 * Math.sin(f * Math.PI * 2) }
}
const track = (w: (typeof WORLDS)[number], to = 1) =>
  Array.from({ length: 61 }, (_, i) => at(w, (i / 60) * to)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')

const Pine = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-3 0h6v9h-6z" fill="#503429" /><path d="M0-36l15 22h-7l11 15h-38l11-15h-7z" fill="#515335" stroke="#515335" strokeWidth="3" strokeLinejoin="round" /><path d="M0-36l15 22h-7l11 15H0z" fill="#3b3d25" opacity=".5" /></g>)
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-34 12a13 13 0 0 1 4-25 20 20 0 0 1 37-5 15 15 0 0 1 25 9 11 11 0 0 1 2 21z" fill="#fff" />)

function Scenery() {
  return (<>
    {/* Meta */}
    <rect width={W} height="260" fill="#f9dbe2" /><circle cx="296" cy="52" r="26" fill="#e9d9a0" />
    <path d="M-10 250L78 118l40 44 62-112 66 118 38-44 86 126z" fill="#8a5b45" /><path d="M180 50l27 48-15-7-12 13-13-13-13 9z" fill="#fff" />
    <Cloud x={62} y={62} s={0.9} />
    {/* Sendero */}
    <path d={`M0 236q90-46 180-8t180-14v340H0z`} fill="#8d9160" /><path d="M0 330q110-54 210-10t150-22v250H0z" fill="#767b4c" />
    <Pine x={32} y={292} /><Pine x={60} y={304} s={0.75} /><Pine x={330} y={286} s={1.100} /><Pine x={205} y={284} s={0.7} /><Pine x={226} y={290} s={0.95} /><Pine x={150} y={476} s={0.9} /><Pine x={178} y={484} s={0.7} /><Pine x={334} y={470} s={0.9} />
    <path d="M94 288l12-20 9 10 8-6 12 16z" fill="#b3a7a5" /><circle cx="300" cy="462" r="8" fill="#d58198" /><path d="M297 462h6v13h-6z" fill="#fff" />
    {/* Carretera */}
    <path d="M0 520q80-40 170-12t190-16v330H0z" fill="#d9cda0" /><path d="M0 610q120-48 220-8t140-20v240H0z" fill="#c4b886" /><path d="M0 742q100-34 200-6t160-8v100H0z" fill="#a89c70" />
    <path transform="translate(-22 48)" d="M60 584v-30M60 572q-14 0-13-13M60 566q13 0 12-12" stroke="#515335" strokeWidth="8" strokeLinecap="round" fill="none" />
    <g stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M300 590v-46M300 544l-18-11M300 544l19-8M300 544v21" /></g><circle cx="300" cy="544" r="4" fill="#503429" />
    <g transform="translate(44 6)"><path d="M150 764v-26" stroke="#503429" strokeWidth="5" /><rect x="128" y="722" width="46" height="21" rx="4" fill="#fff" stroke="#503429" strokeWidth="2.500" /><path d="M137 732h26l-6-5M163 732l-6 5" stroke="#ae5369" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
    {/* Mar */}
    <path d="M0 798q60-22 130-6t130-6 100-6v300H0z" fill="#f3e8c6" /><path d="M0 818q50-18 110-4t130-6 120-4v276H0z" fill="#e4a3b4" /><path d="M0 900q60-20 120-4t120-2 120-4v190H0z" fill="#d58198" /><path d="M0 1006q70-18 130-4t120-2 110-4v84H0z" fill="#bd647c" />
    <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55"><path d="M70 870q7-7 14 0t14 0M250 930q7-7 14 0t14 0M150 1030q7-7 14 0t14 0M294 1040q7-7 14 0t14 0M36 960q7-7 14 0t14 0" /></g>
    <path d="M206 864h44l-9 14h-26z" fill="#503429" /><path d="M227 860v-32l19 28z" fill="#fff" />
    <path d="M206 1040q14-14 30 0-16 14-30 0zM206 1040l-10-8v16z" fill="#e9d9a0" /><circle cx="228" cy="1037" r="1.800" fill="#503429" />
    <path d="M-6 1090v-20q30-50 84-34t62 54z" fill="#f3e8c6" />
    {/* El sofá del que sale todo */}
    <g transform="translate(24 1030)"><rect x="4" y="0" width="52" height="24" rx="8" fill="#8d9160" /><rect x="0" y="12" width="60" height="18" rx="7" fill="#515335" /><path d="M7 30v6M53 30v6" stroke="#33211a" strokeWidth="4" strokeLinecap="round" /></g>
    <rect width={W} height={H} fill="#1a0e0a" style={{ opacity: 'var(--night)' }} />
  </>)
}

const LANE: Record<Discipline, { base: string; line: string; dash?: string }> = {
  swim: { base: '#fbe6eb', line: '#ae5369', dash: '1 12' }, bike: { base: '#6b4a3c', line: '#ffffff', dash: '9 9' }, run: { base: '#ecdfb8', line: '#503429', dash: '1 11' },
}

export function WorldMap({ game, who, onPick }: { game: Game; who: CharacterData; onPick: (c: Checkpoint | 'final') => void }) {
  const pos = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` })
  return (
    <div className="relative overflow-hidden rounded-[26px]" style={{ aspectRatio: `${W}/${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden="true">
        <Scenery />
        {/* Arco de meta */}
        <g transform="translate(180 168)"><path d="M-42 34v-58h84v58" fill="none" stroke="#503429" strokeWidth="9" strokeLinejoin="round" /><rect x="-46" y="-34" width="92" height="22" rx="5" fill={game.finished ? '#e9d9a0' : '#fff'} stroke="#503429" strokeWidth="3" />
          <text textAnchor="middle" y="-17.500" fontSize="16" fill="#503429" style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{t.adventure.goal}</text></g>
        {!game.finished && <g opacity=".95"><Cloud x={108} y={206} s={1.250} /><Cloud x={250} y={210} s={1.200} /><Cloud x={182} y={218} s={1.300} /></g>}
        {WORLDS.map((w) => {
          const f = game.fractions[w.d]
          const lane = LANE[w.d]
          return (
            <g key={w.d}>
              <path d={track(w)} fill="none" stroke={lane.base} strokeWidth="19" strokeLinecap="round" />
              <path d={track(w)} fill="none" stroke={lane.line} strokeWidth="3" strokeLinecap="round" strokeDasharray={lane.dash} opacity=".8" />
              {f > 0 && <path d={track(w, f)} fill="none" stroke="#e9d9a0" strokeWidth="9" strokeLinecap="round" />}
              <g transform={`translate(20 ${w.top + 36})`}>
                <rect width="154" height="30" rx="15" fill="#503429" /><text x="14" y="20.500" fontSize="16" fill="#fff" style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{t.adventure.worlds[w.d]}</text>
                <text x="141" y="20.500" fontSize="16" fill="#e9d9a0" textAnchor="end" style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{Math.floor(f * 100 + 1e-9)}%</text></g>
            </g>
          )
        })}
      </svg>
      {WORLDS.flatMap((w) => CHECKPOINTS.map((c) => {
        const id = `${w.d}-${c}` as Checkpoint
        const on = game.checkpoints.includes(id)
        const p = at(w, c / 100)
        return (
          <button key={id} onClick={() => onPick(id)} style={pos(p.x, p.y)} aria-label={t.adventure.checkpoint(CHECKPOINT_PETS[id].name, t.adventure.worlds[w.d], c, on)}
            className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center">
            <PetFace pet={CHECKPOINT_PETS[id]} mood={on ? 'happy' : 'sleep'} size={46} style={on ? undefined : { filter: 'saturate(.55)', opacity: 0.92 }} />
            <span className="absolute -bottom-2.5 rounded-full border-2 px-1.5 text-[11px] font-bold leading-4" style={{ background: on ? '#d58198' : '#fff', borderColor: '#503429', color: '#3a241b' }}>{c}%</span>
          </button>
        )
      }))}
      <button onClick={() => onPick('final')} aria-label={t.adventure.finalLabel(game.finished)} style={pos(180, 40)}
        className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center">
        <span className="grid size-10 place-items-center rounded-full border-3" style={{ background: game.finished ? '#e9d9a0' : '#fff', borderColor: '#503429', color: '#503429' }}>{game.finished ? <GiftIcon size={20} /> : <LockIcon size={20} />}</span>
      </button>
      {/* Los personajes van por encima de los puntos, sin robarles el toque. */}
      <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
        {!game.finished && WORLDS.map((w) => {
          const p = at(w, game.fractions[w.d])
          return <g key={w.d} style={{ transform: `translate(${p.x - 27}px, ${p.y - 76}px)`, transition: 'transform 1.2s ease-in-out' }}>
                <g className="anim-bob">
                  {w.d === 'bike' && <g fill="none" stroke="#503429" strokeWidth="3"><circle cx="12" cy="62" r="9" /><circle cx="44" cy="62" r="9" /><path d="M12 62l9-14h16l7 14M21 48l7 14 9-14" /></g>}
                  <Character who={who} x="0" y={w.d === 'bike' ? -8 : w.d === 'swim' ? 8 : 0} width="56" height={w.d === 'swim' ? 60 : 68} bust={w.d === 'swim'} />
                  {w.d === 'swim' && <path d="M-6 62q8-9 16 0t16 0 16 0 16 0v10H-6z" fill="#fbe6eb" stroke="#fff" strokeWidth="2" />}
                </g></g>
        })}
        {game.finished && <>
          {(['swim-25', 'bike-25', 'run-75', 'swim-50', 'bike-75', 'run-50'] as const).map((c, i) => (
            <PetFace key={c} pet={CHECKPOINT_PETS[c]} mood="happy" size={40} x={[22, 62, 102, 218, 258, 298][i]} y={[218, 206, 198, 198, 206, 218][i]} />))}
          <Character who={who} pose="cheer" x="146" y="164" width="68" height="84" /></>}
      </svg>
    </div>
  )
}
