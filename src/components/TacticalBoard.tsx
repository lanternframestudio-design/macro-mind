import type { Outcome, PhaseId } from '../game/engine.ts'
import type { ItemId } from '../game/items.ts'

type Role = 'T' | 'J' | 'M' | 'B' | 'S'
type Point = readonly [x: number, y: number]
type Formation = Record<Role, Point>

const ROLES: readonly { id: Role; name: string }[] = [
  { id: 'T', name: 'Top' },
  { id: 'J', name: 'Jungle' },
  { id: 'M', name: 'Mid' },
  { id: 'B', name: 'Bot' },
  { id: 'S', name: 'Support' },
]

const WIDTH = 600

const OBJECTIVES: Record<PhaseId, { at: Point; label: string }> = {
  early: { at: [278, 98], label: 'Herald' },
  dragon: { at: [322, 202], label: 'Dragon' },
  baron: { at: [278, 98], label: 'Baron' },
  final: { at: [462, 150], label: 'Final fight' },
}

/** Where the player's squad stands. The enemy mirrors it from the other side. */
const SQUAD: Record<PhaseId | 'start', Formation> = {
  start: { T: [96, 92], J: [118, 122], M: [128, 150], B: [96, 208], S: [118, 180] },
  early: { T: [226, 50], J: [244, 104], M: [252, 150], B: [240, 250], S: [214, 236] },
  dragon: { T: [250, 158], J: [286, 206], M: [262, 184], B: [266, 232], S: [296, 236] },
  baron: { T: [236, 72], J: [240, 104], M: [226, 130], B: [208, 98], S: [256, 134] },
  final: { T: [398, 112], J: [424, 134], M: [396, 150], B: [390, 186], S: [420, 172] },
}

const ENEMY: Record<PhaseId | 'start', Formation> = {
  start: { T: [504, 92], J: [482, 122], M: [472, 150], B: [504, 208], S: [482, 180] },
  early: { T: [374, 50], J: [322, 92], M: [348, 150], B: [360, 250], S: [386, 236] },
  dragon: { T: [396, 164], J: [360, 200], M: [380, 190], B: [382, 226], S: [352, 232] },
  baron: { T: [330, 66], J: [318, 98], M: [340, 128], B: [356, 96], S: [316, 130] },
  final: { T: [526, 108], J: [500, 130], M: [518, 150], B: [510, 196], S: [500, 172] },
}

/** Split push keeps the top laner out on the side lane once laning is over. */
function squadFormation(phase: PhaseId | 'start', picks: readonly ItemId[]): Formation {
  const formation = SQUAD[phase]
  const splitting = picks.includes('split-push') && phase !== 'start' && phase !== 'early'
  return splitting ? { ...formation, T: [420, 50] } : formation
}

interface Props {
  phase: PhaseId | 'start'
  outcome?: Outcome
  picks?: readonly ItemId[]
}

/** An abstract three-lane board, drawn from scratch: home base left, enemy base right. */
export function TacticalBoard({ phase, outcome, picks = [] }: Props) {
  const objective = phase === 'start' ? null : OBJECTIVES[phase]
  const formations = [
    { side: 'squad', formation: squadFormation(phase, picks), beaten: outcome === 'LOSE', retreat: -46 },
    { side: 'enemy', formation: ENEMY[phase], beaten: outcome === 'WIN', retreat: 34 },
  ]

  return (
    <svg className="board" viewBox={`0 0 ${WIDTH} 300`} aria-hidden="true">
      <path className="board-river" d="M218 50 H292 L382 250 H308 Z" />
      <g className="board-lanes">
        <path d="M60 132 L98 50 H502 L540 132" />
        <path d="M66 150 H534" />
        <path d="M60 168 L98 250 H502 L540 168" />
      </g>
      <g className="board-towers">
        {[50, 150, 250].map((y) => (
          <g key={y}>
            <rect x="160" y={y - 6} width="12" height="12" />
            <rect className="enemy" x="428" y={y - 6} width="12" height="12" />
          </g>
        ))}
      </g>
      <path className="board-base" d="M20 150 L48 122 L76 150 L48 178 Z" />
      <path className="board-base enemy" d="M524 150 L552 122 L580 150 L552 178 Z" />

      {objective && (
        <g
          key={phase}
          className={`board-objective ${outcome?.toLowerCase() ?? 'contested'}`}
          transform={`translate(${objective.at[0]} ${objective.at[1]})`}
        >
          <circle className="pulse" r="30" />
          <circle r="22" />
          <text className="board-label" y="-34">
            {objective.label}
          </text>
        </g>
      )}

      {formations.map(({ side, formation, beaten, retreat }) =>
        ROLES.map(({ id }) => {
          const [x, y] = formation[id]
          return (
            <g
              key={side + id}
              className={`board-unit ${side}${beaten ? ' beaten' : ''}`}
              style={{ transform: `translate(${x + (beaten ? retreat : 0)}px, ${y}px)` }}
            >
              <circle r="12" />
              <text y="5">{id}</text>
            </g>
          )
        }),
      )}
    </svg>
  )
}
