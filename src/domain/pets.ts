import type { Checkpoint, MissionId } from './game'

/** Cada punto de control es un gatito o un perrito que espera en el camino. Se une a la pandilla al llegar. */
export interface Pet { kind: 'cat' | 'dog'; coat: Coat; name: string }
export type Coat = 'cream' | 'ginger' | 'grey' | 'cocoa' | 'white' | 'black'

export const CHECKPOINT_PETS: Record<Checkpoint, Pet> = {
  'swim-25': { kind: 'cat', coat: 'grey', name: 'Sardina' }, 'swim-50': { kind: 'dog', coat: 'cream', name: 'Chapoteo' },
  'swim-75': { kind: 'cat', coat: 'white', name: 'Perla' }, 'swim-100': { kind: 'dog', coat: 'cocoa', name: 'Capitán' },
  'bike-25': { kind: 'dog', coat: 'white', name: 'Pedales' }, 'bike-50': { kind: 'cat', coat: 'cocoa', name: 'Trufa' },
  'bike-75': { kind: 'dog', coat: 'ginger', name: 'Galleta' }, 'bike-100': { kind: 'cat', coat: 'ginger', name: 'Mostaza' },
  'run-25': { kind: 'cat', coat: 'cream', name: 'Hojita' }, 'run-50': { kind: 'dog', coat: 'black', name: 'Trueno' },
  'run-75': { kind: 'cat', coat: 'black', name: 'Mora' }, 'run-100': { kind: 'dog', coat: 'grey', name: 'Musgo' },
}
/** Quien te encarga cada misión. */
export const MISSION_PETS: Record<MissionId, Pet> = {
  swim: { kind: 'cat', coat: 'grey', name: 'Nube' }, bike: { kind: 'dog', coat: 'ginger', name: 'Canela' }, run: { kind: 'dog', coat: 'white', name: 'Copo' },
  rests: { kind: 'cat', coat: 'ginger', name: 'Siesta' }, steady: { kind: 'dog', coat: 'cocoa', name: 'Coco' }, feelings: { kind: 'cat', coat: 'cream', name: 'Mimos' },
  backup: { kind: 'dog', coat: 'black', name: 'Guardián' }, sleep: { kind: 'cat', coat: 'black', name: 'Luna' }, note: { kind: 'cat', coat: 'white', name: 'Tiza' },
}
