import type { MoveMode, PlayerEvent, PlayerState } from '../player/PlayerState';
import { ContinuousLayers } from './layers';
import * as sounds from './sounds';
import { createMaster, createNoise, type Stage, type Voice } from './synth';

/** More one-shots than this at once would only be mud. */
const MAX_VOICES = 14;
/** Touching down softer than this (a kerb, a stair) is just another step. */
const MIN_LANDING = 2;
const VOLUME_GLIDE = 0.03;

interface Output {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly stage: Stage;
  readonly layers: ContinuousLayers;
}

/** Every sound in the game, synthesised with the Web Audio API. */
export class AudioManager {
  /** Null until the first user gesture, and for good where audio is missing. */
  private output: Output | null = null;
  private disposed = false;
  private volume = 1;
  private readonly voices = new Set<Voice>();
  private mode: MoveMode = 'air';
  private wallSide: PlayerState['wallSide'] = 0;

  constructor() {
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (this.disposed) return;
    this.output ??= this.createOutput();
    const context = this.output?.context;
    // A refusal only means no gesture yet: the next unlock tries again.
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }

  /** 0..1 as shown on the slider. */
  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (!this.output) return;
    const { context, master } = this.output;
    master.gain.setTargetAtTime(this.masterGain, context.currentTime, VOLUME_GLIDE);
  }

  handleEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'step':
        this.play((stage) => this.mode === 'wallrun'
          ? sounds.wallStep(stage, this.wallSide, event.speed)
          : sounds.footstep(stage, event.foot, event.speed));
        break;
      case 'jump':
        this.play((stage) => sounds.jump(stage, event.from));
        break;
      case 'land':
        if (event.impact >= MIN_LANDING) this.play((stage) => sounds.landing(stage, event.impact));
        break;
      case 'wallStart':
        this.play((stage) => sounds.wallStart(stage, event.side));
        break;
      case 'slideStart':
      case 'vault':
      case 'mantle':
      case 'zipStart':
      case 'zipEnd':
        this.play(sounds[event.type]);
        break;
      case 'slideEnd':
      case 'wallEnd':
        break; // Heard as the continuous layer or the wall steps stopping.
    }
  }

  /** Continuous layers (wind, slide, cable). `active` is false when paused. */
  update(state: PlayerState, active: boolean, dt: number): void {
    this.mode = state.mode;
    this.wallSide = state.wallSide;
    const layers = this.output?.layers;
    if (active) layers?.update(state.mode, state.velocity.length(), dt);
    else layers?.silence();
  }

  checkpoint(): void {
    this.play(sounds.checkpointMotif);
  }

  finish(): void {
    this.play(sounds.finishMotif);
  }

  respawn(): void {
    this.play(sounds.respawnSwell);
  }

  ui(kind: 'hover' | 'click'): void {
    // A menu click is a user gesture too, so menus need not wait for a run.
    if (kind === 'click') this.unlock();
    this.play(kind === 'click' ? sounds.uiClick : sounds.uiHover);
  }

  dispose(): void {
    this.disposed = true;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.output?.context.close().catch(() => {});
    this.output = null;
    this.voices.clear();
  }

  /** Hearing is roughly logarithmic: squaring makes the slider feel even. */
  private get masterGain(): number {
    return this.volume ** 2;
  }

  private createOutput(): Output | null {
    if (typeof AudioContext === 'undefined') return null;
    try {
      const context = new AudioContext();
      const master = createMaster(context, context.destination, this.masterGain);
      const stage: Stage = { context, destination: master, noise: createNoise(context) };
      return { context, master, stage, layers: new ContinuousLayers(stage) };
    } catch {
      return null; // No usable audio device: the game simply stays silent.
    }
  }

  private play(sound: (stage: Stage) => Voice): void {
    // A suspended context would hoard sounds and play them all on waking.
    if (this.output?.context.state !== 'running' || this.voices.size >= MAX_VOICES) return;
    const voice = sound(this.output.stage);
    this.voices.add(voice);
    voice.onEnded = () => this.voices.delete(voice);
  }

  /** Hidden tabs get no frames, so update() cannot fade the layers there. */
  private readonly onVisibility = (): void => {
    if (document.hidden) this.output?.layers.silence();
  };
}
