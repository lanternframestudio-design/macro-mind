import { Eye } from 'lucide-react'
import { memo } from 'react'
import type { Outcome, PhaseId, StyleId } from '../game/engine.ts'
import type { ItemId } from '../game/items.ts'
import { PHASE_ICONS } from '../theme.tsx'
import {
  HITS_PER_PHASE,
  LANE_Y,
  NEXUS,
  OBJECTIVES,
  ROLES,
  enemyFormation,
  fightCentre,
  hasVision,
  minionWaves,
  squadFormation,
  teleporter,
  wards,
  type Exchange,
  type FinalEnd,
  type Point,
  type Role,
  type ScenePhase,
} from './choreography.ts'

/** Map percentages as container units, so tokens move with compositor-only transforms. */
const at = ([x, y]: Point): React.CSSProperties => ({ translate: `${x}cqw ${y}cqh` })
const cssPoint = (name: string, [x, y]: Point) => ({ [`--${name}-x`]: `${x}cqw`, [`--${name}-y`]: `${y}cqh` })

const CAPTURABLE = ['early', 'dragon', 'baron'] as const
const OBJECTIVE_NAMES = { early: 'Herald', dragon: 'Dragon', baron: 'Baron' } as const

/** Which tower falls when a phase is won or lost. */
const TOWER_LANE = { early: 'top', dragon: 'bot', baron: 'mid' } as const

const END_CAPTION: Record<FinalEnd, string> = {
  won: 'Enemy Nexus falls',
  lost: 'Your Nexus is under siege',
  contested: 'Contested',
}
const SHARDS = 10

export type SceneStage = 'move' | 'hit' | 'result'

interface Props {
  phase: ScenePhase
  previous: ScenePhase
  picks: ReadonlySet<ItemId>
  style: StyleId
  stage: SceneStage
  /** Every blow traded in this phase so far. Each one animates once and fades by itself. */
  exchanges?: readonly Exchange[]
  /** Outcomes of every phase that has finished, including the current one. */
  outcomes: Partial<Record<PhaseId, Outcome>>
  /** Set once the final fight is decided. The winners then march on the Nexus. */
  end?: FinalEnd
  /** The march has arrived: the Nexus takes the hit and the caption appears. */
  arrived?: boolean
}

export function BattleMap(props: Props) {
  const { phase, previous, picks, style, stage, exchanges = [], outcomes, end, arrived } = props
  const outcome = phase === 'start' ? undefined : outcomes[phase]
  const squad = squadFormation(phase, picks, end)
  const enemy = enemyFormation(phase, style, end)
  const centre = fightCentre(phase)
  // Blows land quicker in the final fight, so its damage numbers fan out to stay readable.
  const shift = (i: number) => (phase === 'final' ? (i - (HITS_PER_PHASE - 1) / 2) * 0.8 : 0)
  const jumping = stage === 'move' ? teleporter(phase, picks) : null

  return (
    <div className={`map stage-${stage}${end ? ` end-${end}` : ''}`} aria-hidden="true">
      <Terrain outcomes={outcomes} hit={arrived ? end : undefined} />

      {minionWaves(phase, picks).map(({ lane, x, size }) => (
        <div key={lane} className="minions" style={at([x, LANE_Y[lane]])}>
          {Array.from({ length: size }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      ))}

      {CAPTURABLE.map((id) => {
        const Icon = PHASE_ICONS[id]
        const result = outcomes[id]
        const active = id === phase
        return (
          <div
            key={id}
            className={`objective${active ? ' active' : ''}${result ? ` ${result.toLowerCase()}` : ''}`}
            style={at(OBJECTIVES[id])}
          >
            <span className="objective-ring" />
            <Icon />
            {active && result === 'WIN' && (
              <>
                <span className="capture-burst" />
                <b className="capture-label">{OBJECTIVE_NAMES[id]} captured</b>
              </>
            )}
          </div>
        )
      })}

      {phase !== 'start' && (
        <div key={`fog-${phase}`} className={`fog${hasVision(picks) ? ' clearing' : ''}`} style={at(centre)}>
          <i />
          <i />
          <i />
        </div>
      )}
      {wards(phase, picks).map((point, i) => (
        <div key={`${phase}-${i}`} className="ward" style={{ ...at(point), animationDelay: `${i * 90}ms` }}>
          <Eye />
        </div>
      ))}

      {ROLES.map((role) => (
        <Token
          key={`enemy-${role}`}
          side="enemy"
          role={role}
          point={enemy[role]}
          beaten={end ? end === 'won' : outcome === 'WIN'}
          marked={role === 'J' && (picks.has('track-jungler') || picks.has('deny-jungler'))}
        />
      ))}
      {ROLES.map((role) => (
        <Token
          key={`squad-${role}`}
          side="squad"
          role={role}
          point={squad[role]}
          beaten={end ? end === 'lost' : outcome === 'LOSE'}
          jumping={jumping === role}
          shielded={role === 'B' && picks.has('protect-carry')}
          lunging={role === 'J' && picks.has('hard-engage') && stage === 'hit'}
        />
      ))}

      {jumping && (
        <>
          <div className="teleport-flash" style={at(squadFormation(previous, picks)[jumping])} />
          <div className="teleport-beam" style={at(squad[jumping])} />
        </>
      )}

      {exchanges.map((exchange, i) => (
        <div key={`${phase}-${i}`} className="layer">
          <Blow side="squad" hit={exchange.dealt} poke={picks.has('poke')} shift={shift(i)} />
          <Blow side="enemy" hit={exchange.taken} poke={style === 'poke-siege'} shift={shift(i)} />
          {i === HITS_PER_PHASE - 1 && picks.has('teamfight-wombo') && (
            <div className="shockwave" style={at(centre)} />
          )}
        </div>
      ))}

      {end && arrived && <b className="end-caption">{END_CAPTION[end]}</b>}
    </div>
  )
}

interface TokenProps {
  side: 'squad' | 'enemy'
  role: Role
  point: Point
  beaten: boolean
  jumping?: boolean
  shielded?: boolean
  marked?: boolean
  lunging?: boolean
}

function Token({ side, role, point, beaten, jumping, shielded, marked, lunging }: TokenProps) {
  const flags = { beaten, jumping, shielded, marked, lunging }
  const active = Object.entries(flags).filter(([, on]) => on)
  return (
    <div className={['token', side, ...active.map(([name]) => name)].join(' ')} style={at(point)}>
      <span>{role}</span>
    </div>
  )
}

interface BlowProps {
  side: 'squad' | 'enemy'
  hit: Exchange['dealt']
  poke: boolean
  /** Moves the damage number sideways, in token widths. */
  shift: number
}

function Blow({ side, hit, poke, shift }: BlowProps) {
  return (
    <>
      <div
        className={`bolt ${side}${poke ? ' poke' : ''}`}
        style={{ ...cssPoint('from', hit.from), ...cssPoint('to', hit.to) } as React.CSSProperties}
      />
      <div className={`impact ${side}`} style={at(hit.to)} />
      {hit.damage > 0 && (
        <div
          className={`damage ${side}`}
          style={{ ...at(hit.to), marginLeft: `calc(var(--token) * ${shift})` }}
        >
          <b>−{hit.damage}</b>
        </div>
      )}
    </>
  )
}

/** Everything that does not move. Memoised so the SVG is painted once per result. */
const Terrain = memo(function Terrain({ outcomes, hit }: Pick<Props, 'outcomes'> & { hit?: FinalEnd }) {
  const fallen = (side: 'squad' | 'enemy', lane: string) =>
    CAPTURABLE.some(
      (id) => TOWER_LANE[id] === lane && outcomes[id] === (side === 'squad' ? 'LOSE' : 'WIN'),
    )

  return (
    <>
      <svg className="terrain" viewBox="0 0 200 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ground" x1="0" x2="1">
            <stop offset="0" stopColor="#12305c" />
            <stop offset="0.42" stopColor="#14233f" />
            <stop offset="0.58" stopColor="#231f3d" />
            <stop offset="1" stopColor="#47203a" />
          </linearGradient>
        </defs>
        <rect width="200" height="100" fill="url(#ground)" />
        <g className="jungle">
          <path d="M34 26 C44 20 62 22 70 27 C76 32 70 42 58 42 C46 43 32 40 34 26Z" />
          <path d="M34 74 C44 80 66 80 76 74 C80 68 72 58 58 58 C44 57 32 62 34 74Z" />
          <path d="M166 26 C156 20 138 21 128 26 C122 32 130 42 142 42 C156 43 168 40 166 26Z" />
          <path d="M166 74 C156 80 138 79 128 74 C122 68 128 58 142 58 C156 57 168 62 166 74Z" />
        </g>
        <path className="river-bank" d="M84 -4 C92 26 108 74 116 104" />
        <path className="river" d="M84 -4 C92 26 108 74 116 104" />
        <g className="lane">
          <path d="M14 42 C14 20 22 15 40 15 H160 C178 15 186 20 186 42" />
          <path d="M20 50 H180" />
          <path d="M14 58 C14 80 22 85 40 85 H160 C178 85 186 80 186 58" />
        </g>
        <g className="lane-mark">
          <path d="M40 15 H160" />
          <path d="M34 50 H166" />
          <path d="M40 85 H160" />
        </g>
      </svg>
      {(['squad', 'enemy'] as const).map((side) => (
        <div key={side} className="layer">
          <div
            className={`base ${side}${side === 'enemy' && hit === 'won' ? ' destroyed' : ''}${
              side === 'squad' && hit === 'lost' ? ' damaged' : ''
            }`}
            style={at(NEXUS[side])}
          />
          {(['top', 'mid', 'bot'] as const).map((lane) => (
            <div
              key={lane}
              className={`tower ${side}${fallen(side, lane) ? ' fallen' : ''}`}
              style={at([side === 'squad' ? 28 : 72, LANE_Y[lane] - 7])}
            />
          ))}
        </div>
      ))}
      {hit === 'won' && (
        <div className="nexus-blast" style={at(NEXUS.enemy)}>
          <span />
          {Array.from({ length: SHARDS }, (_, i) => (
            <i
              key={i}
              style={
                {
                  '--angle': `${(i * 360) / SHARDS + 12}deg`,
                  '--reach': `${0.85 + ((i * 7) % 5) * 0.13}`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </>
  )
})
