import type { PhaseId, StyleId } from '../game/engine.ts'
import { getItem, type ItemId } from '../game/items.ts'

/**
 * Where everyone stands on the map. This is staging only: outcomes come from the rules
 * engine, and nothing here can change them. Points are percentages of the map's size,
 * with the squad's base on the left and the enemy's on the right.
 */
export type Point = readonly [x: number, y: number]

export const ROLES = ['T', 'J', 'M', 'B', 'S'] as const
export type Role = (typeof ROLES)[number]
export type Formation = Record<Role, Point>

export type ScenePhase = PhaseId | 'start'

export const LANE_Y = { top: 15, mid: 50, bot: 85 } as const
export type Lane = keyof typeof LANE_Y

/** What each phase is fought over. The final fight starts in the middle of the mid lane. */
export const OBJECTIVES: Record<PhaseId, Point> = {
  early: [36, 33],
  dragon: [52, 68],
  baron: [56, 32],
  final: [50, 50],
}

export const NEXUS = { squad: [7, 50], enemy: [93, 50] } as const satisfies Record<string, Point>

/** How the final fight ends on the map: at the enemy Nexus, at yours, or still in mid. */
export type FinalEnd = 'won' | 'lost' | 'contested'

/** A gap this small ends level on the map, even though a lead of 2 scores as a win. */
const CONTESTED_GAP = 2

export function finalEnd({ player, enemy }: { player: number; enemy: number }): FinalEnd {
  if (Math.abs(player - enemy) <= CONTESTED_GAP) return 'contested'
  return player > enemy ? 'won' : 'lost'
}

const SQUAD: Record<ScenePhase, Formation> = {
  start: { T: [15, 24], J: [19, 38], M: [21, 50], B: [15, 76], S: [19, 63] },
  early: { T: [42, 15], J: [30, 36], M: [42, 50], B: [43, 85], S: [37, 79] },
  dragon: { T: [40, 58], J: [46, 71], M: [44, 63], B: [40, 77], S: [47, 81] },
  baron: { T: [47, 21], J: [50, 36], M: [44, 40], B: [42, 29], S: [51, 47] },
  final: { T: [43, 35], J: [46, 45], M: [40, 50], B: [40, 63], S: [45, 57] },
}

/** Around the enemy Nexus. Mirrored, it is the enemy around yours. */
const SIEGE: Formation = { T: [85, 23], J: [81, 36], M: [79, 50], B: [85, 77], S: [81, 64] }

const ENEMY: Record<ScenePhase, Formation> = {
  start: { T: [85, 24], J: [81, 38], M: [79, 50], B: [85, 76], S: [81, 63] },
  early: { T: [52, 15], J: [43, 32], M: [53, 50], B: [54, 85], S: [60, 79] },
  dragon: { T: [65, 58], J: [58, 65], M: [63, 69], B: [66, 79], S: [58, 78] },
  baron: { T: [62, 19], J: [63, 33], M: [68, 26], B: [70, 38], S: [62, 44] },
  final: { T: [58, 37], J: [55, 46], M: [61, 50], B: [61, 63], S: [55, 57] },
}

const GROUP_ITEMS: readonly ItemId[] = ['teamfight-wombo', 'hard-engage', 'protect-carry']

/** Pulls everyone towards the middle of the team, for plans that fight as five. */
function grouped(formation: Formation): Formation {
  const points = ROLES.map((role) => formation[role])
  const centre = [0, 1].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length)
  const pull = ([x, y]: Point): Point => [
    centre[0] + (x - centre[0]) * 0.68,
    centre[1] + (y - centre[1]) * 0.68,
  ]
  return Object.fromEntries(ROLES.map((role) => [role, pull(formation[role])])) as Formation
}

function shifted(formation: Formation, dx: number): Formation {
  return Object.fromEntries(
    ROLES.map((role) => [role, [formation[role][0] + dx, formation[role][1]]]),
  ) as unknown as Formation
}

function mirrored(formation: Formation): Formation {
  return Object.fromEntries(
    ROLES.map((role) => [role, [100 - formation[role][0], formation[role][1]]]),
  ) as unknown as Formation
}

export function squadFormation(
  phase: ScenePhase,
  picks: ReadonlySet<ItemId>,
  end?: FinalEnd,
): Formation {
  if (end === 'won') return SIEGE
  let formation = SQUAD[phase]
  if (phase === 'start') return formation

  if (GROUP_ITEMS.some((id) => picks.has(id))) {
    formation = grouped(
      phase === 'early'
        ? { T: [31, 22], J: [30, 37], M: [25, 32], B: [23, 42], S: [32, 46] }
        : formation,
    )
  }
  if (picks.has('roam')) {
    if (phase === 'early') formation = { ...formation, M: [58, 26] }
    if (phase === 'dragon') formation = { ...formation, M: [62, 88] }
  }
  if (picks.has('teleport-defend') && phase === 'baron') formation = { ...formation, S: [26, 84] }
  if (picks.has('split-push')) {
    const depth = { early: 60, dragon: 68, baron: 74, final: 80 }[phase]
    formation = { ...formation, T: [depth, LANE_Y.top] }
  }
  return formation
}

export function enemyFormation(phase: ScenePhase, style: StyleId, end?: FinalEnd): Formation {
  if (end === 'lost') return mirrored(SIEGE)
  const formation = ENEMY[phase]
  if (phase === 'start') return formation
  switch (style) {
    case 'split-pusher': {
      const splitter: Point = {
        early: [40, LANE_Y.top] as const,
        dragon: [32, LANE_Y.top] as const,
        baron: [31, LANE_Y.bot] as const,
        final: [25, LANE_Y.bot] as const,
      }[phase]
      return { ...formation, T: splitter }
    }
    case 'teamfight':
      return phase === 'early' ? formation : grouped(formation)
    case 'poke-siege':
      return shifted(formation, phase === 'final' ? 2 : 4)
    case 'hard-engage':
      return shifted(formation, -2)
  }
}

/** The squad member who appears in a flash and a beam instead of walking. */
export function teleporter(phase: ScenePhase, picks: ReadonlySet<ItemId>): Role | null {
  if (picks.has('teleport-join') && (phase === 'dragon' || phase === 'baron'))
    return picks.has('split-push') ? 'B' : 'T'
  if (picks.has('teleport-defend') && phase === 'baron') return 'S'
  return null
}

const WARD_OFFSETS: readonly Point[] = [
  [-10, -13],
  [11, 9],
  [9, -15],
  [-9, 15],
]

export function hasVision(picks: ReadonlySet<ItemId>): boolean {
  return [...picks].some((id) => (getItem(id).stats.V ?? 0) > 0)
}

/** One ward circle per vision item, around whatever is being fought over. */
export function wards(phase: ScenePhase, picks: ReadonlySet<ItemId>): Point[] {
  if (phase === 'start') return []
  const [x, y] = OBJECTIVES[phase]
  const count = [...picks].filter((id) => (getItem(id).stats.V ?? 0) > 0).length
  return WARD_OFFSETS.slice(0, count).map(([dx, dy]) => [x + dx, y + dy])
}

export function fightCentre(phase: ScenePhase): Point {
  return phase === 'start' ? [50, 50] : OBJECTIVES[phase]
}

export interface MinionWave {
  lane: Lane
  x: number
  size: number
}

/** How far each lane is pushed. Wave items move the minions, not just the players. */
export function minionWaves(phase: ScenePhase, picks: ReadonlySet<ItemId>): MinionWave[] {
  const start = { start: 26, early: 44, dragon: 46, baron: 48, final: 56 }[phase]
  const frozen = picks.has('freeze') ? -10 : 0
  const size = picks.has('slow-push') ? 6 : 3
  const sides = (picks.has('side-waves') ? 14 : 0) + frozen
  return [
    { lane: 'top', x: start + sides + (picks.has('split-push') ? 12 : 0), size },
    { lane: 'mid', x: start + (picks.has('push-mid') ? 12 : 0), size },
    { lane: 'bot', x: start + sides, size },
  ]
}

export interface Hit {
  from: Point
  to: Point
  damage: number
}

export interface Exchange {
  /** The squad's hit on the enemy, and the enemy's hit back. */
  dealt: Hit
  taken: Hit
  /** Running totals after this exchange. The last one equals the phase totals. */
  player: number
  enemy: number
}

export const HITS_PER_PHASE = 4

// The enemy starts stronger and the squad finishes stronger, so the bar has a story.
const PLAYER_PACE = [0.2, 0.45, 0.7, 1]
const ENEMY_PACE = [0.3, 0.55, 0.8, 1]

/** Lanes run across a map about twice as wide as it is tall. */
const distance = (a: Point, b: Point) => Math.hypot((a[0] - b[0]) * 2, a[1] - b[1])

function nearest(from: Point, others: readonly Point[]): Point {
  return others.reduce((best, p) => (distance(from, p) < distance(from, best) ? p : best))
}

/** Splits both phase totals into hits whose damage numbers add up to exactly those totals. */
export function exchanges(
  squad: Formation,
  enemy: Formation,
  totals: { player: number; enemy: number },
): Exchange[] {
  const enemies = ROLES.map((role) => enemy[role])
  const pairs = ROLES.map((role) => ({ from: squad[role], to: nearest(squad[role], enemies) })).sort(
    (a, b) => distance(a.from, a.to) - distance(b.from, b.to),
  )
  let player = 0
  let enemyRunning = 0
  return PLAYER_PACE.map((pace, i) => {
    const nextPlayer = Math.round(totals.player * pace)
    const nextEnemy = Math.round(totals.enemy * ENEMY_PACE[i])
    // The three closest pairs do the fighting, so nobody shoots across the whole map.
    const attack = pairs[i % 3]
    const reply = pairs[(i + 1) % 3]
    const exchange: Exchange = {
      dealt: { ...attack, damage: nextPlayer - player },
      taken: { from: reply.to, to: reply.from, damage: nextEnemy - enemyRunning },
      player: nextPlayer,
      enemy: nextEnemy,
    }
    player = nextPlayer
    enemyRunning = nextEnemy
    return exchange
  })
}
