/**
 * Every sound of the game on one audio context: the mix, the continuous layers, and the
 * one-shots for player events and cues.
 *
 * The engine does not care what kind of context it is given. On an AudioContext it is the live
 * sound of the game; on an OfflineAudioContext the same code renders any sound to a buffer, which
 * is how levels and spectra are measured.
 */
import { createRng } from '../core/math';
import type { PlayerEvent, PlayerState } from '../player/PlayerTypes';
import { ContinuousLayers } from './ContinuousLayers';
import { playCue } from './CueSounds';
import type { AudioCue } from './CueSounds';
import { playFootstep } from './FootstepSounds';
import { Mixer } from './Mixer';
import { playAirStep, playBonk, playJump, playLanding, playMantle, playVault, playWallCatch, playWallJump } from './MoveSounds';
import { NoiseBank } from './NoiseBank';
import type { SynthKit } from './Parts';
import { VOICE_PRIORITY, VoicePool } from './Voice';
import type { Voice, VoicePriority } from './Voice';

export interface SoundEngineOptions {
  /** Where the finished mix goes (default: the context's own destination). */
  destination?: AudioNode;
  /** Noise buffers to share with other engines (default: a bank of this engine's own). */
  noise?: NoiseBank;
  /** Seed of the variation between repeats of a sound. */
  seed?: number;
}

/** A snapshot of what the engine holds, for leak checks. */
export interface EngineStats {
  /** One-shot voices not yet released. */
  voices: number;
  /** Audio nodes owned by those voices. */
  voiceNodes: number;
  /** Audio nodes that live as long as the engine: the mix and the continuous layers. */
  persistentNodes: number;
  /** Counts since the engine was created. */
  voicesStarted: number;
  voicesCut: number;
  voicesRefused: number;
}

/** Most one-shots that may sound at once. Ordinary play needs five or six. */
const MAX_VOICES = 14;
/**
 * One-shots start this far ahead of the audio clock. The clock read on the main thread is the
 * start of a render block that may already be under way, and an envelope has to begin in the
 * future to be rendered whole.
 */
const SCHEDULE_AHEAD = 0.005;
const VOLUME_FADE = 0.06;
/** Scraping along a wall can report an impact every tick; one thud is enough. */
const BONK_MIN_INTERVAL = 0.12;
/** A footfall this soon after a touchdown is that touchdown; a second sound would only flam. */
const STEP_GAP_AFTER_LANDING = 0.07;
const DEFAULT_SEED = 1371649392;

export class SoundEngine {
  readonly mixer: Mixer;
  readonly layers: ContinuousLayers;

  private readonly pool: VoicePool;
  private readonly kit: SynthKit;
  private lastBonkTime = -Infinity;
  private lastLandingTime = -Infinity;

  constructor(readonly context: BaseAudioContext, options: SoundEngineOptions = {}) {
    const noise = options.noise ?? new NoiseBank(context.sampleRate);
    this.kit = { context, noise, random: createRng(options.seed ?? DEFAULT_SEED) };
    this.mixer = new Mixer(context, options.destination ?? context.destination);
    this.layers = new ContinuousLayers(context, noise, this.mixer.effectsBus, this.mixer.ambienceBus);
    this.pool = new VoicePool(context, MAX_VOICES);
  }

  /** The earliest moment a new one-shot can start and still be rendered whole. */
  get nextStartTime(): number {
    return this.context.currentTime + SCHEDULE_AHEAD;
  }

  get stats(): EngineStats {
    return {
      voices: this.pool.activeVoices,
      voiceNodes: this.pool.activeNodes,
      persistentNodes: this.mixer.nodeCount + this.layers.nodeCount,
      voicesStarted: this.pool.started,
      voicesCut: this.pool.cut,
      voicesRefused: this.pool.refused,
    };
  }

  /** Master volume as a slider position 0..1. `immediate` skips the short fade. */
  setMasterVolume(volume: number, immediate = false): void {
    this.mixer.setVolume(volume, immediate ? 0 : VOLUME_FADE);
  }

  /** The sound of one movement event, starting at `time` on the audio clock. */
  playerEvent(event: PlayerEvent, state: Readonly<PlayerState>, time = this.nextStartTime): void {
    const kit = this.kit;
    let voice: Voice | null;
    switch (event.type) {
      case 'footstep':
        if (time - this.lastLandingTime < STEP_GAP_AFTER_LANDING) return;
        voice = this.movementVoice(time, VOICE_PRIORITY.step);
        if (voice) {
          playFootstep(kit, voice, time, {
            surface: event.surface,
            speed: event.speed,
            foot: event.foot,
            onWall: event.onWall,
            wallSide: state.wallSide,
          });
        }
        return;
      case 'jump':
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playJump(kit, voice, time, event.fromSlide);
        return;
      case 'wallJump':
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playWallJump(kit, voice, time, event.side);
        return;
      case 'land':
        this.lastLandingTime = time;
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) {
          playLanding(kit, voice, time, {
            impact: event.impact,
            severity: event.severity,
            surface: event.surface,
            intoSlide: event.intoSlide,
            speed: state.speed,
          });
        }
        return;
      case 'slideStart':
        this.layers.slideStarted(event.speed, time);
        return;
      case 'slideEnd':
        this.layers.slideEnded(time);
        return;
      case 'wallRunStart':
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playWallCatch(kit, voice, time, event.side);
        return;
      case 'wallRunEnd':
        // The friction layer follows the movement mode, and whatever ended the run (a jump, a
        // landing) brings its own sound.
        return;
      case 'vault':
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playVault(kit, voice, time, event.height, event.duration);
        return;
      case 'mantle':
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playMantle(kit, voice, time, event.height, event.duration);
        return;
      case 'airStep':
        voice = this.movementVoice(time, VOICE_PRIORITY.step);
        if (voice) playAirStep(kit, voice, time);
        return;
      case 'bonk':
        if (time - this.lastBonkTime < BONK_MIN_INTERVAL) return;
        this.lastBonkTime = time;
        voice = this.movementVoice(time, VOICE_PRIORITY.move);
        if (voice) playBonk(kit, voice, time, event.speed);
        return;
    }
  }

  /** A chime or an interface tick, starting at `time` on the audio clock. */
  cue(cue: AudioCue, time = this.nextStartTime): void {
    const voice = this.pool.acquire(this.mixer.interfaceBus, time, VOICE_PRIORITY.cue);
    if (voice) playCue(this.kit, voice, time, cue);
  }

  /**
   * Drives the continuous layers from the player state and releases one-shots that have
   * finished. Call once per rendered frame; `live` is false in menus and while paused.
   */
  update(state: Readonly<PlayerState>, dt: number, live: boolean): void {
    // Read once and handed on: the whole frame agrees on the time, and each read of the clock
    // costs a boxed number.
    const now = this.context.currentTime;
    this.pool.reap(now);
    this.layers.update(state, dt, live, now);
  }

  /** Fades the continuous layers out without waiting for another frame. */
  silenceLayers(): void {
    this.layers.silence();
  }

  /** Stops every source and disconnects every node. The context itself is left to its owner. */
  dispose(): void {
    this.pool.dispose();
    this.layers.dispose();
    this.mixer.dispose();
  }

  private movementVoice(time: number, priority: VoicePriority): Voice | null {
    return this.pool.acquire(this.mixer.effectsBus, time, priority);
  }
}
