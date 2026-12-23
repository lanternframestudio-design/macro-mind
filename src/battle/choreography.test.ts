import { describe, expect, it } from 'vitest'
import { STYLE_IDS } from '../game/enemies.ts'
import { PHASES } from '../game/engine.ts'
import { ITEMS, type ItemId } from '../game/items.ts'
import { ITEM_ICONS } from '../theme.tsx'
import {
  LANE_Y,
  ROLES,
  enemyFormation,
  exchanges,
  hasVision,
  squadFormation,
  teleporter,
  wards,
  type Formation,
} from './choreography.ts'

const picks = (...ids: ItemId[]) => new Set(ids)
const spread = (formation: Formation) => {
  const xs = ROLES.map((role) => formation[role][0])
  return Math.max(...xs) - Math.min(...xs)
}

describe('battle staging', () => {
  it('keeps every token on the map for every plan and enemy', () => {
    for (const { id } of PHASES) {
      const plans = [picks(), ...ITEMS.map((item) => picks(item.id)), new Set(ITEMS.map((i) => i.id))]
      const formations = [
        ...plans.map((plan) => squadFormation(id, plan)),
        ...STYLE_IDS.map((style) => enemyFormation(id, style)),
      ]
      for (const point of [...formations.flatMap((f) => ROLES.map((r) => f[r])), ...plans.flatMap((p) => wards(id, p))]) {
        for (const value of point) {
          expect(value).toBeGreaterThanOrEqual(4)
          expect(value).toBeLessThanOrEqual(96)
        }
      }
    }
  })

  it('shows what the picked items do', () => {
    // Split push: one player deep on a side lane, everyone else elsewhere.
    const split = squadFormation('dragon', picks('split-push'))
    expect(split.T[1]).toBe(LANE_Y.top)
    expect(split.T[0]).toBeGreaterThan(60)
    // Teamfight: a tighter group.
    expect(spread(squadFormation('final', picks('teamfight-wombo')))).toBeLessThan(
      spread(squadFormation('final', picks())),
    )
    // Roam: mid crosses the river, which runs around x = 50.
    expect(squadFormation('early', picks('roam')).M[0]).toBeGreaterThan(50)
    expect(teleporter('dragon', picks('teleport-join'))).toBe('T')
    expect(teleporter('early', picks('teleport-join'))).toBeNull()
    expect(wards('baron', picks('ward-early', 'control-ward'))).toHaveLength(2)
    expect(hasVision(picks('poke'))).toBe(false)
  })

  it('splits totals into damage numbers that add up', () => {
    const squad = squadFormation('final', picks())
    const enemy = enemyFormation('final', 'teamfight')
    for (const [player, foe] of [[14, 12], [3, 19], [0, 8], [21, 11]]) {
      const hits = exchanges(squad, enemy, { player, enemy: foe })
      expect(hits.reduce((sum, h) => sum + h.dealt.damage, 0)).toBe(player)
      expect(hits.reduce((sum, h) => sum + h.taken.damage, 0)).toBe(foe)
      expect(hits.at(-1)).toMatchObject({ player, enemy: foe })
      for (const h of hits) expect(Math.min(h.dealt.damage, h.taken.damage)).toBeGreaterThanOrEqual(0)
    }
  })
})

it('gives every item its own icon', () => {
  expect(new Set(ITEMS.map((item) => ITEM_ICONS[item.id])).size).toBe(25)
})
