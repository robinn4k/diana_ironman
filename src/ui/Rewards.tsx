import type { CharacterData, Reward, RewardId } from '../domain/rewards'
import { t } from '../i18n/es'
import { Character } from './Character'

const THEME: Partial<Record<RewardId, string>> = { sand: '#cbbf90', rosa: '#d58198', latte: '#cfa48f' }
export const rewardHow = (r: Reward): string => {
  if ('level' in r.by) return t.rewards.byLevel(r.by.level)
  const [d, p] = r.by.checkpoint.split('-')
  return t.rewards.byCheckpoint(t.adventure.worlds[d as 'swim'], p)
}
export function RewardPreview({ reward, who, size = 72 }: { reward: Reward; who: CharacterData; size?: number }) {
  if (reward.slot === 'theme') return <span className="inline-block rounded-full border-4 border-ink" style={{ width: size * 0.7, height: size * 0.7, background: THEME[reward.id] }} aria-hidden="true" />
  return <Character who={{ species: who.species, name: '', color: who.color, [reward.slot]: reward.id }} width={size} height={size * 1.25} />
}
