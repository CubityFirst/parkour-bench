export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Multiplier applied to base mouse look speed. */
  sensitivity: number;
  /** Scales head-bob, roll, landing kick and camera tilt. */
  reducedMotion: boolean;
}

export interface SectionInfo {
  index: number;
  name: string;
  objective: string;
}

export const SECTIONS: SectionInfo[] = [
  { index: 1, name: 'FIRST STEPS', objective: 'Sprint, vault and slide through the warm-up roof.' },
  { index: 2, name: 'ROOFTOP JUMPS', objective: 'Sprint across the gaps. Keep your momentum.' },
  { index: 3, name: 'LOW CLEARANCE', objective: 'Slide under the ventilation ducts.' },
  { index: 4, name: 'WALL RUN', objective: 'Run the red wall to cross the wide gap.' },
  { index: 5, name: 'FLOW STATE', objective: 'Vault. Wall run. Vault. Slide. Chain it all.' },
  { index: 6, name: 'FINAL SPRINT', objective: 'Three jumps to the finish arch.' },
];

export const TOTAL_CHECKPOINTS = 5;

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
};

const SETTINGS_KEY = 'rooftop-flow.settings.v1';
const BEST_TIME_KEY = 'rooftop-flow.best-time.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const sensitivity = Number(parsed.sensitivity);
    return {
      sensitivity: Number.isFinite(sensitivity) ? Math.min(2.4, Math.max(0.4, sensitivity)) : 1,
      reducedMotion: parsed.reducedMotion === true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Private browsing / storage disabled: settings still work for this session.
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    if (!raw) return null;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(time: number): void {
  try {
    localStorage.setItem(BEST_TIME_KEY, time.toFixed(3));
  } catch {
    // Ignore storage errors.
  }
}
