export type GameMode =
  | "menu"
  | "playing"
  | "paused"
  | "unfocused"
  | "finished";

export interface GameSettings {
  sensitivity: number;
  cameraMotion: boolean;
}

export class GameState {
  mode: GameMode = "menu";
  runTime = 0;
  bestTime: number | null = null;
  lastCheckpointTime = 0;
  // -1 = no checkpoint reached yet (respawn at start); 0,1,... = checkpoint index
  activeCheckpoint = -1;
  settings: GameSettings;

  constructor() {
    this.settings = {
      sensitivity: this.loadNumber("rf.sens", 1),
      cameraMotion: this.loadBool("rf.motion", true),
    };
    this.bestTime = this.loadNumberOrNull("rf.best");
  }

  saveSettings(): void {
    localStorage.setItem("rf.sens", String(this.settings.sensitivity));
    localStorage.setItem("rf.motion", this.settings.cameraMotion ? "1" : "0");
  }

  commitBest(time: number): { pb: boolean; delta: number | null } {
    const prev = this.bestTime;
    if (prev == null || time < prev) {
      this.bestTime = time;
      localStorage.setItem("rf.best", String(time));
      return { pb: true, delta: prev == null ? null : time - prev };
    }
    return { pb: false, delta: time - prev };
  }

  reset(): void {
    this.runTime = 0;
    this.lastCheckpointTime = 0;
    this.activeCheckpoint = -1;
  }

  private loadNumber(key: string, fallback: number): number {
    const v = localStorage.getItem(key);
    if (v == null) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  private loadNumberOrNull(key: string): number | null {
    const v = localStorage.getItem(key);
    if (v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  private loadBool(key: string, fallback: boolean): boolean {
    const v = localStorage.getItem(key);
    if (v == null) return fallback;
    return v === "1";
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const whole = Math.floor(s);
  const cents = Math.floor((s - whole) * 100);
  return (
    (m < 10 ? "0" : "") + m + ":" +
    (whole < 10 ? "0" : "") + whole + "." +
    (cents < 10 ? "0" : "") + cents
  );
}
