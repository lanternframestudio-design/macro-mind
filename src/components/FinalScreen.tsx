import { ENEMIES } from '../game/enemies.ts'
import type { GameResult } from '../game/engine.ts'
import { nextRank, rankFor, scoreMatch } from '../game/scoring.ts'
import { GAME_TEXT, OutcomeBadge } from './SimulationScreen.tsx'

interface Props {
  results: GameResult[]
  best: number
  isNewBest: boolean
  onPlayAgain: () => void
}

export function FinalScreen({ results, best, isNewBest, onPlayAgain }: Props) {
  const { games, total } = scoreMatch(results)
  const next = nextRank(total)

  return (
    <main className="stage final-screen">
      <div className="final-rank">
        <p className="kicker">Your rank</p>
        <h1>{rankFor(total).title}</h1>
        <p className="final-score">
          <strong>{total}</strong> points
        </p>
        <p>
          {isNewBest ? 'New best score on this device.' : `Best score on this device: ${best}.`}
          {next && ` ${next.min - total} more for ${next.title}.`}
        </p>
        <button className="cta" onClick={onPlayAgain}>
          Play again
        </button>
      </div>
      <ol className="final-games">
        {results.map((result, i) => (
          <li key={result.style}>
            <h2>vs {ENEMIES[result.style].name}</h2>
            <strong>+{games[i].total}</strong>
            <p>
              {GAME_TEXT[result.outcome]}
              {games[i].multiplier > 1 && `, win streak ×${games[i].multiplier.toFixed(2)}`}
              {result.sets.length > 0 && `. Sets: ${result.sets.map((set) => set.name).join(', ')}`}
            </p>
            <div className="final-phases">
              {result.phases.map((phase) => (
                <OutcomeBadge key={phase.phase} outcome={phase.outcome} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </main>
  )
}
