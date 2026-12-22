import type { AchievementId, Checkpoint, Game } from './game'
import { totals } from './plan'
import { DISCIPLINES, type Activity, type PerDiscipline } from './types'

/** Lo último que se celebró. Es solo memoria visual: los XP y logros nunca salen de aquí. */
export interface Seen {
  challengeId: string; xp: number; level: number; done: PerDiscipline; fractions: PerDiscipline
  checkpoints: Checkpoint[]; achievements: AchievementId[]; finished: boolean
}
export const snapshot = (challengeId: string, g: Game, activities: Activity[]): Seen => ({
  challengeId, xp: g.xp, level: g.level.level, done: totals(activities), fractions: g.fractions, checkpoints: g.checkpoints,
  achievements: g.achievements.filter((a) => a.unlocked).map((a) => a.id), finished: g.finished,
})

export interface Celebration {
  before: Seen; after: Seen; xp: number; done: PerDiscipline; big: boolean
  levelUp: number | null; checkpoints: Checkpoint[]; achievements: AchievementId[]; finished: boolean
}
/** Diferencia entre lo ya celebrado y lo actual. null si no hay nada nuevo que celebrar. */
export function celebration(before: Seen, after: Seen): Celebration | null {
  if (before.challengeId !== after.challengeId) return null
  const checkpoints = after.checkpoints.filter((c) => !before.checkpoints.includes(c))
  const achievements = after.achievements.filter((a) => !before.achievements.includes(a))
  const levelUp = after.level > before.level ? after.level : null
  const finished = after.finished && !before.finished
  const xp = Math.max(0, after.xp - before.xp)
  const done = { swim: 0, bike: 0, run: 0 }
  for (const d of DISCIPLINES) done[d] = Math.max(0, after.done[d] - before.done[d])
  if (!xp && !checkpoints.length && !achievements.length && !levelUp && !finished) return null
  return { before, after, xp, done, levelUp, checkpoints, achievements, finished, big: finished || !!levelUp || checkpoints.some((c) => c.endsWith('-100')) }
}

export const isSeen = (v: unknown): v is Seen => {
  const s = v as Seen
  return !!s && typeof s === 'object' && typeof s.challengeId === 'string' && typeof s.xp === 'number' && typeof s.level === 'number' &&
    !!s.done && !!s.fractions && Array.isArray(s.checkpoints) && Array.isArray(s.achievements)
}
