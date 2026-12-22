import type { Checkpoint } from './game'

export const SPECIES = ['cat', 'dog', 'sloth', 'turtle', 'capy'] as const
export type Species = (typeof SPECIES)[number]
export type Slot = 'color' | 'hat' | 'outfit' | 'accessory' | 'theme'
export const SLOTS: Slot[] = ['color', 'hat', 'outfit', 'accessory', 'theme']
export type RewardId = 'cream' | 'pink' | 'olive' | 'cocoa' | 'swimcap' | 'helmet' | 'headband' | 'crown' | 'pajama' | 'jersey' | 'singlet' | 'robe' |
  'goggles' | 'ring' | 'shades' | 'medal' | 'mug' | 'cape' | 'sand' | 'rosa' | 'latte'
export interface Reward { id: RewardId; slot: Slot; by: { checkpoint: Checkpoint } | { level: number } }

/** Cada punto de control y cada nivel desbloquean algo concreto y conocido: nada de azar. */
export const REWARDS: Reward[] = [
  { id: 'swimcap', slot: 'hat', by: { checkpoint: 'swim-25' } }, { id: 'goggles', slot: 'accessory', by: { checkpoint: 'swim-50' } },
  { id: 'ring', slot: 'accessory', by: { checkpoint: 'swim-75' } }, { id: 'rosa', slot: 'theme', by: { checkpoint: 'swim-100' } },
  { id: 'helmet', slot: 'hat', by: { checkpoint: 'bike-25' } }, { id: 'jersey', slot: 'outfit', by: { checkpoint: 'bike-50' } },
  { id: 'shades', slot: 'accessory', by: { checkpoint: 'bike-75' } }, { id: 'sand', slot: 'theme', by: { checkpoint: 'bike-100' } },
  { id: 'headband', slot: 'hat', by: { checkpoint: 'run-25' } }, { id: 'singlet', slot: 'outfit', by: { checkpoint: 'run-50' } },
  { id: 'medal', slot: 'accessory', by: { checkpoint: 'run-75' } }, { id: 'latte', slot: 'theme', by: { checkpoint: 'run-100' } },
  { id: 'cream', slot: 'color', by: { level: 2 } }, { id: 'pajama', slot: 'outfit', by: { level: 3 } },
  { id: 'pink', slot: 'color', by: { level: 4 } }, { id: 'mug', slot: 'accessory', by: { level: 5 } },
  { id: 'olive', slot: 'color', by: { level: 6 } }, { id: 'robe', slot: 'outfit', by: { level: 7 } },
  { id: 'cocoa', slot: 'color', by: { level: 8 } }, { id: 'cape', slot: 'accessory', by: { level: 9 } },
  { id: 'crown', slot: 'hat', by: { level: 10 } },
]

export interface CharacterData { species: Species; name: string; color?: string; hat?: string; outfit?: string; accessory?: string }
export const DEFAULT_CHARACTER: CharacterData = { species: 'cat', name: '' }

export const isUnlocked = (r: Reward, g: { checkpoints: Checkpoint[]; level: { level: number } }): boolean =>
  'level' in r.by ? g.level.level >= r.by.level : g.checkpoints.includes(r.by.checkpoint)

/** Quita lo que ya no está desbloqueado (por ejemplo, tras borrar una actividad). Lo guardado no se pierde. */
export function wearing(c: CharacterData, g: { checkpoints: Checkpoint[]; level: { level: number } } | null): CharacterData {
  const ok = (slot: Slot, id?: string) => {
    const r = REWARDS.find((x) => x.slot === slot && x.id === id)
    return r && (!g || isUnlocked(r, g)) ? r.id : undefined
  }
  return { species: SPECIES.includes(c.species) ? c.species : 'cat', name: typeof c.name === 'string' ? c.name : '',
    color: ok('color', c.color), hat: ok('hat', c.hat), outfit: ok('outfit', c.outfit), accessory: ok('accessory', c.accessory) }
}
