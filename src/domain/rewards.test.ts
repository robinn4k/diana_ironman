import { describe, expect, it } from 'vitest'
import { celebration, snapshot } from './celebrate'
import { ALL_CHECKPOINTS, computeGame } from './game'
import { generatePlan } from './plan'
import { REWARDS, wearing } from './rewards'
import { act, challenge } from './testkit'
import type { Activity } from './types'

const c = challenge()
const seen = (a: Activity[]) => snapshot('c1', computeGame({ challenge: c, days: generatePlan(c), activities: a, backups: [], today: '2026-06-01' }), a)

describe('recompensas', () => {
  it('cada punto de control y cada nivel tienen una', () => {
    expect(REWARDS.flatMap((r) => ('checkpoint' in r.by ? [r.by.checkpoint] : [])).sort()).toEqual([...ALL_CHECKPOINTS].sort())
    expect(REWARDS.flatMap((r) => ('level' in r.by ? [r.by.level] : []))).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
  it('no se puede llevar puesto algo bloqueado', () => {
    const me = { species: 'capy' as const, name: 'Bo', hat: 'crown', accessory: 'goggles' }
    expect(wearing(me, { checkpoints: ['swim-50'], level: { level: 1 } })).toMatchObject({ hat: undefined, accessory: 'goggles' })
  })
})
describe('celebraciones', () => {
  it('celebra lo nuevo una vez y calla al borrar', () => {
    const a = [act('2026-06-01', 'run', c.goals.run)]
    const x = celebration(seen([]), seen(a))!
    expect(x).toMatchObject({ xp: 1000, levelUp: 5, big: true, done: { run: c.goals.run } })
    expect(x.checkpoints).toEqual(['run-25', 'run-50', 'run-75', 'run-100'])
    expect(celebration(seen(a), seen(a))).toBeNull()
    expect(celebration(seen(a), seen([]))).toBeNull()
  })
})
