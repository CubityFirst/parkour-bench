/**
 * Player-adjustable settings, persisted in localStorage. The menu edits them; the game, camera and
 * audio read them and subscribe to changes.
 */

export type CameraMotion = 'full' | 'reduced' | 'off';
export type QualityLevel = 'high' | 'medium' | 'low';

export interface SettingsData {
  /** Mouse look multiplier, 0.2 .. 3.0 (1.0 = default). */
  mouseSensitivity: number;
  invertY: boolean;
  /** How much the camera bobs, rolls, kicks and widens its field of view. */
  cameraMotion: CameraMotion;
  /** Base vertical field of view in degrees, 70 .. 100. */
  fieldOfView: number;
  /** 0 .. 1 */
  masterVolume: number;
  quality: QualityLevel;
  /**
   * While on, the game lowers `quality` by itself on a machine that cannot hold the frame rate. It goes off
   * the moment the player picks a quality by hand, so that their choice is kept.
   */
  autoQuality: boolean;
  /** When on, Shift is not needed: the player sprints whenever moving forward. */
  alwaysSprint: boolean;
}

export const DEFAULT_SETTINGS: Readonly<SettingsData> = Object.freeze({
  mouseSensitivity: 1.0,
  invertY: false,
  cameraMotion: 'full',
  fieldOfView: 75,
  masterVolume: 0.7,
  quality: 'high',
  autoQuality: true,
  alwaysSprint: false,
});

export const SETTINGS_LIMITS = {
  mouseSensitivity: { min: 0.2, max: 3.0, step: 0.05 },
  fieldOfView: { min: 70, max: 100, step: 1 },
  masterVolume: { min: 0, max: 1, step: 0.01 },
} as const;

/** Multiplier applied to every non-essential camera effect for each motion setting. */
export const CAMERA_MOTION_SCALE: Readonly<Record<CameraMotion, number>> = Object.freeze({
  full: 1,
  reduced: 0.4,
  off: 0,
});

/** Radians of camera rotation per pixel of mouse travel at sensitivity 1.0. */
export const BASE_LOOK_RADIANS_PER_PIXEL = 0.0022;

type Listener = (settings: Readonly<SettingsData>, changed: keyof SettingsData | null) => void;

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitize(raw: Partial<Record<keyof SettingsData, unknown>>): SettingsData {
  const d = DEFAULT_SETTINGS;
  const motion = raw.cameraMotion;
  const quality = raw.quality;
  return {
    mouseSensitivity: clampNumber(
      raw.mouseSensitivity,
      SETTINGS_LIMITS.mouseSensitivity.min,
      SETTINGS_LIMITS.mouseSensitivity.max,
      d.mouseSensitivity,
    ),
    invertY: typeof raw.invertY === 'boolean' ? raw.invertY : d.invertY,
    cameraMotion: motion === 'full' || motion === 'reduced' || motion === 'off' ? motion : d.cameraMotion,
    fieldOfView: clampNumber(
      raw.fieldOfView,
      SETTINGS_LIMITS.fieldOfView.min,
      SETTINGS_LIMITS.fieldOfView.max,
      d.fieldOfView,
    ),
    masterVolume: clampNumber(
      raw.masterVolume,
      SETTINGS_LIMITS.masterVolume.min,
      SETTINGS_LIMITS.masterVolume.max,
      d.masterVolume,
    ),
    quality: quality === 'high' || quality === 'medium' || quality === 'low' ? quality : d.quality,
    autoQuality: typeof raw.autoQuality === 'boolean' ? raw.autoQuality : d.autoQuality,
    alwaysSprint: typeof raw.alwaysSprint === 'boolean' ? raw.alwaysSprint : d.alwaysSprint,
  };
}

export class Settings {
  private data: SettingsData;
  private readonly listeners = new Set<Listener>();

  constructor(private readonly storageKey: string) {
    this.data = sanitize(this.read());
  }

  get value(): Readonly<SettingsData> {
    return this.data;
  }

  /** Camera-effect multiplier for the current motion setting (1, 0.4 or 0). */
  get motionScale(): number {
    return CAMERA_MOTION_SCALE[this.data.cameraMotion];
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    const next = sanitize({ ...this.data, [key]: value });
    if (next[key] === this.data[key]) return;
    this.data = next;
    this.write();
    for (const listener of this.listeners) listener(this.data, key);
  }

  reset(): void {
    this.data = { ...DEFAULT_SETTINGS };
    this.write();
    for (const listener of this.listeners) listener(this.data, null);
  }

  /** Subscribe to changes. Returns an unsubscribe function. */
  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private read(): Partial<Record<keyof SettingsData, unknown>> {
    try {
      const text = globalThis.localStorage?.getItem(this.storageKey);
      if (!text) return {};
      const parsed: unknown = JSON.parse(text);
      return parsed && typeof parsed === 'object' ? (parsed as Partial<Record<keyof SettingsData, unknown>>) : {};
    } catch {
      return {}; // storage blocked or corrupted: fall back to defaults
    }
  }

  private write(): void {
    try {
      globalThis.localStorage?.setItem(this.storageKey, JSON.stringify(this.data));
    } catch {
      // storage may be unavailable (private mode, sandboxed frame); settings then last for the session
    }
  }
}
