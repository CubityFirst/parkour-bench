export interface Preferences {
  sensitivity: number
  reduced: boolean
  volume: number
  muted: boolean
  best: number | null
}

const storeKey = 'skyrush.meridian.v1'

export function loadPreferences(): Preferences {
  const values: Preferences = {
    sensitivity: 1, reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume: 0.65, muted: false, best: null,
  }
  try {
    const saved: Partial<Preferences> = JSON.parse(localStorage.getItem(storeKey) ?? '{}')
    if (typeof saved.sensitivity === 'number' && saved.sensitivity >= 0.25 && saved.sensitivity <= 2.5) values.sensitivity = saved.sensitivity
    if (typeof saved.reduced === 'boolean') values.reduced = saved.reduced
    if (typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) values.volume = saved.volume
    if (typeof saved.muted === 'boolean') values.muted = saved.muted
    if (typeof saved.best === 'number' && Number.isFinite(saved.best) && saved.best > 0) values.best = saved.best
  } catch { /* Local storage may be disabled in a private or embedded browser. */ }
  return values
}

export function savePreferences(data: Preferences) {
  try {
    localStorage.setItem(storeKey, JSON.stringify(data))
  } catch { /* Keep the current session playable without persistent storage. */ }
}

export function formatTime(seconds: number | null) {
  if (seconds === null) return '--:--.--'
  const ticks = Math.floor(seconds * 100 + 1e-6)
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(ticks / 6000)) + ':' + pad(Math.floor(ticks / 100) % 60) + '.' + pad(ticks % 100)
}
