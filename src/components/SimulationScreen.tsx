import { useEffect, useRef, useState } from 'react'
import { ENEMIES, type Matchup } from '../game/enemies.ts'
import { PHASES, type GameResult, type Outcome } from '../game/engine.ts'
import { getItem, type ItemId } from '../game/items.ts'
import { GAMES_PER_MATCH, scoreMatch } from '../game/scoring.ts'
import { TacticalBoard } from './TacticalBoard.tsx'

/** Four phases of play + read take about 21 seconds, so scout + draft + simulation is under 60. */
const START_MS = 350
const PLAY_MS = 2400
const READ_MS = 2850

export const GAME_TEXT: Record<Outcome, string> = {
  WIN: 'Game won',
  DRAW: 'Game drawn',
  LOSE: 'Game lost',
}

const BADGE_TEXT: Record<Outcome, string> = { WIN: 'Win', DRAW: 'Draw', LOSE: 'Lose' }

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  return <span className={`outcome ${outcome.toLowerCase()}`}>{BADGE_TEXT[outcome]}</span>
}

interface Props {
  /** Every game so far. The last one is being shown. */
  results: GameResult[]
  matchup: Matchup
  dropped: ItemId[]
  onContinue: () => void
}

export function SimulationScreen({ results, matchup, dropped, onContinue }: Props) {
  // Step -1 is the starting line-up. Then even steps play a phase, odd steps show its
  // result, and the last step is the summary.
  const [step, setStep] = useState(-1)
  const summary = useRef<HTMLElement>(null)
  const lastStep = PHASES.length * 2
  const done = step >= lastStep

  useEffect(() => {
    if (done) {
      summary.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      return
    }
    const duration = step < 0 ? START_MS : step % 2 === 0 ? PLAY_MS : READ_MS
    const timer = setTimeout(() => setStep(step + 1), duration)
    return () => clearTimeout(timer)
  }, [step, done])

  const result = results[results.length - 1]
  const enemy = ENEMIES[result.style]
  const current = Math.min(Math.floor(Math.max(step, 0) / 2), PHASES.length - 1)
  const resolved = Math.floor((step + 1) / 2)
  const scoutWasRight = matchup.style === matchup.hintStyle

  return (
    <main className="stage simulation-screen">
      <header className="sim-head">
        <p className="kicker">
          Game {results.length} of {GAMES_PER_MATCH}
        </p>
        <h1>vs {enemy.name}</h1>
        <p>
          {scoutWasRight ? 'The scout was right.' : 'The scout got it wrong.'} {enemy.summary}
        </p>
        {dropped.length > 0 && (
          <p className="dropped">
            Time ran out over budget, so we dropped {dropped.map((id) => getItem(id).name).join(', ')}.
          </p>
        )}
      </header>

      <TacticalBoard
        phase={step < 0 ? 'start' : PHASES[current].id}
        outcome={resolved > current ? result.phases[current].outcome : undefined}
        picks={result.picks}
      />

      <div className="sim-log">
        <div
          className="progress"
          role="progressbar"
          aria-label="Game progress"
          aria-valuemin={0}
          aria-valuemax={PHASES.length}
          aria-valuenow={resolved}
        >
          <i
            style={{
              width: `${(step < 0 ? 0 : (current + 1) / PHASES.length) * 100}%`,
              transitionDuration: `${PLAY_MS}ms`,
            }}
          />
        </div>
        <ol className="timeline" aria-live="polite">
          {PHASES.map((phase, i) => {
            const shown = i < resolved
            const { outcome, player, enemy: enemyScore, explanation } = result.phases[i]
            const state = shown ? outcome.toLowerCase() : i === current ? 'playing' : 'waiting'
            return (
              <li key={phase.id} className={state}>
                <h2>{phase.name}</h2>
                {shown && (
                  <>
                    <OutcomeBadge outcome={outcome} />
                    <span className="tally" aria-label={`You ${player}, enemy ${enemyScore}`}>
                      {player}–{enemyScore}
                    </span>
                    <p>{explanation}</p>
                  </>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      {done && <GameSummary ref={summary} results={results} onContinue={onContinue} />}
    </main>
  )
}

interface SummaryProps {
  ref: React.Ref<HTMLElement>
  results: GameResult[]
  onContinue: () => void
}

function GameSummary({ ref, results, onContinue }: SummaryProps) {
  const result = results[results.length - 1]
  const score = scoreMatch(results).games[results.length - 1]
  const isLast = results.length === GAMES_PER_MATCH

  const parts = [`Phases ${score.phases}`]
  if (score.sets > 0) parts.push(`sets ${score.sets}`)
  if (score.budget > 0) parts.push(`full budget ${score.budget}`)

  return (
    <section ref={ref} className="summary" aria-label="Game result">
      <div>
        <h2>
          {GAME_TEXT[result.outcome]} <strong>+{score.total}</strong>
        </h2>
        <p>
          {parts.join(' + ')}
          {score.multiplier > 1 && `, win streak ×${score.multiplier.toFixed(2)}`}
        </p>
      </div>
      <p className="tip">
        <strong>Coach's tip</strong> {result.tip.text}
      </p>
      <button className="cta" onClick={onContinue}>
        {isLast ? 'See final score' : 'Next game'}
      </button>
    </section>
  )
}
