import type { ItemId, Stats } from './items.ts'
import type { PhaseId, StyleId } from './engine.ts'

export type SetId =
  | 'dragon-prep'
  | 'baron-night'
  | 'one-three-one'
  | 'siege-slowly'
  | 'hyper-carry'
  | 'roam-tempo'

export interface PresetSet {
  id: SetId
  name: string
  items: readonly ItemId[]
  bonusLabel: string
  /** Added to the squad's stats in every phase. */
  stats?: Partial<Stats>
  /** Flat bonus in one phase, optionally only against one enemy style. */
  phaseBonus?: { phase: PhaseId; value: number; style?: StyleId }
}

export const SETS: readonly PresetSet[] = [
  {
    id: 'dragon-prep',
    name: 'Dragon Prep',
    items: ['slow-push', 'ward-early', 'control-ward', 'recall-reset'],
    bonusLabel: '+3 in the Dragon phase',
    phaseBonus: { phase: 'dragon', value: 3 },
  },
  {
    id: 'baron-night',
    name: 'Baron Night',
    items: ['push-mid', 'sweep-fog', 'baron-roles', 'control-ward'],
    bonusLabel: '+3 in the Baron phase',
    phaseBonus: { phase: 'baron', value: 3 },
  },
  {
    id: 'one-three-one',
    name: '1-3-1 Pressure',
    items: ['split-push', 'fast-push', 'teleport-join'],
    bonusLabel: 'Pressure +2, and +2 vs Teamfight',
    stats: { P: 2 },
    phaseBonus: { phase: 'final', value: 2, style: 'teamfight' },
  },
  {
    id: 'siege-slowly',
    name: 'Siege Slowly',
    items: ['siege', 'poke', 'dont-flip'],
    bonusLabel: 'Safety +2, Pressure +1',
    stats: { S: 2, P: 1 },
  },
  {
    id: 'hyper-carry',
    name: 'Hyper-carry',
    items: ['protect-carry', 'baron-roles', 'slow-push'],
    bonusLabel: 'Fight +3',
    stats: { F: 3 },
  },
  {
    id: 'roam-tempo',
    name: 'Roam Tempo',
    items: ['slow-push', 'roam', 'hard-engage'],
    bonusLabel: 'Tempo +3, Pressure +1',
    stats: { T: 3, P: 1 },
  },
]

export function activeSets(picks: ReadonlySet<ItemId>): PresetSet[] {
  return SETS.filter((set) => set.items.every((id) => picks.has(id)))
}
