import { Game } from './game/Game';
import { PHYS } from './player/PlayerPhysics';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new Game(canvas);

/**
 * Small read-mostly debug surface used by the headless test harness
 * (tests/headless.mjs). It never intercepts input: normal keyboard/mouse
 * controls remain fully in charge of the game.
 */
export interface DebugAPI {
  version: string;
  readonly phase: string;
  readonly playerState: string;
  readonly pos: { x: number; y: number; z: number };
  readonly vel: { x: number; y: number; z: number };
  readonly speed: number;
  readonly onGround: boolean;
  readonly height: number;
  readonly x: number;
  readonly yaw: number;
  readonly timer: number;
  readonly checkpoint: number;
  readonly checkpoints: number;
  readonly locked: boolean;
  readonly best: number | null;
  readonly errors: string[];
  teleport(x: number, y: number, z: number, yaw?: number): void;
  probeVault(): { to: { x: number; y: number; z: number }; arc: number } | null;
  probeRay(): { dist: number; top: number; ny: number; tag?: string } | null;
  bodyInfo(): Record<string, unknown>;
  pushes(): Array<{ axis: number; tag?: string; from: number; to: number; delta: number }>;
  start(): void;
  pause(): void;
  resume(): void;
  restartCheckpoint(): void;
  quit(): void;
}

const errors: string[] = [];
window.addEventListener('error', (e) => errors.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

const api: DebugAPI = {
  version: '1.0.0',
  get phase() {
    return game.phase;
  },
  get playerState() {
    return game.player.state;
  },
  get pos() {
    const p = game.player.pos;
    return { x: p.x, y: p.y, z: p.z };
  },
  get vel() {
    const v = game.player.vel;
    return { x: v.x, y: v.y, z: v.z };
  },
  get speed() {
    return game.player.speed;
  },
  get onGround() {
    return game.player.onGround;
  },
  get height() {
    return game.player.height;
  },
  get x() {
    return game.player.pos.x;
  },
  get yaw() {
    return game.player.yaw;
  },
  get timer() {
    return game.runTime;
  },
  get checkpoint() {
    return game.checkpoints.index;
  },
  get checkpoints() {
    return game.checkpoints.total;
  },
  get locked() {
    return game.input.locked;
  },
  get best() {
    return Number(localStorage.getItem('rooftopflow.best')) || null;
  },
  get errors() {
    return errors;
  },
  teleport: (x, y, z, yaw) => game.player.teleport(x, y, z, yaw),
  probeVault: () => {
    const p = game.parkour.planVault(game.player.pos, game.player.facing, game.player.speed);
    return p ? { to: { x: p.to.x, y: p.to.y, z: p.to.z }, arc: p.arc } : null;
  },
  probeRay: () => {
    const origin = game.player.pos.clone();
    origin.y += 0.55;
    const h = game.world.raycast(origin, game.player.facing, 1.35);
    return h ? { dist: h.dist, top: h.box.maxY, ny: h.normal.y, tag: h.box.tag } : null;
  },
  bodyInfo: () => game.bodyView.debugInfo(),
  pushes: () => game.player.pushLog.slice(),
  start: () => game.startRun(),
  pause: () => game.pause(),
  resume: () => game.resume(),
  restartCheckpoint: () => game.respawn(),
  quit: () => game.quitToMenu(),
};

declare global {
  interface Window {
    __ROOFTOP_FLOW__?: DebugAPI;
    __RF_CONST__?: typeof PHYS;
  }
}
window.__ROOFTOP_FLOW__ = api;
window.__RF_CONST__ = PHYS;
