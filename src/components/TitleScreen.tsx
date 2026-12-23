import { Binoculars, Coins, Play, Swords, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BattleMap } from '../battle/BattleMap.tsx'
import type { ScenePhase } from '../battle/choreography.ts'
import type { ItemId } from '../game/items.ts'
import { StatLegend, TopBar } from './Brand.tsx'

const TOUR: readonly ScenePhase[] = ['start', 'early', 'dragon', 'baron', 'final']
const TOUR_STEP_MS = 2600
const TOUR_PICKS: ReadonlySet<ItemId> = new Set<ItemId>(['split-push', 'teleport-join', 'ward-early', 'control-ward'])
const NO_OUTCOMES = {}

const TUTORIAL = [
  { icon: Binoculars, text: 'Read the scout report. It is right about 70% of the time.' },
  { icon: Coins, text: 'Spend 10 points on your game plan before the 30 seconds run out.' },
  { icon: Swords, text: 'Watch four phases play out and see why you won or lost each one.' },
]

interface Props {
  best: number
  onHelp: () => void
  onStart: () => void
}

export function TitleScreen({ best, onHelp, onStart }: Props) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => (s + 1) % TOUR.length), TOUR_STEP_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="screen">
      <TopBar onHelp={onHelp} />
      <main className="title-body">
        <div className="title-copy">
          <h1>
            Macro Mind
            <span>Draft Day Scrim</span>
          </h1>
          <ol className="tutorial">
            {TUTORIAL.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon aria-hidden="true" />
                {text}
              </li>
            ))}
          </ol>
          <div className="title-actions">
            <button className="button primary action" onClick={onStart}>
              <Play aria-hidden="true" />
              Start
            </button>
            {best > 0 && (
              <p className="best">
                <Trophy aria-hidden="true" />
                Best score <b>{best}</b>
              </p>
            )}
          </div>
        </div>
        <div className="scene title-scene">
          <BattleMap
            phase={TOUR[step]}
            previous={TOUR[Math.max(0, step - 1)]}
            picks={TOUR_PICKS}
            style="teamfight"
            stage="move"
            outcomes={NO_OUTCOMES}
          />
        </div>
        <p className="legal">
          Unofficial fan-made game. Not affiliated with or endorsed by Riot Games or Cloud9.
        </p>
      </main>
      <footer className="dock">
        <StatLegend />
      </footer>
    </div>
  )
}
