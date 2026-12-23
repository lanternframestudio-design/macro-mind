import { useEffect, useState } from 'react'
import { playSound } from './audio.ts'
import { DraftScreen } from './components/DraftScreen.tsx'
import { FinalScreen } from './components/FinalScreen.tsx'
import { Guide } from './components/Guide.tsx'
import { ScoutScreen } from './components/ScoutScreen.tsx'
import { SimulationScreen } from './components/SimulationScreen.tsx'
import { TitleScreen } from './components/TitleScreen.tsx'
import { createMatch, type Matchup } from './game/enemies.ts'
import { playGame, type GameResult } from './game/engine.ts'
import type { ItemId } from './game/items.ts'
import { GAMES_PER_MATCH, scoreMatch } from './game/scoring.ts'
import { isGuideSeen, loadBestScore, markGuideSeen, saveBestScore } from './storage.ts'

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
  const [speed, setSpeed] = useState<1 | 2>(1)
  const [guideOpen, setGuideOpen] = useState(false)

  // Braces matter: newer browsers return a promise here, which is not a valid cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  function startMatch() {
    setMatch(createMatch(GAMES_PER_MATCH))
    setResults([])
    setScreen({ name: 'scout' })
  }

  function openDraft() {
    setScreen({ name: 'draft' })
    // The guide points at parts of the draft, so that is where newcomers first see it.
    if (!isGuideSeen()) setGuideOpen(true)
  }

  function closeGuide() {
    markGuideSeen()
    setGuideOpen(false)
  }

  function startSimulation(picks: ItemId[], dropped: ItemId[]) {
    playSound('start')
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
      playSound('best')
    }
    setScreen({ name: 'final', isNewBest })
  }

  const openGuide = () => setGuideOpen(true)

  function renderScreen() {
    switch (screen.name) {
      case 'title':
        return <TitleScreen best={best} onHelp={openGuide} onStart={startMatch} />
      case 'scout':
        return (
          <ScoutScreen
            game={results.length + 1}
            hintStyle={match[results.length].hintStyle}
            paused={guideOpen}
            onHelp={openGuide}
            onReady={openDraft}
          />
        )
      case 'draft':
        return (
          <DraftScreen
            game={results.length + 1}
            hintStyle={match[results.length].hintStyle}
            paused={guideOpen}
            onHelp={openGuide}
            onStart={startSimulation}
          />
        )
      case 'simulation':
        return (
          <SimulationScreen
            results={results}
            matchup={match[results.length - 1]}
            dropped={screen.dropped}
            paused={guideOpen}
            speed={speed}
            onSpeed={setSpeed}
            onHelp={openGuide}
            onContinue={continueMatch}
          />
        )
      case 'final':
        return (
          <FinalScreen
            results={results}
            best={best}
            isNewBest={screen.isNewBest}
            onHelp={openGuide}
            onPlayAgain={startMatch}
            onChangeSetup={() => {
              startMatch()
              openDraft()
            }}
          />
        )
    }
  }

  return (
    <>
      {renderScreen()}
      {guideOpen && <Guide onClose={closeGuide} />}
    </>
  )
}
