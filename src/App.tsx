import { useEffect, useState } from 'react'
import { loadBestScore, saveBestScore } from './bestScore.ts'
import { DraftScreen } from './components/DraftScreen.tsx'
import { FinalScreen } from './components/FinalScreen.tsx'
import { ScoutScreen } from './components/ScoutScreen.tsx'
import { SimulationScreen } from './components/SimulationScreen.tsx'
import { TitleScreen } from './components/TitleScreen.tsx'
import { createMatch, type Matchup } from './game/enemies.ts'
import { playGame, type GameResult } from './game/engine.ts'
import type { ItemId } from './game/items.ts'
import { GAMES_PER_MATCH, scoreMatch } from './game/scoring.ts'

type Screen =
  | { name: 'title' }
  | { name: 'scout' }
  | { name: 'draft' }
  | { name: 'simulation'; dropped: ItemId[] }
  | { name: 'final'; isNewBest: boolean }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'title' })
  const [match, setMatch] = useState<Matchup[]>([])
  const [results, setResults] = useState<GameResult[]>([])
  const [best, setBest] = useState(loadBestScore)

  // Braces matter: newer browsers return a promise here, which is not a valid cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  function startMatch() {
    setMatch(createMatch(GAMES_PER_MATCH))
    setResults([])
    setScreen({ name: 'scout' })
  }

  function lockIn(picks: ItemId[], dropped: ItemId[]) {
    setResults([...results, playGame(picks, match[results.length].style)])
    setScreen({ name: 'simulation', dropped })
  }

  function continueMatch() {
    if (results.length < GAMES_PER_MATCH) {
      setScreen({ name: 'scout' })
      return
    }
    const { total } = scoreMatch(results)
    const isNewBest = total > best
    if (isNewBest) {
      setBest(total)
      saveBestScore(total)
    }
    setScreen({ name: 'final', isNewBest })
  }

  switch (screen.name) {
    case 'title':
      return <TitleScreen best={best} onStart={startMatch} />
    case 'scout':
      return (
        <ScoutScreen
          game={results.length + 1}
          hintStyle={match[results.length].hintStyle}
          onReady={() => setScreen({ name: 'draft' })}
        />
      )
    case 'draft':
      return (
        <DraftScreen
          game={results.length + 1}
          hintStyle={match[results.length].hintStyle}
          onLockIn={lockIn}
        />
      )
    case 'simulation':
      return (
        <SimulationScreen
          results={results}
          matchup={match[results.length - 1]}
          dropped={screen.dropped}
          onContinue={continueMatch}
        />
      )
    case 'final':
      return (
        <FinalScreen
          results={results}
          best={best}
          isNewBest={screen.isNewBest}
          onPlayAgain={startMatch}
        />
      )
  }
}
