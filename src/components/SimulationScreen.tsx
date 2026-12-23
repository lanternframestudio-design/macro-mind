import {
  ArrowRight,
  FastForward,
  Headset,
  Lightbulb,
  MapPin,
  SkipForward,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { playSound, type SoundName } from '../audio.ts'
import { BattleMap, type SceneStage } from '../battle/BattleMap.tsx'
import {
  HITS_PER_PHASE,
  enemyFormation,
  exchanges,
  finalEnd,
  squadFormation,
  type FinalEnd,
} from '../battle/choreography.ts'
import type { Matchup } from '../game/enemies.ts'
import { PHASES, type GameResult, type Outcome, type PhaseId } from '../game/engine.ts'
import { STAT_NAMES, getItem, type ItemId } from '../game/items.ts'
import { GAMES_PER_MATCH, scoreMatch } from '../game/scoring.ts'
import { prefersReducedMotion, useRatedTimeout } from '../hooks/timing.ts'
import { PHASE_ICONS, STAT_LOOK } from '../theme.tsx'
import { StatLegend, TopBar } from './Brand.tsx'
import { EnemyCard } from './EnemyCard.tsx'

/**
 * One phase is 5.45 seconds at normal speed. With the scout report and the draft clock,
 * a full game stays just under a minute.
 */
const STAGES: readonly { stage: SceneStage; ms: number }[] = [
  { stage: 'move', ms: 1300 },
  ...Array.from({ length: HITS_PER_PHASE }, () => ({ stage: 'hit' as const, ms: 375 })),
  { stage: 'result', ms: 2650 },
]
const LINE_UP_MS = 300
const LAST_STEP = PHASES.length * STAGES.length
const FINAL_FIGHT_STEP = LAST_STEP - STAGES.length
const FINAL_RESULT_STEP = LAST_STEP - 1

/**
 * The final fight is one quick run: the clash, the march to a Nexus and the hit on it.
 * From the first blow to the last effect it stays under 2 seconds.
 */
const FINAL_HIT_MS = 175
const MARCH_MS = 500

/** The stamp lands beside the action, so the capture or the Nexus stays visible. */
const STAMP_X: Record<Exclude<PhaseId, 'final'> | FinalEnd, string> = {
  early: '72%',
  dragon: '25%',
  baron: '25%',
  won: '32%',
  lost: '68%',
  contested: '25%',
}

const LOCATION: Record<FinalEnd, string> = {
  won: 'Enemy base',
  lost: 'Your base',
  contested: 'Mid lane',
}

const OUTCOME_SOUND: Record<Outcome, SoundName> = { WIN: 'win', DRAW: 'draw', LOSE: 'lose' }

const OUTCOME_TEXT: Record<Outcome, string> = { WIN: 'Win', DRAW: 'Draw', LOSE: 'Lose' }
export const GAME_TEXT: Record<Outcome, string> = {
  WIN: 'Game won',
  DRAW: 'Game drawn',
  LOSE: 'Game lost',
}

interface Props {
  /** Every game so far. The last one is being shown. */
  results: GameResult[]
  matchup: Matchup
  dropped: ItemId[]
  paused: boolean
  speed: 1 | 2
  onSpeed: (speed: 1 | 2) => void
  onHelp: () => void
  onContinue: () => void
}

export function SimulationScreen(props: Props) {
  const { results, matchup, dropped, paused, speed, onSpeed, onHelp, onContinue } = props
  const result = results[results.length - 1]

  // Step -1 is the starting line-up, then every phase runs through STAGES.
  const [step, setStep] = useState(-1)
  const done = step >= LAST_STEP
  const phaseIndex = done ? PHASES.length - 1 : Math.floor(Math.max(step, 0) / STAGES.length)
  const stageIndex = done ? STAGES.length - 1 : Math.max(step, 0) % STAGES.length
  const { stage } = STAGES[stageIndex]
  const isFinal = phaseIndex === PHASES.length - 1
  const ms = isFinal && stage === 'hit' ? FINAL_HIT_MS : STAGES[stageIndex].ms
  const lineUp = step < 0
  const resolved = done ? PHASES.length : phaseIndex + (stage === 'result' ? 1 : 0)

  const rate = paused ? 0 : speed
  useRatedTimeout(step, lineUp ? LINE_UP_MS : ms, done ? 0 : rate, () => {
    const next = step + 1
    // Reduced motion goes straight to how the final fight ended.
    setStep(next === FINAL_FIGHT_STEP && prefersReducedMotion() ? FINAL_RESULT_STEP : next)
  })

  const current = result.phases[phaseIndex]
  const end = step >= FINAL_RESULT_STEP ? finalEnd(current) : undefined
  const [arrived, setArrived] = useState(false)
  const march = end === 'contested' || prefersReducedMotion() ? 0 : MARCH_MS
  useRatedTimeout(end, march, end && !arrived ? rate : 0, () => {
    setArrived(true)
    if (end === 'won') playSound('victory')
    else if (end === 'lost') playSound('defeat')
    else playSound(OUTCOME_SOUND[current.outcome])
  })

  const playStepSound = useEffectEvent(() => {
    if (lineUp || done) return
    if (!isFinal && stage === 'result') playSound(OUTCOME_SOUND[current.outcome])
    if (step === FINAL_FIGHT_STEP + 1) playSound('clash')
  })
  useEffect(() => playStepSound(), [step])

  const scene = useRef<HTMLDivElement>(null)
  usePlaybackRate(scene, rate, `${step} ${arrived}`)

  const picks = useMemo(() => new Set(result.picks), [result])
  const fights = useMemo(
    () =>
      result.phases.map((phase) =>
        exchanges(
          squadFormation(phase.phase, picks),
          enemyFormation(phase.phase, result.style),
          phase,
        ),
      ),
    [result, picks],
  )
  const outcomes = useMemo(
    () =>
      Object.fromEntries(
        result.phases.slice(0, resolved).map((phase) => [phase.phase, phase.outcome]),
      ) as Partial<Record<PhaseId, Outcome>>,
    [result, resolved],
  )

  // Stage 0 is the move, so the stage index is also the number of blows traded so far.
  const traded = done ? [] : fights[phaseIndex].slice(0, stageIndex)
  const tally = stage === 'result' ? current : (traded.at(-1) ?? { player: 0, enemy: 0 })
  const showResult = stage === 'result' && !done

  return (
    <div className="screen">
      <TopBar onHelp={onHelp} />
      <main className="sim-body">
        <div className="sim-main">
          <div
            ref={scene}
            className={`scene${showResult ? ` struck-${current.outcome.toLowerCase()}` : ''}`}
          >
            <PhaseBanner
              index={phaseIndex}
              outcomes={outcomes}
              location={isFinal ? LOCATION[end ?? 'contested'] : undefined}
            />
            <BattleMap
              phase={lineUp ? 'start' : current.phase}
              previous={phaseIndex === 0 ? 'start' : PHASES[phaseIndex - 1].id}
              picks={picks}
              style={result.style}
              stage={stage}
              exchanges={traded}
              outcomes={outcomes}
              end={end}
              arrived={arrived}
            />
            {showResult && (
              <div
                key={`stamp-${current.phase}`}
                className={`stamp ${current.outcome.toLowerCase()} ${end ?? ''}`}
                style={{ left: STAMP_X[current.phase === 'final' ? finalEnd(current) : current.phase] }}
              >
                {OUTCOME_TEXT[current.outcome]}
              </div>
            )}
            {showResult && current.outcome === 'WIN' && <Confetti brief={isFinal} />}
          </div>

          <div className="tug-area">
            <TugOfWar player={tally.player} enemy={tally.enemy} />
            <p className="stakes">
              Losing the final fight lets the enemy push toward your base; winning lets you finish
              theirs.
            </p>
          </div>

          {done ? (
            <GameSummary results={results} onContinue={onContinue} />
          ) : (
            <div className="sim-foot">
              <CoachCall
                text={stage === 'result' ? current.explanation : ''}
                alert={
                  dropped.length > 0 && phaseIndex === 0
                    ? `Time ran out over budget, so we dropped ${dropped.map((id) => getItem(id).name).join(', ')}.`
                    : result.picks.length === 0 && phaseIndex === 0
                      ? 'Time ran out before you picked anything, so the squad plays without a plan.'
                      : ''
                }
              />
              <div className="sim-controls">
                <button
                  className="button"
                  aria-pressed={speed === 2}
                  onClick={() => onSpeed(speed === 1 ? 2 : 1)}
                >
                  <FastForward aria-hidden="true" />
                  Speed {speed}x
                </button>
                <button className="button" onClick={() => setStep(LAST_STEP)}>
                  <SkipForward aria-hidden="true" />
                  Skip animation
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="sim-side">
          <EnemyCard
            style={result.style}
            label={
              matchup.style === matchup.hintStyle
                ? 'The scout was right'
                : 'The scout got it wrong'
            }
          />
          <PhaseLog result={result} resolved={resolved} current={phaseIndex} />
        </aside>
      </main>
      <footer className="dock">
        <StatLegend />
      </footer>
    </div>
  )
}

interface PhaseBannerProps {
  index: number
  outcomes: Partial<Record<PhaseId, Outcome>>
  /** Where the fight is. Only the final fight moves around. */
  location?: string
}

function PhaseBanner({ index, outcomes, location }: PhaseBannerProps) {
  const phase = PHASES[index]
  const PhaseIcon = PHASE_ICONS[phase.id]
  return (
    <div className="scene-head">
      <div key={phase.id} className="phase-banner">
        <PhaseIcon aria-hidden="true" />
        <div>
          <b>{phase.name}</b>
          {location && (
            <p className="location">
              <MapPin aria-hidden="true" />
              {location}
            </p>
          )}
        </div>
        <span>
          {phase.stats.map((stat) => {
            const { icon: Icon, color } = STAT_LOOK[stat]
            return (
              <Icon
                key={stat}
                aria-label={STAT_NAMES[stat]}
                style={{ '--tone': color } as React.CSSProperties}
              />
            )
          })}
        </span>
      </div>
      <ol className="phase-steps" aria-hidden="true">
        {PHASES.map(({ id }, i) => {
          const Icon = PHASE_ICONS[id]
          return (
            <li key={id} className={outcomes[id]?.toLowerCase() ?? (i === index ? 'playing' : '')}>
              <Icon />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** Applies speed and pause to running CSS animations without making them jump. */
function usePlaybackRate(scene: React.RefObject<HTMLElement | null>, rate: number, step: unknown) {
  useLayoutEffect(() => {
    for (const animation of scene.current?.getAnimations({ subtree: true }) ?? []) {
      if (rate === 0) {
        animation.pause()
        continue
      }
      animation.playbackRate = rate
      if (animation.playState === 'paused') animation.play()
    }
  }, [scene, rate, step])
}

const CONFETTI_COLORS = ['#22d3ee', '#3b82f6', '#fbbf24', '#f472b6', '#e2e8f0']

function Confetti({ brief }: { brief: boolean }) {
  // Fixed pseudo-random spread, so a re-render never reshuffles pieces in flight.
  const pieces = Array.from({ length: 32 }, (_, i) => ({
    '--dx': `${((i * 37) % 100) - 50}cqw`,
    '--dy': `${30 + ((i * 53) % 60)}cqh`,
    '--spin': `${((i * 71) % 720) - 360}deg`,
    background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    animationDelay: `${(i % 6) * 25}ms`,
  }))
  return (
    <div className={`confetti${brief ? ' brief' : ''}`} aria-hidden="true">
      {pieces.map((style, i) => (
        <i key={i} style={style as React.CSSProperties} />
      ))}
    </div>
  )
}

/** Share of the bar gained per point of lead. */
const LEAD_STEP = 0.05

function TugOfWar({ player, enemy }: { player: number; enemy: number }) {
  const share = Math.min(0.92, Math.max(0.08, 0.5 + (player - enemy) * LEAD_STEP))
  return (
    <div className="tug" role="img" aria-label={`You ${player}, enemy ${enemy}`}>
      <b className="tug-player">
        <small>You</small> {player}
      </b>
      <div className="tug-bar">
        <i className="tug-fill" style={{ scale: `${share} 1` }} />
        <i className="tug-draw" />
        <i className="tug-knot" style={{ translate: `${share * 100}cqw` }} />
      </div>
      <b className="tug-enemy">
        {enemy} <small>Enemy</small>
      </b>
    </div>
  )
}

function CoachCall({ text, alert }: { text: string; alert: string }) {
  return (
    <div className="coach">
      <span className="coach-face">
        <Headset aria-hidden="true" />
      </span>
      <div className="panel bubble" aria-live="polite">
        <p className="eyebrow">Coach's call</p>
        {text ? (
          <p key={text} className="bubble-text">
            {text}
          </p>
        ) : alert ? (
          <p className="bubble-text alert">
            <TriangleAlert aria-hidden="true" />
            {alert}
          </p>
        ) : (
          <p className="muted">Watching the fight.</p>
        )}
      </div>
    </div>
  )
}

interface PhaseLogProps {
  result: GameResult
  resolved: number
  current: number
}

function PhaseLog({ result, resolved, current }: PhaseLogProps) {
  return (
    <ol className="phase-log">
      {PHASES.map((phase, i) => {
        const Icon = PHASE_ICONS[phase.id]
        const { outcome, player, enemy, explanation } = result.phases[i]
        const shown = i < resolved
        const state = shown ? outcome.toLowerCase() : i === current ? 'playing' : 'waiting'
        return (
          <li key={phase.id} className={`panel ${state}`}>
            <Icon aria-hidden="true" />
            <h3>{phase.name}</h3>
            {shown && (
              <>
                <span className="log-tally">
                  {player}–{enemy}
                </span>
                <b className={`pill ${outcome.toLowerCase()}`}>{OUTCOME_TEXT[outcome]}</b>
                <p>{explanation}</p>
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function GameSummary({ results, onContinue }: Pick<Props, 'results' | 'onContinue'>) {
  const panel = useRef<HTMLElement>(null)
  const result = results[results.length - 1]
  const score = scoreMatch(results).games[results.length - 1]
  const isLast = results.length === GAMES_PER_MATCH

  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  const parts = [`Phases ${score.phases}`]
  if (score.sets > 0) parts.push(`sets ${score.sets}`)
  if (score.budget > 0) parts.push(`full budget ${score.budget}`)

  return (
    <section
      ref={panel}
      className={`panel summary ${result.outcome.toLowerCase()}`}
      aria-label="Game result"
    >
      <div>
        <h2>
          {GAME_TEXT[result.outcome]} <b>+{score.total}</b>
        </h2>
        <p className="muted">
          {parts.join(' + ')}
          {score.multiplier > 1 && `, win streak ×${score.multiplier.toFixed(2)}`}
        </p>
      </div>
      <p className="tip">
        <Lightbulb aria-hidden="true" />
        <span>
          <b>Coach's tip</b> {result.tip.text}
        </span>
      </p>
      <button className="button primary action" onClick={onContinue}>
        {isLast ? 'See final score' : 'Next game'}
        <ArrowRight aria-hidden="true" />
      </button>
    </section>
  )
}
