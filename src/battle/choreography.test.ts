import { describe, expect, it } from 'vitest'
import { STYLE_IDS } from '../game/enemies.ts'
import { PHASES } from '../game/engine.ts'
import { ITEMS, type ItemId } from '../game/items.ts'
import { ITEM_ICONS } from '../theme.tsx'
import {
  LANE_Y,
  NEXUS,
  ROLES,
  enemyFormation,
  exchanges,
  finalEnd,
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
        squadFormation(id, picks(), 'won'),
        enemyFormation(id, 'teamfight', 'lost'),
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

  it('ends the final fight where the score says it ended', () => {
    expect(finalEnd({ player: 13, enemy: 10 })).toBe('won')
    expect(finalEnd({ player: 9, enemy: 12 })).toBe('lost')
    for (const player of [10, 11, 12, 13, 14]) expect(finalEnd({ player, enemy: 12 })).toBe('contested')

    const near = (formation: Formation, [x]: readonly number[]) =>
      ROLES.every((role) => Math.abs(formation[role][0] - x) < 25)
    for (const style of STYLE_IDS) {
      for (const plan of [picks(), picks('split-push'), picks('teamfight-wombo')]) {
        expect(near(squadFormation('final', plan, 'won'), NEXUS.enemy)).toBe(true)
        expect(near(enemyFormation('final', style, 'lost'), NEXUS.squad)).toBe(true)
        // The losers, and both teams in a close fight, stay where they fought.
        expect(squadFormation('final', plan, 'lost')).toEqual(squadFormation('final', plan))
        expect(enemyFormation('final', style, 'won')).toEqual(enemyFormation('final', style))
        expect(squadFormation('final', plan, 'contested')).toEqual(squadFormation('final', plan))
      }
    }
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
