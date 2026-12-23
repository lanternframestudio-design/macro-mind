import { ArrowRight, Binoculars } from 'lucide-react'
import { ENEMIES } from '../game/enemies.ts'
import type { StyleId } from '../game/engine.ts'
import { GAMES_PER_MATCH } from '../game/scoring.ts'
import { useRatedTimeout } from '../hooks/timing.ts'
import { StatLegend, TopBar } from './Brand.tsx'
import { EnemyCard } from './EnemyCard.tsx'

/** The draft opens by itself so a full game stays under a minute. */
const AUTO_START_MS = 5000

interface Props {
  game: number
  hintStyle: StyleId
  paused: boolean
  onHelp: () => void
  onReady: () => void
}

export function ScoutScreen({ game, hintStyle, paused, onHelp, onReady }: Props) {
  useRatedTimeout('scout', AUTO_START_MS, paused ? 0 : 1, onReady)

  return (
    <div className="screen">
      <TopBar onHelp={onHelp} />
      <main className="scout-body">
        <div className="scout-hint">
          <p className="eyebrow">
            <Binoculars aria-hidden="true" />
            Game {game} of {GAMES_PER_MATCH}: scouting hint
          </p>
          <h1>{ENEMIES[hintStyle].scoutHint}</h1>
          <p className="muted">Scouts are right about 70% of the time. Plan for a surprise.</p>
          <button
            className={`button primary action timed${paused ? ' paused' : ''}`}
            style={{ '--auto-start': `${AUTO_START_MS}ms` } as React.CSSProperties}
            onClick={onReady}
            autoFocus
          >
            <span>Build your plan</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <EnemyCard style={hintStyle} label="Scout's best guess" />
      </main>
      <footer className="dock">
        <StatLegend />
      </footer>
    </div>
  )
}
