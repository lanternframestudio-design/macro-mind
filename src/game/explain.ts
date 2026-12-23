import { ENEMIES } from './enemies.ts'
import {
  PHASE_STATS,
  SQUAD_BASE,
  baronPrereqs,
  ruleEffects,
  setBonus,
  totalWithoutSets,
  type BaronPrereqs,
  type PhaseContext,
  type PhaseId,
  type PhaseScore,
  type Picks,
  type RuleId,
} from './engine.ts'
import { getItem, type ItemId, type Stat } from './items.ts'
import { activeSets, type SetId } from './sets.ts'

/**
 * A positive or negative cause of a phase result. `line` is the finished sentence for a
 * decisive phase; `cause` is the opening clause, reused when the phase ended level.
 */
interface Contributor {
  value: number
  cause: string
  line: string
}

const WIN_TAIL: Record<PhaseId, string> = {
  early: 'and your team took Herald',
  dragon: 'and your team took Dragon',
  baron: 'and your team secured Baron',
  final: 'and your team won the final fight',
}

const LOSE_TAIL: Record<PhaseId, string> = {
  early: 'so Herald went to the enemy',
  dragon: 'so Dragon went to the enemy',
  baron: 'so Baron went to the enemy',
  final: 'so the final fight slipped away',
}

const MATCHED_TAIL: Record<PhaseId, string> = {
  early: 'matched you in the early game',
  dragon: 'matched you at Dragon',
  baron: 'matched you at Baron',
  final: 'matched you in the final fight',
}

const HELD_TAIL: Record<PhaseId, string> = {
  early: 'kept the early game even',
  dragon: 'kept Dragon even',
  baron: 'kept Baron even',
  final: 'kept the final fight even',
}

const ITEM_CAUSE: Record<ItemId, string> = {
  'split-push': 'Your split push pulled enemies away',
  'teamfight-wombo': 'Your ability combo landed on the whole enemy team',
  poke: 'Poking first wore the enemy down',
  siege: 'Your siege kept their towers under fire',
  'hard-engage': 'Your hard engage caught them off guard',
  'protect-carry': 'Your peel kept the carry alive',
  'slow-push': 'Your slow push built a huge wave',
  'fast-push': 'Fast wave clear let your team rotate first',
  freeze: 'Your freeze built a safe farm lead',
  'recall-reset': 'A well-timed reset put your items online first',
  'ward-early': 'Early wards revealed the enemy approach',
  'sweep-fog': 'Sweeping the fog blinded the enemy',
  'control-ward': 'Your control ward owned the objective area',
  'push-mid': 'Pushing mid first shut down the enemy flank',
  'teleport-join': 'Your teleport created a numbers advantage',
  roam: 'Your roam caught their lanes by surprise',
  'baron-roles': 'Assigned roles kept everyone on task',
  'dont-flip': 'Patience kept your team out of coin-flip fights',
  'track-jungler': 'Tracking their jungler removed the ambush',
  'deny-jungler': 'Shutting down their jungler opened up the map',
  'side-waves': 'Two pushed side waves stretched the enemy thin',
  'teleport-defend': 'Teleport defend kept your base secure',
  'herald-control': 'Controlling Herald cracked the early towers',
  'siege-after-baron': 'Disciplined sieging kept your team safe',
  'call-it-out': 'Clear calls kept your team together',
}

/** Sharper sentences for the matchups where an item does exactly what it is known for. */
function signatureLine(id: ItemId, { phase, style, baronWon }: PhaseContext): string | undefined {
  if (id === 'split-push' && phase === 'dragon')
    return 'Your split push pulled enemies away while your team took Dragon.'
  if (id === 'slow-push' && phase === 'dragon')
    return 'Pushing waves first gave you priority at Dragon.'
  if (id === 'baron-roles' && phase === 'baron')
    return 'Assigned roles kept Baron safe when the enemy contested.'
  if (id === 'poke' && phase === 'final')
    return 'Poking first let your team win the fight before it started.'
  if (id === 'teleport-defend' && phase === 'final' && style === 'split-pusher')
    return 'Teleport defend saved your base from the split push.'
  if (id === 'siege-after-baron' && phase === 'final' && baronWon)
    return 'Baron gave you the siege power to close the game.'
  return undefined
}

const SET_CAUSE: Record<SetId, string> = {
  'dragon-prep': 'Full Dragon Prep locked the area down',
  'baron-night': 'Your full Baron Night setup left no openings',
  'one-three-one': 'Your 1-3-1 stretched the map to breaking point',
  'siege-slowly': 'Your slow siege gave nothing away',
  'hyper-carry': 'Your hyper-carry was protected and fully online',
  'roam-tempo': 'Your roaming squad stayed a step ahead',
}

/** Items that carry a negative stat, described as the drawback it causes. */
const ITEM_DRAWBACK: Partial<Record<ItemId, string>> = {
  'split-push': 'Split pushing left your team short-handed',
  'teamfight-wombo': 'Going all in on one combo left you exposed',
  'hard-engage': 'Your hard engage left no way back out',
  freeze: 'Freezing the wave gave up lane pressure',
  roam: 'Roaming left your own lanes exposed',
  'dont-flip': 'Playing it safe cost you fighting power',
  'deny-jungler': 'Chasing their jungler left your team exposed',
}

type Negative = { cause: string; line: string }

function missingPrereqs({ mid, sides, jungler }: BaronPrereqs): Negative {
  if (!mid && !sides && !jungler)
    return {
      cause: 'You started Baron with no waves pushed and no jungler plan',
      line: 'You started Baron with no waves pushed and no jungler plan, so the enemy collapsed on you.',
    }
  if (!mid && !sides)
    return {
      cause: 'You started Baron without pushing a single wave',
      line: 'You started Baron without pushing a single wave, so the enemy was free to contest.',
    }
  if (!sides && !jungler)
    return {
      cause: 'Your side waves and their jungler went unchecked before Baron',
      line: 'Your side waves and their jungler went unchecked, so the enemy contested Baron freely.',
    }
  if (!mid && !jungler)
    return {
      cause: 'Mid was not pushed and nobody tracked their jungler',
      line: 'Mid was not pushed and nobody tracked their jungler, so Baron got flanked.',
    }
  if (!mid)
    return {
      cause: 'You started Baron without pushing mid first',
      line: 'You started Baron without pushing mid first, so the enemy walked in from the flank.',
    }
  if (!sides)
    return {
      cause: 'Nobody pushed the side waves before Baron',
      line: 'Nobody pushed the side waves, so all five enemies could contest Baron.',
    }
  return {
    cause: 'You had no jungler tracker at Baron',
    line: 'Without a jungler tracker, the ambush caught you out of position.',
  }
}

function rulePenalty(rule: RuleId, picks: Picks): Negative | undefined {
  switch (rule) {
    case 'missing-prereqs':
      return missingPrereqs(baronPrereqs(picks))
    case 'wombo-vs-split':
      return {
        cause: 'Split pushers kept breaking up your teamfight',
        line: 'Teamfight comps struggle when the enemy splits the fights up.',
      }
    case 'protect-vs-split':
      return {
        cause: 'Your carry could not answer every lane at once',
        line: 'Your carry could not answer every lane at once, so the split push broke through.',
      }
    case 'engage-vs-teamfight': {
      const hasVision = [...picks].some((id) => (getItem(id).stats.V ?? 0) > 0)
      return hasVision
        ? {
            cause: 'You engaged without a control ward in place',
            line: 'Hard engage fell apart because you had no control ward in place.',
          }
        : {
            cause: 'You engaged with no vision',
            line: 'Hard engage fell apart because you had no vision.',
          }
    }
    case 'poke-vs-siege':
      return {
        cause: 'Your poke could not outrange a siege squad',
        line: 'Your poke could not outrange a siege squad, so they won the long game.',
      }
    case 'roam-vs-engage':
      return {
        cause: 'Your roamer was away when the divers jumped in',
        line: 'Your roamer was away when the divers jumped in, so the final fight slipped away.',
      }
    default:
      return undefined
  }
}

/** The enemy was simply ahead on a stat. `drafted` is whether any picked item raises it. */
function statGap(phase: PhaseId, stat: Stat, drafted: boolean, enemy: string): Negative {
  const Enemy = enemy[0].toUpperCase() + enemy.slice(1)
  const withTail = (cause: string): Negative => ({ cause, line: `${cause}, ${LOSE_TAIL[phase]}.` })
  switch (stat) {
    case 'P':
      return withTail(drafted ? `${Enemy} pushed the lanes harder` : 'You drafted no lane pressure')
    case 'T':
      return withTail(drafted ? `${Enemy} moved around the map faster` : 'You drafted no tempo plays')
    case 'V':
      if (drafted) return withTail(`${Enemy} controlled more of the vision`)
      return phase === 'baron'
        ? {
            cause: 'You skipped vision before Baron',
            line: 'You skipped vision before Baron, so the enemy picked off your flank.',
          }
        : {
            cause: 'You skipped vision before Dragon',
            line: 'You skipped vision before Dragon, so the enemy ambushed your setup.',
          }
    case 'F':
      return withTail(drafted ? `${Enemy} hit harder than you` : 'You drafted no fighting power')
    case 'S':
      return withTail(drafted ? `${Enemy} stayed healthier than you` : 'You drafted no safety')
  }
}

function positives(picks: Picks, context: PhaseContext): Contributor[] {
  const { phase } = context
  const full = totalWithoutSets(picks, context)
  const withTail = (value: number, cause: string): Contributor => ({
    value,
    cause,
    line: `${cause}, ${WIN_TAIL[phase]}.`,
  })

  const result = activeSets(picks).map((set) => withTail(setBonus(set, context), SET_CAUSE[set.id]))
  for (const id of picks) {
    // An item is worth what the phase total loses without it, so counters it
    // triggers, prerequisites it covers and penalties it cancels all count.
    const without = new Set(picks)
    without.delete(id)
    const contributor = withTail(full - totalWithoutSets(without, context), ITEM_CAUSE[id])
    contributor.line = signatureLine(id, context) ?? contributor.line
    result.push(contributor)
  }
  return result
}

function negatives(picks: Picks, context: PhaseContext): Contributor[] {
  const { phase, style } = context
  const enemy = ENEMIES[style]
  const result: Contributor[] = []

  for (const { rule, value } of ruleEffects(picks, context)) {
    const penalty = value < 0 && rulePenalty(rule, picks)
    if (penalty) result.push({ value, ...penalty })
  }

  for (const id of picks) {
    const value = PHASE_STATS[phase].reduce(
      (sum, stat) => sum + Math.min(0, getItem(id).stats[stat] ?? 0),
      0,
    )
    const cause = ITEM_DRAWBACK[id]
    if (cause) result.push({ value, cause, line: `${cause}, ${LOSE_TAIL[phase]}.` })
  }

  for (const stat of PHASE_STATS[phase]) {
    // Drawbacks are listed on their own above, so only gains count here.
    const gained = [...picks].reduce(
      (sum, id) => sum + Math.max(0, getItem(id).stats[stat] ?? 0),
      0,
    )
    const fromSets = activeSets(picks).reduce((sum, set) => sum + (set.stats?.[stat] ?? 0), 0)
    const value = SQUAD_BASE[stat] + gained + fromSets - enemy.stats[stat]
    result.push({ value, ...statGap(phase, stat, gained > 0, enemy.noun) })
  }
  return result
}

/** One sentence naming the single biggest reason the phase went the way it did. */
export function explainPhase(picks: Picks, context: PhaseContext, score: PhaseScore): string {
  const { phase, style } = context
  if (score.refusedFlip) return 'You refused the Baron coin flip, turning a losing fight into a draw.'

  // On ties the earlier entry wins: sets before items, and rules before stat gaps.
  const best = positives(picks, context).reduce<Contributor | null>(
    (top, c) => (c.value > (top?.value ?? 0) ? c : top),
    null,
  )
  const worst = negatives(picks, context).reduce<Contributor | null>(
    (top, c) => (c.value < (top?.value ?? 0) ? c : top),
    null,
  )

  if (score.outcome === 'WIN')
    return best?.line ?? `Solid fundamentals carried you, ${WIN_TAIL[phase]}.`
  if (score.outcome === 'LOSE')
    return worst?.line ?? `It was close, but ${ENEMIES[style].noun} had the edge.`
  if (best && (!worst || best.value > -worst.value))
    return `${best.cause}, but ${ENEMIES[style].noun} ${MATCHED_TAIL[phase]}.`
  if (worst) return `${worst.cause}, but your team still ${HELD_TAIL[phase]}.`
  return `Neither side found an opening against the other, which ${HELD_TAIL[phase]}.`
}
