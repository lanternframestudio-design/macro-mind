import type { GameResult, Outcome } from './engine.ts'
import { BUDGET, totalCost } from './items.ts'

export const GAMES_PER_MATCH = 3

export const PHASE_POINTS: Record<Outcome, number> = { WIN: 100, DRAW: 40, LOSE: 0 }
export const SET_POINTS = 50
export const FULL_BUDGET_POINTS = 20
export const STREAK_MULTIPLIER = 1.2

export interface GameScore {
  phases: number
  sets: number
  budget: number
  /** 1 for the first win or any game not won, then x1.2 for each further win in a row. */
  multiplier: number
  total: number
}

export function scoreGame(game: GameResult, winsBefore: number): GameScore {
  const phases = game.phases.reduce((sum, phase) => sum + PHASE_POINTS[phase.outcome], 0)
  const sets = game.sets.length * SET_POINTS
  const budget = totalCost(game.picks) === BUDGET ? FULL_BUDGET_POINTS : 0
  const multiplier = game.outcome === 'WIN' ? STREAK_MULTIPLIER ** winsBefore : 1
  return { phases, sets, budget, multiplier, total: Math.round((phases + sets + budget) * multiplier) }
}

export function scoreMatch(games: readonly GameResult[]): { games: GameScore[]; total: number } {
  let streak = 0
  const scores = games.map((game) => {
    const score = scoreGame(game, streak)
    streak = game.outcome === 'WIN' ? streak + 1 : 0
    return score
  })
  return { games: scores, total: scores.reduce((sum, score) => sum + score.total, 0) }
}

export interface Rank {
  title: string
  min: number
}

/** Ordered from lowest to highest. */
export const RANKS: readonly Rank[] = [
  { title: 'Bronze Shotcaller', min: 0 },
  { title: 'Silver Strategist', min: 700 },
  { title: 'Gold Macro Mind', min: 1050 },
  { title: 'Cloud9 Head Coach', min: 1400 },
]

export function rankFor(total: number): Rank {
  return RANKS.findLast((rank) => total >= rank.min) ?? RANKS[0]
}

export function nextRank(total: number): Rank | undefined {
  return RANKS.find((rank) => rank.min > total)
}
