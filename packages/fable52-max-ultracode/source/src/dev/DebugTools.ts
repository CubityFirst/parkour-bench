/**
 * Console handle for development and automated checks. Loaded only when the page is opened with
 * `?debug`. Lets a script start a run, place the player, hold inputs and step the simulation
 * deterministically without touching the real keyboard or mouse.
 */
import type { Game } from '../game/Game';
import { emptyInput, type InputFrame, type PlayerEvent } from '../player/PlayerTypes';
import { TUNING } from '../player/Tuning';

export interface DebugSnapshot {
  phase: string;
  time: number;
  checkpoint: number;
  respawns: number;
  pos: [number, number, number];
  vel: [number, number, number];
  speed: number;
  yaw: number;
  pitch: number;
  mode: string;
  grounded: boolean;
  hullHeight: number;
  flow: number;
  interactHint: string;
  pointerLocked: boolean;
  drawCalls: number;
  triangles: number;
}

export interface DebugTools {
  game: Game;
  snapshot(): DebugSnapshot;
  /** Same as pressing Start Game. */
  start(): void;
  /** Stop or restart the real-time simulation; rendering continues. */
  freeze(frozen: boolean): void;
  teleport(x: number, y: number, z: number, yaw?: number, pitch?: number): void;
  look(yaw: number, pitch: number): void;
  /** Hold these inputs in the real-time loop (null gives control back to the keyboard). */
  hold(input: Partial<InputFrame> | null): void;
  /**
   * Step `seconds` of fixed ticks right now with the given inputs held. Edge flags
   * (jumpPressed, slidePressed, interactPressed) fire on the first tick only.
   */
  simulate(seconds: number, input?: Partial<InputFrame>): DebugSnapshot;
  /**
   * Run `callback` before every tick of a live run (null stops it): a script can steer from there
   * with look() and hold(), tick by tick, while the game runs in real time.
   */
  eachTick(callback: (() => void) | null): void;
  /** Player events seen since the last call. */
  takeEvents(): PlayerEvent['type'][];
  /**
   * Draw one frame now. `dt` is the time since the last frame as the camera and the body see it (default 0).
   * While the page is frozen its own loop draws with dt 0, so freeze(true), simulate(...) and render(1 / 60)
   * step the whole picture at simulated time.
   */
  render(dt?: number): void;
}

const round = (v: number): number => Math.round(v * 1000) / 1000;

export function installDebugTools(game: Game): DebugTools {
  const seen: PlayerEvent['type'][] = [];
  game.debugEventTap = (event) => {
    if (seen.length < 4096) seen.push(event.type);
  };

  const tools: DebugTools = {
    game,
    snapshot() {
      const s = game.player.state;
      const stats = game.pipeline.stats;
      return {
        phase: game.phase,
        time: round(game.run.elapsed),
        checkpoint: game.checkpoints.activeId,
        respawns: game.run.respawns,
        pos: [round(s.pos.x), round(s.pos.y), round(s.pos.z)],
        vel: [round(s.vel.x), round(s.vel.y), round(s.vel.z)],
        speed: round(s.speed),
        yaw: round(s.yaw),
        pitch: round(s.pitch),
        mode: s.mode,
        grounded: s.grounded,
        hullHeight: s.hullHeight,
        flow: round(s.flow),
        interactHint: s.interactHint,
        pointerLocked: game.pointerLock.locked,
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
      };
    },
    start() {
      game.startRun();
    },
    freeze(frozen) {
      game.debugFrozen = frozen;
    },
    teleport(x, y, z, yaw = 0, pitch = 0) {
      game.player.respawn({ x, y, z }, yaw, pitch);
      game.view.reset(game.player.state);
      game.body.reset();
    },
    look(yaw, pitch) {
      const s = game.player.state;
      game.player.addLook(yaw - s.yaw, pitch - s.pitch);
    },
    hold(input) {
      game.input.setOverride(input ? { ...emptyInput(), ...input } : null);
    },
    simulate(seconds, input = {}) {
      const ticks = Math.max(1, Math.round(seconds / TUNING.FIXED_DT));
      game.input.setOverride({ ...emptyInput(), ...input });
      for (let i = 0; i < ticks; i++) game.debugTick();
      game.input.setOverride(null);
      return tools.snapshot();
    },
    eachTick(callback) {
      game.debugBeforeTick = callback;
    },
    takeEvents() {
      return seen.splice(0, seen.length);
    },
    render(dt = 0) {
      game.debugRender(dt);
    },
  };

  (window as unknown as { __game: DebugTools }).__game = tools;
  return tools;
}
