/** Contracts between the game loop and the DOM interface. */
import type { MoveMode } from '../player/types.ts';
import type { Settings } from '../game/Settings.ts';

export interface HudFrame {
  /** Run time in seconds. */
  time: number;
  /** Has the clock started? */
  running: boolean;
  /** Horizontal speed in m/s. */
  speed: number;
  /** 0..1 momentum built by sustained sprinting. */
  flow: number;
  mode: MoveMode;
  /** Contextual action prompt, e.g. "E  VAULT", or null. */
  prompt: string | null;
  /** Tutorial hint for the current area, or null. */
  hint: string | null;
  /** Latest checkpoint index reached and the total number of checkpoints (including the start). */
  checkpoint: number;
  checkpointCount: number;
}

export interface FinishResult {
  time: number;
  /** Best time after this run was taken into account. */
  best: number;
  isNewBest: boolean;
  /** Previous best, or null on the first completion. */
  previousBest: number | null;
  falls: number;
  topSpeed: number;
  splits: { name: string; time: number; delta: number | null }[];
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuitToMenu(): void;
  /** The menu mutates a copy and hands it back whenever a control changes. */
  onSettingsChange(settings: Settings): void;
  onToggleFullscreen(): void;
  /** Any button press, for the interface sound. */
  onClick(): void;
}

/** `new HUD(root)` in ui/HUD.ts */
export interface HudView {
  setVisible(visible: boolean): void;
  update(frame: HudFrame, dt: number): void;
  /** `delta` is against the best run's split, negative when ahead. */
  checkpoint(name: string, time: number, delta: number | null): void;
  /** Brief screen wash after a fall or manual restart. */
  respawnFlash(reason: 'fall' | 'manual'): void;
  reset(): void;
}

/** `new Menu(root, settings, callbacks)` in ui/Menu.ts */
export interface MenuView {
  showMain(bestTime: number | null): void;
  showPause(): void;
  showFinish(result: FinishResult): void;
  hide(): void;
  /** Shown in the pause menu when the browser refused pointer lock and another click is needed. */
  setNotice(text: string | null): void;
  /** True while any screen is showing. */
  readonly open: boolean;
}
