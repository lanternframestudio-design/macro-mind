const KEY = 'macro-mind.best-score'

// Storage can be unavailable (private browsing, locked-down kiosks). The game still works.
export function loadBestScore(): number {
  try {
    const value = Number(localStorage.getItem(KEY))
    return Number.isFinite(value) ? value : 0
  } catch {
    return 0
  }
}

export function saveBestScore(score: number) {
  try {
    localStorage.setItem(KEY, String(score))
  } catch {
    // Nothing to do: the score just will not persist.
  }
}
