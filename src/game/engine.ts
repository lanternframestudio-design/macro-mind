import { ENEMIES, type Rng } from './enemies.ts'
import { ITEMS, STATS, getItem, type Item, type ItemId, type Stat, type Stats } from './items.ts'
import { activeSets, type PresetSet } from './sets.ts'
import { explainPhase } from './explain.ts'
import { PHASE_POINTS } from './scoring.ts'

export type StyleId = 'split-pusher' | 'teamfight' | 'poke-siege' | 'hard-engage'
export type PhaseId = 'early' | 'dragon' | 'baron' | 'final'
export type Outcome = 'WIN' | 'DRAW' | 'LOSE'
export type Picks = ReadonlySet<ItemId>

export const PHASES: readonly { id: PhaseId; name: string; stats: readonly Stat[] }[] = [
  { id: 'early', name: 'Early / Herald', stats: ['P', 'T'] },
  { id: 'dragon', name: 'Dragon', stats: ['V', 'P', 'T'] },
  { id: 'baron', name: 'Baron', stats: ['V', 'S', 'F'] },
  { id: 'final', name: 'Final Fight', stats: ['F', 'S'] },
]

export const PHASE_STATS = Object.fromEntries(
  PHASES.map((phase) => [phase.id, phase.stats]),
) as Record<PhaseId, readonly Stat[]>

/**
 * What the five players bring before any strategy item. Items alone add up to far
 * less than the enemy stat lines, so without this the player could never compete.
 * Tuned so the default setup wins a bit over half its games and a good read nearly all.
 */
export const SQUAD_BASE: Stats = { P: 3, V: 2, F: 3, S: 3, T: 3 }

export type RuleId =
  | 'herald-control'
  | 'recall-dragon'
  | 'missing-prereqs'
  | 'siege-after-baron'
  | 'wombo-vs-split'
  | 'protect-vs-split'
  | 'split-vs-split'
  | 'deny-vs-split'
  | 'split-vs-teamfight'
  | 'poke-vs-teamfight'
  | 'engage-vs-teamfight'
  | 'engage-vs-siege'
  | 'wombo-vs-siege'
  | 'poke-vs-siege'
  | 'poke-vs-engage'
  | 'protect-vs-engage'
  | 'wards-vs-engage'
  | 'roam-vs-engage'

export interface RuleEffect {
  rule: RuleId
  value: number
}

export interface PhaseContext {
  phase: PhaseId
  style: StyleId
  /** Whether the player won the Baron phase. Only matters in the Final Fight. */
  baronWon: boolean
}

export interface BaronPrereqs {
  mid: boolean
  sides: boolean
  jungler: boolean
}

export function baronPrereqs(picks: Picks): BaronPrereqs {
  return {
    mid: picks.has('push-mid'),
    sides: picks.has('side-waves'),
    jungler: picks.has('deny-jungler') || picks.has('track-jungler'),
  }
}

/** Every flat rule that applies in this phase, outside of item stats and set bonuses. */
export function ruleEffects(picks: Picks, { phase, style, baronWon }: PhaseContext): RuleEffect[] {
  const effects: RuleEffect[] = []
  const add = (applies: boolean, rule: RuleId, value: number) => {
    if (applies) effects.push({ rule, value })
  }

  switch (phase) {
    case 'early':
      add(picks.has('herald-control'), 'herald-control', 2)
      break
    case 'dragon':
      add(picks.has('recall-reset'), 'recall-dragon', 1)
      break
    case 'baron': {
      const missing = Object.values(baronPrereqs(picks)).filter((met) => !met).length
      add(missing > 0, 'missing-prereqs', -2 * missing)
      break
    }
    case 'final':
      add(picks.has('siege-after-baron') && baronWon, 'siege-after-baron', 2)
      counterRules(picks, style, add)
      break
  }
  return effects
}

function counterRules(
  picks: Picks,
  style: StyleId,
  add: (applies: boolean, rule: RuleId, value: number) => void,
) {
  switch (style) {
    case 'split-pusher': {
      const canAnswer =
        picks.has('teleport-defend') || picks.has('track-jungler') || picks.has('teleport-join')
      add(picks.has('teamfight-wombo') && !canAnswer, 'wombo-vs-split', -3)
      add(picks.has('protect-carry') && !canAnswer, 'protect-vs-split', -3)
      add(picks.has('split-push'), 'split-vs-split', 2)
      add(picks.has('deny-jungler'), 'deny-vs-split', 1)
      break
    }
    case 'teamfight':
      add(picks.has('split-push'), 'split-vs-teamfight', 3)
      add(picks.has('poke'), 'poke-vs-teamfight', 2)
      add(picks.has('hard-engage') && !picks.has('control-ward'), 'engage-vs-teamfight', -2)
      break
    case 'poke-siege':
      add(picks.has('hard-engage'), 'engage-vs-siege', 3)
      add(picks.has('teamfight-wombo'), 'wombo-vs-siege', 1)
      add(picks.has('poke'), 'poke-vs-siege', -1)
      break
    case 'hard-engage':
      add(picks.has('poke'), 'poke-vs-engage', 2)
      add(picks.has('protect-carry'), 'protect-vs-engage', 2)
      add(picks.has('ward-early') || picks.has('control-ward'), 'wards-vs-engage', 1)
      add(picks.has('roam'), 'roam-vs-engage', -1)
      break
  }
}

export function setBonus(set: PresetSet, { phase, style }: PhaseContext): number {
  let bonus = 0
  for (const stat of PHASE_STATS[phase]) bonus += set.stats?.[stat] ?? 0
  const flat = set.phaseBonus
  if (flat && flat.phase === phase && (!flat.style || flat.style === style)) bonus += flat.value
  return bonus
}

/** Squad stats as shown in the draft room: base, items and set stat bonuses. */
export function squadStats(picks: Picks): Stats {
  const stats = { ...SQUAD_BASE }
  const sources = [...[...picks].map((id) => getItem(id).stats), ...activeSets(picks).map((s) => s.stats)]
  for (const source of sources) {
    for (const stat of STATS) stats[stat] += source?.[stat] ?? 0
  }
  return stats
}

/** The player's phase total before set bonuses. */
export function totalWithoutSets(picks: Picks, context: PhaseContext): number {
  let total = 0
  for (const stat of PHASE_STATS[context.phase]) {
    total += SQUAD_BASE[stat]
    for (const id of picks) total += getItem(id).stats[stat] ?? 0
  }
  for (const effect of ruleEffects(picks, context)) total += effect.value
  return total
}

export function playerTotal(picks: Picks, context: PhaseContext): number {
  let total = totalWithoutSets(picks, context)
  for (const set of activeSets(picks)) total += setBonus(set, context)
  return total
}

export function enemyTotal(style: StyleId, phase: PhaseId): number {
  return PHASE_STATS[phase].reduce((sum, stat) => sum + ENEMIES[style].stats[stat], 0)
}

export function judge(margin: number): Outcome {
  if (margin >= 2) return 'WIN'
  if (margin <= -2) return 'LOSE'
  return 'DRAW'
}

export interface PhaseScore {
  phase: PhaseId
  player: number
  enemy: number
  outcome: Outcome
  /** "Don't flip Baron" turned a losing Baron into a draw. */
  refusedFlip: boolean
}

export interface PhaseResult extends PhaseScore {
  explanation: string
}

/** One enemy noise roll (-1, 0 or +1) per phase. */
export type Noise = Record<PhaseId, number>

export function rollNoise(rng: Rng = Math.random): Noise {
  const roll = () => Math.floor(rng() * 3) - 1
  return { early: roll(), dragon: roll(), baron: roll(), final: roll() }
}

export function scorePhases(picks: Picks, style: StyleId, noise: Noise): PhaseScore[] {
  let baronWon = false
  return PHASES.map(({ id: phase }) => {
    const player = playerTotal(picks, { phase, style, baronWon })
    const enemy = enemyTotal(style, phase) + noise[phase]
    let outcome = judge(player - enemy)
    const refusedFlip = phase === 'baron' && outcome === 'LOSE' && picks.has('dont-flip')
    if (refusedFlip) outcome = 'DRAW'
    if (phase === 'baron') baronWon = outcome === 'WIN'
    return { phase, player, enemy, outcome, refusedFlip }
  })
}

export interface CoachTip {
  item: Item
  text: string
}

export interface GameResult {
  style: StyleId
  picks: ItemId[]
  phases: PhaseResult[]
  sets: PresetSet[]
  outcome: Outcome
  tip: CoachTip
}

/** More phases won than lost. If level, the Final Fight decides. */
export function gameOutcome(phases: readonly PhaseScore[]): Outcome {
  const count = (outcome: Outcome) => phases.filter((p) => p.outcome === outcome).length
  const lead = count('WIN') - count('LOSE')
  if (lead !== 0) return lead > 0 ? 'WIN' : 'LOSE'
  return phases[phases.length - 1].outcome
}

const OUTCOME_WORDS: Record<Outcome, string> = { WIN: 'a win', DRAW: 'a draw', LOSE: 'a loss' }

/**
 * Replays the same game once per unpicked item (ignoring budget) and names the one
 * that gains the most phase points, using total margin gained as the tie-break.
 */
export function coachTip(picks: Picks, style: StyleId, noise: Noise): CoachTip {
  const before = scorePhases(picks, style, noise)
  let best: { item: Item; points: number; margin: number; after: PhaseScore[] } | null = null

  for (const item of ITEMS) {
    if (picks.has(item.id)) continue
    const after = scorePhases(new Set([...picks, item.id]), style, noise)
    let points = 0
    let margin = 0
    after.forEach((phase, i) => {
      points += PHASE_POINTS[phase.outcome] - PHASE_POINTS[before[i].outcome]
      margin += phase.player - before[i].player
    })
    if (!best || points > best.points || (points === best.points && margin > best.margin)) {
      best = { item, points, margin, after }
    }
  }

  const { item, points, after } = best!
  const name = `${item.name} (cost ${item.cost})`
  const flipped = after.findIndex(
    (phase, i) => PHASE_POINTS[phase.outcome] > PHASE_POINTS[before[i].outcome],
  )
  if (points <= 0 || flipped === -1) {
    return { item, text: `${name} was the strongest item you left behind, but it would not have changed a phase.` }
  }
  const phaseName = PHASES[flipped].name
  const from = OUTCOME_WORDS[before[flipped].outcome]
  const to = OUTCOME_WORDS[after[flipped].outcome]
  return { item, text: `${name} would have turned ${phaseName} from ${from} into ${to}.` }
}

export function playGame(
  picks: readonly ItemId[],
  style: StyleId,
  noise: Noise = rollNoise(),
): GameResult {
  const pickSet = new Set(picks)
  const scores = scorePhases(pickSet, style, noise)
  const baronWon = scores.some((s) => s.phase === 'baron' && s.outcome === 'WIN')
  return {
    style,
    picks: [...picks],
    phases: scores.map((score) => ({
      ...score,
      explanation: explainPhase(pickSet, { phase: score.phase, style, baronWon }, score),
    })),
    sets: activeSets(pickSet),
    outcome: gameOutcome(scores),
    tip: coachTip(pickSet, style, noise),
  }
}
