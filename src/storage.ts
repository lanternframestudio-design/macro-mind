const BEST_SCORE = 'macro-mind.best-score'
const GUIDE_SEEN = 'macro-mind.guide-seen'
const SOUND = 'macroMind.sound'

// Storage can be unavailable (private browsing, locked-down kiosks). The game still works.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Nothing to do: the value just will not persist.
  }
}

export function loadBestScore(): number {
  const value = Number(read(BEST_SCORE))
  return Number.isFinite(value) ? value : 0
}

export const saveBestScore = (score: number) => write(BEST_SCORE, String(score))

export const isGuideSeen = () => read(GUIDE_SEEN) !== null
export const markGuideSeen = () => write(GUIDE_SEEN, '1')

/** Sound is on until someone turns it off. */
export const loadSoundOn = () => read(SOUND) !== 'off'
export const saveSoundOn = (on: boolean) => write(SOUND, on ? 'on' : 'off')
