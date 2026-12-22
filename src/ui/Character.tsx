import { useId, type SVGProps } from 'react'
import type { CharacterData, Species } from '../domain/rewards'

export type Pose = 'stand' | 'sleep' | 'cheer'
const DARK = '#3a241b'
const NATURAL: Record<Species, [string, string, string]> = {
  cat: ['#dda06a', '#fcebd6', '#a5622f'], dog: ['#e6cba6', '#fff6ea', '#8a5b45'],
  sloth: ['#a9805d', '#ecd3b0', '#6d4c36'], turtle: ['#7fbf6a', '#d9eeb4', '#3f7f5b'], capy: ['#b9773f', '#d9a26a', '#7a4722'],
}
const COLORS: Record<string, [string, string, string]> = {
  cream: ['#ecd3b4', '#fff6ea', '#b98f69'], pink: ['#d58198', '#fbe3e9', '#ae5369'], olive: ['#8d9160', '#e6e4c4', '#515335'], cocoa: ['#7d5341', '#e0bfa8', '#503429'],
}
const EYES: Record<Species, [number, number]> = { cat: [13, 50], dog: [12, 49], sloth: [12, 54], turtle: [11, 50], capy: [17, 46] }

function Eyes({ species, pose }: { species: Species; pose: Pose }) {
  const [dx, y] = EYES[species]
  return <>{[60 - dx, 60 + dx].map((x) => pose === 'sleep'
    ? <path key={x} d={`M${x - 5} ${y}q5 5 10 0`} fill="none" stroke={species === 'sloth' ? '#fff' : DARK} strokeWidth="2.600" strokeLinecap="round" />
    : pose === 'cheer' ? <path key={x} d={`M${x - 5} ${y + 2}q5-7 10 0`} fill="none" stroke={species === 'sloth' ? '#fff' : DARK} strokeWidth="2.800" strokeLinecap="round" />
      // Párpado recto: cara de haber dormido poco.
      : <g key={x}><path d={`M${x - 5} ${y - 1}h10a5 5.500 0 0 1-10 0z`} fill={species === 'sloth' ? '#fff' : DARK} /><circle cx={x + 1} cy={y + 1} r="1.700" fill={species === 'sloth' ? DARK : '#fff'} /></g>)}</>
}

function Head({ species, pose, c }: { species: Species; pose: Pose; c: [string, string, string] }) {
  const mouth = (y: number) => <path d={pose === 'cheer' ? `M52 ${y}q8 11 16 0z` : `M54 ${y}q6 5 12 0`} fill={pose === 'cheer' ? DARK : 'none'} stroke={DARK} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
  if (species === 'cat') return <>
    <path d="M31 46L28 14q0-4 4-2l20 13zM89 46l3-32q0-4-4-2L68 25z" fill={c[0]} stroke={c[0]} strokeWidth="3" strokeLinejoin="round" /><path d="M35 32l-2-12 11 7zM85 32l2-12-11 7z" fill="#d58198" />
    <ellipse cx="60" cy="53" rx="33" ry="29" fill={c[0]} /><path d="M60 26v10M51 27l2 8M69 27l-2 8" stroke={c[2]} strokeWidth="3.500" strokeLinecap="round" />
    <ellipse cx="60" cy="65" rx="15" ry="10.500" fill={c[1]} /><path d="M24 56l13 2M24 66l13-1M96 56l-13 2M96 66l-13-1" stroke={c[2]} strokeWidth="2" strokeLinecap="round" />
    <path d="M56.500 59h7l-3.500 4z" fill="#ae5369" stroke="#ae5369" strokeWidth="2" strokeLinejoin="round" />{mouth(66)}<Eyes species={species} pose={pose} /></>
  if (species === 'dog') return <>
    <ellipse cx="60" cy="52" rx="30" ry="30" fill={c[0]} /><path d="M60 22q-8 14-4 27h8q4-13-4-27z" fill={c[1]} />
    <path d="M37 28Q20 22 22 48q1 20 12 18 7-3 8-30zM83 28q17-6 15 20-1 20-12 18-7-3-8-30z" fill={c[2]} />
    <ellipse cx="60" cy="65" rx="17" ry="13" fill={c[1]} /><ellipse cx="60" cy="58.500" rx="5.500" ry="4" fill={DARK} />{mouth(66)}
    {pose === 'cheer' && <path d="M56 71h8v5q0 4-4 4t-4-4z" fill="#d58198" />}<Eyes species={species} pose={pose} /></>
  if (species === 'sloth') return <>
    <circle cx="60" cy="52" r="31" fill={c[0]} />
    <path d="M50 24q4-9 8-2 3-9 7-1 5-5 6 4" fill={c[0]} stroke={c[0]} strokeWidth="3" strokeLinejoin="round" />
    <ellipse cx="60" cy="57" rx="25" ry="21" fill={c[1]} />
    <ellipse cx="46.500" cy="55" rx="10.500" ry="7.500" fill={c[2]} transform="rotate(-24 46.500 55)" /><ellipse cx="73.500" cy="55" rx="10.500" ry="7.500" fill={c[2]} transform="rotate(24 73.500 55)" />
    <ellipse cx="60" cy="63" rx="5" ry="3.600" fill={DARK} />{mouth(69)}<Eyes species={species} pose={pose} /></>
  if (species === 'turtle') return <>
    <circle cx="60" cy="51" r="28" fill={c[0]} /><ellipse cx="60" cy="61" rx="17" ry="11" fill={c[1]} />
    <circle cx="41" cy="59" r="4.500" fill="#f59a9a" opacity=".6" /><circle cx="79" cy="59" r="4.500" fill="#f59a9a" opacity=".6" />
    <path d="M57.500 57h.1M62.500 57h.1" stroke={DARK} strokeWidth="2.400" strokeLinecap="round" />{mouth(63)}<Eyes species={species} pose={pose} /></>
  return <>
    <circle cx="37" cy="27" r="7.500" fill={c[2]} /><circle cx="83" cy="27" r="7.500" fill={c[2]} />
    <rect x="29" y="22" width="62" height="60" rx="25" fill={c[0]} /><rect x="41" y="50" width="38" height="30" rx="14" fill={c[1]} />
    <path d="M52 56v3M68 56v3" stroke={DARK} strokeWidth="4" strokeLinecap="round" />{mouth(69)}<Eyes species={species} pose={pose} /></>
}

function Hat({ id }: { id?: string }) {
  if (id === 'swimcap') return <><path d="M29 43Q30 15 60 15T91 43Q60 31 29 43z" fill="#ae5369" /><path d="M31 36Q60 22 89 36" fill="none" stroke="#fff" strokeWidth="4" /></>
  if (id === 'helmet') return <><path d="M26 41Q28 10 60 10T94 41Q60 27 26 41z" fill="#91834a" /><path d="M45 18l-4 13M60 15v12M75 18l4 13" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></>
  if (id === 'headband') return <path d="M29 40Q60 26 91 40v9Q60 35 29 49z" fill="#d58198" stroke="#fff" strokeWidth="2" />
  if (id === 'crown') return <><path d="M38 28L33 5l14 10L60 0l13 15L87 5l-5 23Q60 21 38 28z" fill="#dccb8a" stroke="#a89c70" strokeWidth="2.500" strokeLinejoin="round" /><circle cx="60" cy="18" r="3.500" fill="#d58198" /></>
  return null
}

function Outfit({ id, clip }: { id?: string; clip: string }) {
  if (!id) return null
  const body = id === 'jersey' ? <><rect x="28" y="70" width="64" height="50" fill="#91834a" /><rect x="28" y="96" width="64" height="9" fill="#fff" /><path d="M60 74v46" stroke="#503429" strokeWidth="2" /></>
    : id === 'singlet' ? <><rect x="28" y="70" width="64" height="50" fill="#515335" /><rect x="46" y="94" width="28" height="19" rx="3" fill="#fff" /><path d="M53 99h6l-6 9h6M64 99h5l-5 9h5" fill="none" stroke={DARK} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></>
      : id === 'pajama' ? <><rect x="28" y="70" width="64" height="70" fill="#f9e3e8" />{[36, 46, 56, 66, 76, 86].map((x) => <path key={x} d={`M${x} 70v70`} stroke="#d58198" strokeWidth="3" />)}<circle cx="60" cy="98" r="2.500" fill={DARK} /><circle cx="60" cy="111" r="2.500" fill={DARK} /></>
        : <><rect x="28" y="70" width="64" height="70" fill="#fff" /><path d="M46 74l14 26 14-26M60 100v40" fill="none" stroke="#d58198" strokeWidth="6" /><path d="M28 113h64" stroke="#d58198" strokeWidth="7" /></>
  return <g clipPath={`url(#${clip})`}>{body}</g>
}

function Accessory({ id, species }: { id?: string; species: Species }) {
  const [dx, y] = EYES[species]
  if (id === 'goggles') return <><path d={`M30 ${y - 2}Q60 ${y - 9} 90 ${y - 2}`} fill="none" stroke={DARK} strokeWidth="4" />{[60 - dx, 60 + dx].map((x) => <ellipse key={x} cx={x} cy={y} rx="10" ry="8" fill="#f3c6d1" fillOpacity=".75" stroke="#ae5369" strokeWidth="3.500" />)}</>
  if (id === 'shades') return <><path d={`M31 ${y - 5}H89`} stroke={DARK} strokeWidth="4" />{[60 - dx, 60 + dx].map((x) => <path key={x} d={`M${x - 11} ${y - 6}h22v4q-2 10-11 10t-11-10z`} fill={DARK} />)}<path d={`M${56 - dx} ${y - 2}l5-3M${56 + dx} ${y - 2}l5-3`} stroke="#fff" strokeWidth="2" strokeLinecap="round" /></>
  if (id === 'ring') return <g fill="none" strokeWidth="13"><ellipse cx="60" cy="118" rx="36" ry="10" stroke="#fff" /><ellipse cx="60" cy="118" rx="36" ry="10" stroke="#d58198" strokeDasharray="20 18" /></g>
  if (id === 'medal') return <><path d="M47 82l13 22 13-22" fill="none" stroke="#ae5369" strokeWidth="5" /><circle cx="60" cy="110" r="10" fill="#dccb8a" stroke="#a89c70" strokeWidth="3" /></>
  if (id === 'mug') return <><path d="M90 108h16v14q0 5-5 5h-6q-5 0-5-5zM106 112q8 0 7 6t-7 5" fill="#fff" stroke="#ae5369" strokeWidth="3" /><path d="M95 102q-3-4 0-8M102 102q-3-4 0-8" fill="none" stroke="var(--muted)" strokeWidth="2.400" strokeLinecap="round" /></>
  return null
}

export function Character({ who, pose = 'stand', bust, ...svg }: { who: CharacterData; pose?: Pose; bust?: boolean } & Omit<SVGProps<SVGSVGElement>, 'color'>) {
  const id = useId().replace(/[^\w-]/g, '')
  const c = (who.color && COLORS[who.color]) || NATURAL[who.species]
  const arms = pose === 'cheer' ? 'M37 96Q20 86 15 66M83 96Q100 86 105 66' : 'M36 96Q23 106 27 120M84 96Q97 106 93 120'
  return (
    <svg viewBox={bust ? '14 -4 92 100' : '0 -4 120 154'} aria-hidden="true" {...svg}>
      <defs><clipPath id={id}><ellipse cx="60" cy="106" rx="29" ry="31" /></clipPath></defs>
      {!bust && <ellipse cx="60" cy="144" rx="33" ry="5" fill="#000" opacity=".16" />}
      {who.accessory === 'cape' && <path d="M38 80Q12 120 18 140q42-14 84 0Q108 120 82 80z" fill="#ae5369" />}
      {who.species === 'turtle' && <><ellipse cx="60" cy="106" rx="40" ry="37" fill={c[2]} /><ellipse cx="60" cy="106" rx="34" ry="31" fill="none" stroke={c[1]} strokeWidth="2.500" opacity=".45" /></>}
      {who.species === 'cat' && <path d="M84 128q26 4 22-22-1-8-8-7" fill="none" stroke={c[0]} strokeWidth="9" strokeLinecap="round" />}
      {who.species === 'dog' && <path d="M86 122q14-2 15-15" fill="none" stroke={c[2]} strokeWidth="9" strokeLinecap="round" />}
      <ellipse cx="46" cy="136" rx="12" ry="8.500" fill={c[2]} /><ellipse cx="74" cy="136" rx="12" ry="8.500" fill={c[2]} />
      <ellipse cx="60" cy="106" rx="29" ry="31" fill={c[0]} /><ellipse cx="60" cy="112" rx="18" ry="21" fill={c[1]} />
      <Outfit id={who.outfit} clip={id} />
      <path d={arms} fill="none" stroke={c[0]} strokeWidth="13" strokeLinecap="round" />
      {who.accessory === 'cape' && <path d="M40 82q20 12 40 0" fill="none" stroke="#ae5369" strokeWidth="6" strokeLinecap="round" />}
      {['medal', 'ring', 'mug'].includes(who.accessory ?? '') && <Accessory id={who.accessory} species={who.species} />}
      <Head species={who.species} pose={pose} c={c} />
      <Hat id={who.hat} />
      {['goggles', 'shades'].includes(who.accessory ?? '') && <Accessory id={who.accessory} species={who.species} />}
      {pose === 'sleep' && !bust && <path d="M94 26h10l-10 12h10M108 8h8l-8 9h8" fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
