import type { StyleId } from './engine.ts'
import type { Stats } from './items.ts'

export interface EnemyStyle {
  id: StyleId
  name: string
  /** Used mid-sentence in explanation lines, always plural. */
  noun: string
  stats: Stats
  scoutHint: string
  /** Shown once the enemy is revealed. */
  summary: string
}

export const ENEMIES: Record<StyleId, EnemyStyle> = {
  'split-pusher': {
    id: 'split-pusher',
    name: 'Split-pusher',
    noun: 'the split-pushers',
    stats: { P: 8, V: 4, F: 3, S: 5, T: 6 },
    scoutHint: 'They keep one player glued to a side lane and rarely group up.',
    summary: 'Heavy lane pressure, weak in a straight fight.',
  },
  teamfight: {
    id: 'teamfight',
    name: 'Teamfight',
    noun: 'the teamfighters',
    stats: { P: 4, V: 5, F: 8, S: 5, T: 4 },
    scoutHint: 'They group as five early and look for one big fight.',
    summary: 'Huge in a five-on-five, slow on the map.',
  },
  'poke-siege': {
    id: 'poke-siege',
    name: 'Poke-Siege',
    noun: 'the siege squad',
    stats: { P: 6, V: 5, F: 5, S: 8, T: 3 },
    scoutHint: 'They sit at long range, chip towers down and never overcommit.',
    summary: 'Very safe at range, slow to react.',
  },
  'hard-engage': {
    id: 'hard-engage',
    name: 'Hard-engage',
    noun: 'the divers',
    stats: { P: 4, V: 3, F: 7, S: 3, T: 8 },
    scoutHint: 'They dive the moment someone steps too far forward.',
    summary: 'Fast and violent, but fragile and blind.',
  },
}

export const STYLE_IDS = Object.keys(ENEMIES) as StyleId[]

export const TRUTHFUL_SCOUT_CHANCE = 0.7

export interface Matchup {
  style: StyleId
  /** The style the scouting hint describes. Differs from `style` when misleading. */
  hintStyle: StyleId
}

export type Rng = () => number

function shuffle<T>(values: readonly T[], rng: Rng): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Picks a different enemy style for each game, plus what the scout says about it. */
export function createMatch(games: number, rng: Rng = Math.random): Matchup[] {
  return shuffle(STYLE_IDS, rng)
    .slice(0, games)
    .map((style) => {
      if (rng() < TRUTHFUL_SCOUT_CHANCE) return { style, hintStyle: style }
      const others = STYLE_IDS.filter((id) => id !== style)
      return { style, hintStyle: others[Math.floor(rng() * others.length)] }
    })
}
