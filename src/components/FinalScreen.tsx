import { Lightbulb, RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react'
import { ENEMIES } from '../game/enemies.ts'
import { PHASES, type GameResult } from '../game/engine.ts'
import { RANKS, nextRank, rankFor, scoreMatch, type GameScore } from '../game/scoring.ts'
import { useCountUp } from '../hooks/timing.ts'
import { PHASE_ICONS, RANK_LOOKS, STYLE_ICONS } from '../theme.tsx'
import { StatLegend, TopBar } from './Brand.tsx'
import { GAME_TEXT } from './SimulationScreen.tsx'

const COUNT_UP_MS = 1500

interface Props {
  results: GameResult[]
  best: number
  isNewBest: boolean
  onHelp: () => void
  onPlayAgain: () => void
  /** Starts a new match on the draft board. */
  onChangeSetup: () => void
}

export function FinalScreen({ results, best, isNewBest, onHelp, onPlayAgain, onChangeSetup }: Props) {
  const { games, total } = scoreMatch(results)
  const shown = useCountUp(total, COUNT_UP_MS)
  const rank = rankFor(total)
  const next = nextRank(total)
  const { icon: RankIcon, color } = RANK_LOOKS[RANKS.indexOf(rank)]

  return (
    <div className="screen">
      <TopBar onHelp={onHelp} />
      <main className="final-body">
        <section className="panel final-rank" style={{ '--tone': color } as React.CSSProperties}>
          <div className="rank-head">
            <span className="rank-badge">
              <RankIcon aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Your rank</p>
              <h1>{rank.title}</h1>
            </div>
          </div>
          <p className="final-score">
            <b aria-hidden="true">{shown}</b>
            <span className="visually-hidden">{total}</span> points
          </p>
          {next && (
            <p className="muted">
              {next.min - total} more for {next.title}
            </p>
          )}
          <p className={`best${isNewBest ? ' new' : ''}`}>
            <Trophy aria-hidden="true" />
            {isNewBest ? 'New best score' : 'Best score'} <b>{best}</b>
          </p>
          <div className="button-row">
            <button className="button primary action" onClick={onPlayAgain}>
              <RotateCcw aria-hidden="true" />
              Play again
            </button>
            <button className="button action" onClick={onChangeSetup}>
              <SlidersHorizontal aria-hidden="true" />
              Change setup
            </button>
          </div>
        </section>

        <ol className="final-games">
          {results.map((result, i) => (
            <GameCard key={result.style} index={i} result={result} score={games[i]} />
          ))}
        </ol>
      </main>
      <footer className="dock">
        <StatLegend />
      </footer>
    </div>
  )
}

function GameCard({ index, result, score }: { index: number; result: GameResult; score: GameScore }) {
  const StyleIcon = STYLE_ICONS[result.style]
  const won = result.phases.filter((phase) => phase.outcome === 'WIN').length
  const details = [`${won} of ${PHASES.length} phases won`]
  if (result.sets.length > 0) details.push(result.sets.map((set) => set.name).join(' and ') + ' active')
  if (score.multiplier > 1) details.push(`win streak ×${score.multiplier.toFixed(2)}`)

  return (
    <li className="panel game-card" style={{ animationDelay: `${200 + index * 140}ms` }}>
      <span className="enemy-icon">
        <StyleIcon aria-hidden="true" />
      </span>
      <div>
        <h2>vs {ENEMIES[result.style].name}</h2>
        <p className="muted">{details.join(', ')}</p>
      </div>
      <div className="game-score">
        <b>+{score.total}</b>
        <span className={`pill ${result.outcome.toLowerCase()}`}>{GAME_TEXT[result.outcome]}</span>
      </div>
      <ul className="game-phases">
        {result.phases.map((phase, i) => {
          const Icon = PHASE_ICONS[phase.phase]
          return (
            <li key={phase.phase} className={phase.outcome.toLowerCase()}>
              <Icon aria-hidden="true" />
              <span>
                <span className="visually-hidden">{PHASES[i].name}: </span>
                {phase.outcome.toLowerCase()}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="tip">
        <Lightbulb aria-hidden="true" />
        <span>
          <b>Coach's tip</b> {result.tip.text}
        </span>
      </p>
    </li>
  )
}
