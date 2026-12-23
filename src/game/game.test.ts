import { describe, expect, it } from 'vitest'
import { loadSet, trimToBudget } from './draft.ts'
import { ENEMIES, STYLE_IDS, createMatch } from './enemies.ts'
import {
  PHASES,
  enemyTotal,
  gameOutcome,
  judge,
  playGame,
  playerTotal,
  ruleEffects,
  scorePhases,
  squadStats,
  type Noise,
  type PhaseId,
  type StyleId,
} from './engine.ts'
import { BUDGET, ITEMS, totalCost, type ItemId } from './items.ts'
import { rankFor, scoreMatch } from './scoring.ts'
import { SETS, activeSets } from './sets.ts'

/** A plain setup that spends the whole budget. */
const FULL_SETUP: ItemId[] = [
  'teamfight-wombo',
  'slow-push',
  'ward-early',
  'control-ward',
  'push-mid',
  'baron-roles',
]

const QUIET: Noise = { early: 0, dragon: 0, baron: 0, final: 0 }

/** Small seeded generator so every run checks the same games. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function total(items: ItemId[], phase: PhaseId, style: StyleId, baronWon = false) {
  return playerTotal(new Set(items), { phase, style, baronWon })
}

/** What an item adds in a phase, compared with not having it. */
function gain(item: ItemId, others: ItemId[], phase: PhaseId, style: StyleId, baronWon = false) {
  return total([...others, item], phase, style, baronWon) - total(others, phase, style, baronWon)
}

function randomPicks(rng: () => number): ItemId[] {
  const picks: ItemId[] = []
  for (const item of [...ITEMS].sort(() => rng() - 0.5)) {
    if (rng() < 0.8 && totalCost(picks) + item.cost <= BUDGET) picks.push(item.id)
  }
  return picks
}

describe('items and sets', () => {
  it('has 25 different items', () => {
    expect(ITEMS).toHaveLength(25)
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(25)
  })

  it('activates a set only when every item is picked', () => {
    for (const set of SETS) {
      expect(activeSets(new Set(set.items)).map((s) => s.id)).toContain(set.id)
      expect(activeSets(new Set(set.items.slice(1))).map((s) => s.id)).not.toContain(set.id)
    }
  })

  it('applies set stat bonuses to the squad', () => {
    const items: ItemId[] = ['slow-push', 'roam', 'hard-engage']
    // Base 3, items 1 + 2 + 2, set +3. Pressure: base 3, items 2 + 1, set +1.
    expect(squadStats(new Set(items))).toMatchObject({ T: 11, P: 7 })
  })
})

describe('drafting', () => {
  it('can go over budget by loading a set, and trims the oldest picks on timeout', () => {
    const dragonPrep = SETS.find((s) => s.id === 'dragon-prep')!
    const loaded = loadSet(FULL_SETUP, dragonPrep)
    expect(totalCost(loaded)).toBe(11)
    const { kept, dropped } = trimToBudget(loaded)
    expect(dropped).toEqual(['teamfight-wombo'])
    expect(activeSets(new Set(kept)).map((s) => s.id)).toEqual(['dragon-prep'])
  })

  it('keeps the last loaded set intact whatever was picked before', () => {
    const everything = ITEMS.map((i) => i.id)
    for (const set of SETS) {
      const { kept } = trimToBudget(loadSet(everything, set))
      expect(totalCost(kept)).toBeLessThanOrEqual(BUDGET)
      expect(kept).toEqual(expect.arrayContaining([...set.items]))
    }
  })
})

describe('phase rules', () => {
  it('judges margins', () => {
    expect([2, 1, 0, -1, -2].map(judge)).toEqual(['WIN', 'DRAW', 'DRAW', 'DRAW', 'LOSE'])
  })

  it('adds up enemy totals from the stat lines', () => {
    expect(enemyTotal('split-pusher', 'early')).toBe(14)
    expect(enemyTotal('teamfight', 'dragon')).toBe(13)
    expect(enemyTotal('poke-siege', 'baron')).toBe(18)
    expect(enemyTotal('hard-engage', 'final')).toBe(10)
  })

  it('applies phase bonuses', () => {
    expect(gain('herald-control', [], 'early', 'teamfight')).toBe(5)
    expect(gain('recall-reset', [], 'dragon', 'teamfight')).toBe(1)
    // Vision 1 plus the Dragon Prep bonus.
    expect(
      gain('control-ward', ['slow-push', 'ward-early', 'recall-reset'], 'dragon', 'teamfight'),
    ).toBe(4)
    // Vision 1, Safety 1 plus the Baron Night bonus.
    expect(
      gain('control-ward', ['push-mid', 'sweep-fog', 'baron-roles'], 'baron', 'teamfight'),
    ).toBe(5)
  })

  it('charges 2 for each missing Baron prerequisite', () => {
    const penalty = (items: ItemId[]) =>
      ruleEffects(new Set(items), { phase: 'baron', style: 'teamfight', baronWon: false })
    expect(penalty([])).toEqual([{ rule: 'missing-prereqs', value: -6 }])
    expect(penalty(['push-mid', 'deny-jungler'])).toEqual([{ rule: 'missing-prereqs', value: -2 }])
    expect(penalty(['push-mid', 'side-waves', 'track-jungler'])).toEqual([])
  })

  it("softens a lost Baron to a draw with Don't flip Baron", () => {
    const baron = (items: ItemId[]) => scorePhases(new Set(items), 'teamfight', QUIET)[2]
    expect(baron([])).toMatchObject({ outcome: 'LOSE', refusedFlip: false })
    expect(baron(['dont-flip'])).toMatchObject({ outcome: 'DRAW', refusedFlip: true })
  })

  it('pays Siege after Baron only when Baron was won', () => {
    expect(gain('siege-after-baron', [], 'final', 'teamfight', false)).toBe(1)
    expect(gain('siege-after-baron', [], 'final', 'teamfight', true)).toBe(3)
  })
})

describe('counter rules in the Final Fight', () => {
  // Each value is the item's own Fight + Safety plus its counter bonus.
  it('vs Split-pusher', () => {
    expect(gain('teamfight-wombo', [], 'final', 'split-pusher')).toBe(2 - 3)
    expect(gain('protect-carry', [], 'final', 'split-pusher')).toBe(3 - 3)
    for (const answer of ['teleport-defend', 'track-jungler', 'teleport-join'] as const) {
      expect(gain('teamfight-wombo', [answer], 'final', 'split-pusher')).toBe(2)
      expect(gain('protect-carry', [answer], 'final', 'split-pusher')).toBe(3)
    }
    expect(gain('split-push', [], 'final', 'split-pusher')).toBe(-1 + 2)
    expect(gain('deny-jungler', [], 'final', 'split-pusher')).toBe(-1 + 1)
  })

  it('vs Teamfight', () => {
    expect(gain('split-push', [], 'final', 'teamfight')).toBe(-1 + 3)
    expect(gain('poke', [], 'final', 'teamfight')).toBe(3 + 2)
    expect(gain('hard-engage', [], 'final', 'teamfight')).toBe(0 - 2)
    expect(gain('hard-engage', ['control-ward'], 'final', 'teamfight')).toBe(0)
    // Completing 1-3-1 Pressure: Teleport join gives Fight 1 plus the set's +2.
    expect(gain('teleport-join', ['split-push', 'fast-push'], 'final', 'teamfight')).toBe(1 + 2)
    expect(gain('teleport-join', ['split-push', 'fast-push'], 'final', 'poke-siege')).toBe(1)
  })

  it('vs Poke-Siege', () => {
    expect(gain('hard-engage', [], 'final', 'poke-siege')).toBe(0 + 3)
    expect(gain('teamfight-wombo', [], 'final', 'poke-siege')).toBe(2 + 1)
    expect(gain('poke', [], 'final', 'poke-siege')).toBe(3 - 1)
  })

  it('vs Hard-engage', () => {
    expect(gain('poke', [], 'final', 'hard-engage')).toBe(3 + 2)
    expect(gain('protect-carry', [], 'final', 'hard-engage')).toBe(3 + 2)
    expect(gain('ward-early', [], 'final', 'hard-engage')).toBe(1)
    expect(gain('control-ward', [], 'final', 'hard-engage')).toBe(1 + 1)
    // The ward bonus is paid once, not per ward item.
    expect(gain('ward-early', ['control-ward'], 'final', 'hard-engage')).toBe(0)
    expect(gain('roam', [], 'final', 'hard-engage')).toBe(-1 - 1)
  })
})

describe('explanations and tips', () => {
  const phaseIndex = (id: PhaseId) => PHASES.findIndex((p) => p.id === id)
  const explain = (items: ItemId[], style: StyleId, phase: PhaseId) =>
    playGame(items, style, QUIET).phases[phaseIndex(phase)]

  it('always gives one sentence under 20 words, and a tip the player did not pick', () => {
    const rng = seeded(7)
    const seen = new Set<string>()
    for (let i = 0; i < 6000; i++) {
      const picks = i === 0 ? [] : randomPicks(rng)
      const style = STYLE_IDS[i % STYLE_IDS.length]
      const roll = () => Math.floor(rng() * 3) - 1
      const game = playGame(picks, style, {
        early: roll(),
        dragon: roll(),
        baron: roll(),
        final: roll(),
      })
      for (const { explanation } of game.phases) seen.add(explanation)
      expect(picks).not.toContain(game.tip.item.id)
      expect(game.tip.text).toContain(game.tip.item.name)
    }
    expect(seen.size).toBeGreaterThan(80)
    for (const line of seen) {
      expect(line.split(/\s+/).length, line).toBeLessThan(20)
      expect(line, line).toMatch(/^[A-Z][^.!?]*\.$/)
    }
  })

  it('names the real cause', () => {
    // Fight 3 + Safety 3, wombo +2, counter -3: 5 against 8.
    expect(explain(['teamfight-wombo'], 'split-pusher', 'final')).toMatchObject({
      outcome: 'LOSE',
      explanation: 'Teamfight comps struggle when the enemy splits the fights up.',
    })
    // Call it out adds 2, which is enough to draw at 7 against 8.
    expect(explain(['teamfight-wombo', 'call-it-out'], 'split-pusher', 'final')).toMatchObject({
      outcome: 'DRAW',
      explanation:
        'Split pushers kept breaking up your teamfight, but your team still kept the final fight even.',
    })
    expect(explain(['hard-engage'], 'teamfight', 'final').explanation).toMatch(
      /^The teamfighters hit harder/,
    )
    expect(explain(['dont-flip'], 'teamfight', 'baron').explanation).toMatch(/refused the Baron/)
  })

  it('blames missing vision only when no vision item was picked', () => {
    const rng = seeded(11)
    for (let i = 0; i < 3000; i++) {
      const picks = randomPicks(rng)
      const hasVision = ITEMS.some((item) => picks.includes(item.id) && (item.stats.V ?? 0) > 0)
      const game = playGame(picks, STYLE_IDS[i % 4], QUIET)
      for (const { explanation } of game.phases) {
        if (/skipped vision|no vision/.test(explanation)) expect(hasVision).toBe(false)
      }
    }
  })
})

describe('match', () => {
  it('lets the Final Fight decide a level game', () => {
    const game = (outcomes: string) =>
      gameOutcome(
        PHASES.map(({ id }, i) => ({
          phase: id,
          player: 0,
          enemy: 0,
          outcome: ({ W: 'WIN', D: 'DRAW', L: 'LOSE' } as const)[outcomes[i] as 'W' | 'D' | 'L'],
          refusedFlip: false,
        })),
      )
    expect(['WWLD', 'LLDW', 'LWLW', 'WLWL', 'WLDD', 'DDDD'].map(game)).toEqual([
      'WIN',
      'LOSE',
      'WIN',
      'LOSE',
      'DRAW',
      'DRAW',
    ])
  })

  it('uses a different style each game and a truthful scout about 70% of the time', () => {
    const rng = seeded(3)
    let truthful = 0
    const matches = 4000
    for (let i = 0; i < matches; i++) {
      const match = createMatch(3, rng)
      expect(new Set(match.map((m) => m.style)).size).toBe(3)
      truthful += match.filter((m) => m.style === m.hintStyle).length
      for (const m of match) expect(ENEMIES[m.hintStyle]).toBeDefined()
    }
    expect(truthful / (matches * 3)).toBeCloseTo(0.7, 1)
  })

  it('scores phases, sets, full budget and win streaks', () => {
    const game = playGame(FULL_SETUP, 'hard-engage', QUIET)
    const outcome = (o: 'WIN' | 'LOSE') => ({
      ...game,
      outcome: o,
      phases: game.phases.map((p) => ({ ...p, outcome: o })),
    })
    const win = outcome('WIN')
    const loss = outcome('LOSE')
    expect(scoreMatch([win, win, win]).games.map((g) => g.total)).toEqual([420, 504, 605])
    expect(scoreMatch([win, loss, win]).games.map((g) => g.total)).toEqual([420, 20, 420])
    expect(rankFor(0).title).toBe('Bronze Shotcaller')
    expect(rankFor(1400).title).toBe('Cloud9 Head Coach')
  })
})
