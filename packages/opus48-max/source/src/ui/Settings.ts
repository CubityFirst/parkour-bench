import { CAMERA } from '../config';

export interface SettingsData {
  sensitivity: number; // 0..1 slider value
  reduceMotion: boolean;
  audio: boolean;
  bloom: boolean;
}

const KEY = 'rooftop-flow-settings';

const DEFAULTS: SettingsData = {
  sensitivity: 0.4,
  reduceMotion: false,
  audio: true,
  bloom: true,
};

/** Persistent user settings (localStorage), with helpers to map the 0..1
 *  sensitivity slider onto the camera's radians-per-pixel range. */
export class Settings {
  data: SettingsData;

  constructor() {
    this.data = { ...DEFAULTS };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
  }

  save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* ignore */
    }
  }

  /** Map the 0..1 slider to actual mouse sensitivity in rad/px. */
  get sensitivityRadians(): number {
    const t = this.data.sensitivity;
    return CAMERA.MOUSE_SENS_MIN + (CAMERA.MOUSE_SENS_MAX - CAMERA.MOUSE_SENS_MIN) * t;
  }

  get motionScale(): number {
    return this.data.reduceMotion ? 0.25 : 1;
  }
}
