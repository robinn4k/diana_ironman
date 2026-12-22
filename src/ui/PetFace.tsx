import type { SVGProps } from 'react'
import type { Coat, Pet } from '../domain/pets'

/** [pelo, claro, oscuro] */
export const COATS: Record<Coat, [string, string, string]> = {
  cream: ['#ecd3b4', '#fff6ea', '#b98f69'], ginger: ['#d99a5e', '#fbe6cb', '#a5622f'], grey: ['#b3a7a5', '#efe8e6', '#7a6b69'],
  cocoa: ['#8a5b45', '#e5c6ae', '#503429'], white: ['#fbf5f0', '#ffffff', '#d9b9ad'], black: ['#5b4640', '#cdb6ab', '#33211a'],
}
const NOSE = '#ae5369'
export type Mood = 'sleep' | 'awake' | 'happy'

function Eyes({ mood, dark }: { mood: Mood; dark: string }) {
  if (mood !== 'awake') return <path d={mood === 'sleep' ? 'M17 34q4 4 8 0M39 34q4 4 8 0' : 'M17 35q4-6 8 0M39 35q4-6 8 0'} fill="none" stroke={dark} strokeWidth="2.600" strokeLinecap="round" />
  return <>{[21, 43].map((x) => <g key={x}><circle cx={x} cy="33" r="4" fill={dark} /><circle cx={x + 1.300} cy="31.600" r="1.400" fill="#fff" /></g>)}</>
}

/** Cara de gatito o perrito: 64 × 64. Dormido hasta que llegas, contento cuando se une. */
export function PetFace({ pet, mood, size = 48, ...svg }: { pet: Pet; mood: Mood; size?: number } & Omit<SVGProps<SVGSVGElement>, 'color'>) {
  const [fur, light, dark] = COATS[pet.coat]
  const eye = pet.coat === 'black' ? '#1f130e' : '#3a241b'
  const smile = mood === 'happy'
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" {...svg}>
      {pet.kind === 'cat' ? <>
        <path d="M10 28L9 7q0-3 3-1.500L27 14zM54 28l1-21q0-3-3-1.500L37 14z" fill={fur} stroke={dark} strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 20l-.5-8 7 4zM50 20l.5-8-7 4z" fill="#d58198" />
        <ellipse cx="32" cy="36" rx="25" ry="22" fill={fur} stroke={dark} strokeWidth="2" />
        <path d="M32 16v8M25 17l1.500 6M39 17l-1.500 6" stroke={dark} strokeWidth="3" strokeLinecap="round" opacity=".55" />
        <ellipse cx="32" cy="45" rx="12" ry="8.500" fill={light} />
        <path d="M3 38l10 2M3 46l10-1M61 38l-10 2M61 46l-10-1" stroke={dark} strokeWidth="1.600" strokeLinecap="round" />
        <path d="M29 40.500h6l-3 3.500z" fill={NOSE} stroke={NOSE} strokeWidth="1.500" strokeLinejoin="round" />
        <path d="M32 44v1.500q-1 4-5 2.500M32 45.500q1 4 5 2.500" fill="none" stroke={eye} strokeWidth="1.900" strokeLinecap="round" />
      </> : <>
        <ellipse cx="32" cy="35" rx="23" ry="23" fill={fur} stroke={dark} strokeWidth="2" />
        <path d="M14 17Q2 14 3 32q1 14 9 12 5-2 6-22zM50 17q12-3 11 15-1 14-9 12-5-2-6-22z" fill={dark} stroke={dark} strokeWidth="2" strokeLinejoin="round" />
        <path d="M32 13q-6 10-3 20h6q3-10-3-20z" fill={light} />
        <ellipse cx="32" cy="45" rx="13" ry="10" fill={light} />
        {smile && <path d="M28 49h8v6q0 4-4 4t-4-4z" fill="#d58198" stroke={NOSE} strokeWidth="1.500" />}
        <ellipse cx="32" cy="40" rx="4.500" ry="3.400" fill={eye} />
        <path d="M32 43v3q-2 4-6 2M32 46q2 4 6 2" fill="none" stroke={eye} strokeWidth="1.900" strokeLinecap="round" />
      </>}
      <Eyes mood={mood} dark={eye} />
      {mood !== 'sleep' && <g fill="#d58198" opacity=".55"><circle cx="15" cy="42" r="3.300" /><circle cx="49" cy="42" r="3.300" /></g>}
    </svg>
  )
}

export const Paw = ({ size = 24, ...svg }: { size?: number } & SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...svg}>
    <path d="M12 11.500c3 0 6 4 6 6.800 0 2-1.500 2.700-3 2.700-1.200 0-1.800-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-.7-3-2.700 0-2.800 3-6.800 6-6.800Z" />
    <ellipse cx="4.500" cy="11" rx="2" ry="2.700" /><ellipse cx="9" cy="6" rx="2.100" ry="3" /><ellipse cx="15" cy="6" rx="2.100" ry="3" /><ellipse cx="19.500" cy="11" rx="2" ry="2.700" />
  </svg>)
