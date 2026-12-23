import { useEffect, useState } from 'react'
import { PHASES } from '../game/engine.ts'
import { TacticalBoard } from './TacticalBoard.tsx'

export function TitleScreen({ best, onStart }: { best: number; onStart: () => void }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => (s + 1) % PHASES.length), 2600)
    return () => clearInterval(timer)
  }, [])

  return (
    <main className="stage title-screen">
      <div className="title-copy">
        <h1>
          Macro Mind
          <span>Draft Day Scrim</span>
        </h1>
        <ol className="tutorial">
          <li>Read the scout report. It is right about 70% of the time.</li>
          <li>Spend 10 points on your game plan before the 30 seconds run out.</li>
          <li>Watch four phases play out and see why you won or lost each one.</li>
        </ol>
        <div className="title-actions">
          <button className="cta" onClick={onStart}>
            Start
          </button>
          {best > 0 && (
            <p className="best">
              Best score <strong>{best}</strong>
            </p>
          )}
        </div>
      </div>
      <TacticalBoard phase={PHASES[step].id} />
      <p className="legal">
        Unofficial fan-made game. Not affiliated with or endorsed by Riot Games or Cloud9.
      </p>
    </main>
  )
}
