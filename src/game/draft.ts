import { BUDGET, getItem, totalCost, type ItemId } from './items.ts'
import type { PresetSet } from './sets.ts'

export function canAfford(picks: readonly ItemId[], id: ItemId): boolean {
  return totalCost(picks) + getItem(id).cost <= BUDGET
}

/** Adds a set on top of the current picks. This is the one way to end up over budget. */
export function loadSet(picks: readonly ItemId[], set: PresetSet): ItemId[] {
  return [...picks.filter((id) => !set.items.includes(id)), ...set.items]
}

/** Drops the oldest picks until the setup is legal, so the set loaded last survives. */
export function trimToBudget(picks: readonly ItemId[]): { kept: ItemId[]; dropped: ItemId[] } {
  let start = 0
  while (totalCost(picks.slice(start)) > BUDGET) start++
  return { kept: picks.slice(start), dropped: picks.slice(0, start) }
}
