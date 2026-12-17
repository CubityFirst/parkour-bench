import type { PlayerEventMap, PlayerEventName } from '../core/types';
import { MovementConfig } from '../player/MovementConfig';

/**
 * Anything that exposes the player's events. Declared structurally so this module does
 * not depend on the PlayerController class.
 */
export interface PlayerEventSource {
  on<K extends PlayerEventName>(name: K, callback: (payload: PlayerEventMap[K]) => void): unknown;
}

interface LoopVoice {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  /** Extra always-running nodes owned by the voice (tremolo LFO etc.). */
  extras: AudioNode[];
}

interface NoiseBurst {
  duration: number;
  peak: number;
  type: BiquadFilterType;
  freq: number;
  /** Filter sweeps to this frequency over the burst. */
  freqEnd?: number;
  q?: number;
  attack?: number;
  rate?: number;
  delay?: number;
}

interface Tone {
  type: OscillatorType;
  freq: number;
  /** Pitch glides to this frequency over the note. */
  freqEnd?: number;
  duration: number;
  peak: number;
  attack?: number;
  delay?: number;
}

const SILENCE = 0.0001;
const NOISE_SECONDS = 2;

const SLIDE_LEVEL = 0.12;
const WALL_RUN_LEVEL = 0.065;
const WIND_MAX_LEVEL = 0.1;
/** Wind is silent below a jog and reaches full strength around a boosted slide. */
const WIND_START_SPEED = 4;
const WIND_FULL_SPEED = MovementConfig.slideMaxSpeed + 1.5;

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Every sound in the game, synthesised with the Web Audio API - no asset files.
 *
 * Graph:  one-shots / loops -> gameBus -+
 *                         ui + chimes -> uiBus -+-> master (volume) -> destination
 *
 * suspend() silences the game bus only, so menu clicks and the finish jingle still play
 * while the simulation is paused. Nothing is created until resume() is called from a
 * user gesture; before that every method is a silent no-op.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gameBus: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private wind: LoopVoice | null = null;
  private slide: LoopVoice | null = null;
  private wallRun: LoopVoice | null = null;

  private volume: number;
  private paused = false;
  private unavailable = false;
  private sliding = false;
  private wallRunning = false;
  private lastWindSpeed = -1;
  private lastFootstepAt = 0;

  constructor(volume = 0.7) {
    this.volume = clamp01(volume);
  }

  /** True once the AudioContext exists (i.e. after the first successful resume()). */
  get isReady(): boolean {
    return this.ctx !== null;
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                            */
  /* ------------------------------------------------------------------ */

  /**
   * Call from a user gesture (click / key press). The first call builds the audio graph;
   * later calls un-pause game sounds and wake the context if the browser suspended it.
   */
  resume(): void {
    this.paused = false;
    if (!this.ctx) this.create();
    const ctx = this.ctx;
    if (!ctx || !this.gameBus) return;
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
    this.gameBus.gain.setTargetAtTime(1, ctx.currentTime, 0.04);
  }

  /** Pause: fades out all gameplay sound (loops included). UI sounds keep working. */
  suspend(): void {
    this.paused = true;
    this.stopLoops();
    if (this.ctx && this.gameBus) {
      this.gameBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  /** Master volume, 0..1 (bind this to the volume setting). */
  setVolume(volume: number): void {
    this.volume = clamp01(Number.isFinite(volume) ? volume : 0);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.masterLevel(), this.ctx.currentTime, 0.03);
    }
  }

  /** Stops every loop and releases the AudioContext. */
  dispose(): void {
    for (const voice of [this.wind, this.slide, this.wallRun]) {
      if (!voice) continue;
      try {
        voice.source.stop();
      } catch {
        /* already stopped */
      }
      for (const node of voice.extras) {
        if (node instanceof OscillatorNode) {
          try {
            node.stop();
          } catch {
            /* already stopped */
          }
        }
        node.disconnect();
      }
      voice.source.disconnect();
      voice.filter.disconnect();
      voice.gain.disconnect();
    }
    this.wind = this.slide = this.wallRun = null;
    this.gameBus?.disconnect();
    this.uiBus?.disconnect();
    this.master?.disconnect();
    this.gameBus = this.uiBus = this.master = null;
    this.noise = null;
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
  }

  /* ------------------------------------------------------------------ */
  /* Player binding                                                       */
  /* ------------------------------------------------------------------ */

  /** Subscribes to the player's movement events. Call once per player instance. */
  bindPlayer(player: PlayerEventSource): void {
    player.on('footstep', (e) => this.footstep(e.sprinting));
    player.on('jump', () => this.jump());
    player.on('land', (e) => this.land(e.impact));
    player.on('slideStart', () => this.startSlide());
    player.on('slideEnd', () => this.stopSlide());
    player.on('wallRunStart', () => this.startWallRun());
    player.on('wallRunEnd', () => this.stopWallRun());
    player.on('wallJump', () => this.jump(true));
    player.on('vault', () => this.swish());
    player.on('mantle', () => this.swish(true));
    // The respawn blip is played by the game (a fresh run also respawns, and stays silent).
    player.on('respawn', () => this.stopLoops());
  }

  /* ------------------------------------------------------------------ */
  /* Continuous sounds                                                    */
  /* ------------------------------------------------------------------ */

  /** Feed the player's horizontal speed every frame: drives the wind's level and brightness. */
  setSpeed(mps: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.wind || this.paused) return;
    const speed = Number.isFinite(mps) ? Math.max(0, mps) : 0;
    // The params glide on their own; only re-target them when the speed really moved.
    if (Math.abs(speed - this.lastWindSpeed) < 0.2) return;
    this.lastWindSpeed = speed;

    const amount = clamp01((speed - WIND_START_SPEED) / (WIND_FULL_SPEED - WIND_START_SPEED));
    const eased = amount * amount;
    const now = ctx.currentTime;
    this.wind.gain.gain.setTargetAtTime(eased * WIND_MAX_LEVEL, now, 0.3);
    this.wind.filter.frequency.setTargetAtTime(260 + amount * 1500, now, 0.3);
  }

  startSlide(): void {
    if (this.sliding || this.paused) return;
    this.sliding = true;
    this.fadeLoop(this.slide, SLIDE_LEVEL, 0.03);
    // A slide opens with a short gritty scrape before settling into the loop.
    this.noiseBurst({ duration: 0.16, peak: 0.09, type: 'bandpass', freq: 1500, freqEnd: 700, q: 0.8 });
  }

  stopSlide(): void {
    if (!this.sliding) return;
    this.sliding = false;
    this.fadeLoop(this.slide, 0, 0.07);
  }

  startWallRun(): void {
    if (this.wallRunning || this.paused) return;
    this.wallRunning = true;
    this.fadeLoop(this.wallRun, WALL_RUN_LEVEL, 0.03);
  }

  stopWallRun(): void {
    if (!this.wallRunning) return;
    this.wallRunning = false;
    this.fadeLoop(this.wallRun, 0, 0.06);
  }

  /** Silences slide, wall-run and wind loops (respawn, pause, quitting to the menu). */
  stopLoops(): void {
    this.stopSlide();
    this.stopWallRun();
    this.lastWindSpeed = -1;
    this.fadeLoop(this.wind, 0, 0.08);
  }

  /* ------------------------------------------------------------------ */
  /* One-shots                                                            */
  /* ------------------------------------------------------------------ */

  footstep(sprinting = false): void {
    const ctx = this.ctx;
    if (!ctx || this.paused) return;
    // Guards against a burst of steps if the emitter ever fires twice in a frame.
    if (ctx.currentTime - this.lastFootstepAt < 0.06) return;
    this.lastFootstepAt = ctx.currentTime;

    const pitch = 0.88 + Math.random() * 0.24;
    this.noiseBurst({
      duration: sprinting ? 0.085 : 0.07,
      peak: sprinting ? 0.13 : 0.085,
      type: 'lowpass',
      freq: (sprinting ? 620 : 520) * pitch,
      freqEnd: 220,
      q: 0.9,
      rate: pitch,
    });
    this.tone({
      type: 'sine',
      freq: (sprinting ? 96 : 84) * pitch,
      freqEnd: 52,
      duration: sprinting ? 0.08 : 0.06,
      peak: sprinting ? 0.11 : 0.06,
    });
  }

  /** Soft upward whoosh. `fromWall` adds a push-off scuff for wall jumps. */
  jump(fromWall = false): void {
    if (this.paused) return;
    this.noiseBurst({
      duration: 0.2,
      peak: 0.075,
      type: 'bandpass',
      freq: 380,
      freqEnd: 1500,
      q: 0.9,
      attack: 0.03,
    });
    if (fromWall) {
      this.noiseBurst({ duration: 0.07, peak: 0.1, type: 'lowpass', freq: 700, freqEnd: 260, q: 0.8 });
    }
  }

  /** Landing thump. `impact` is the downward speed at touchdown in m/s. */
  land(impact: number): void {
    if (this.paused) return;
    const amount = clamp01(((Number.isFinite(impact) ? impact : 0) - 2) / 14);
    this.tone({
      type: 'sine',
      freq: 118 - amount * 22,
      freqEnd: 44,
      duration: 0.11 + amount * 0.11,
      peak: 0.1 + amount * 0.26,
    });
    this.noiseBurst({
      duration: 0.09 + amount * 0.08,
      peak: 0.06 + amount * 0.13,
      type: 'lowpass',
      freq: 800 + amount * 500,
      freqEnd: 180,
      q: 0.7,
    });
  }

  /** Cloth swish for vaults; the mantle variant is slower and lower. */
  swish(heavy = false): void {
    if (this.paused) return;
    this.noiseBurst({
      duration: heavy ? 0.32 : 0.22,
      peak: heavy ? 0.075 : 0.085,
      type: 'bandpass',
      freq: heavy ? 420 : 620,
      freqEnd: heavy ? 1500 : 2400,
      q: 1.1,
      attack: heavy ? 0.09 : 0.05,
    });
    // Hands on the obstacle.
    this.noiseBurst({ duration: 0.05, peak: 0.06, type: 'lowpass', freq: 520, freqEnd: 240, q: 0.8 });
  }

  /** Two-note chime. Plays on the UI bus so it is never cut by pausing. */
  checkpoint(): void {
    this.tone({ type: 'sine', freq: 659.25, duration: 0.34, peak: 0.075, attack: 0.008 }, true);
    this.tone({ type: 'triangle', freq: 659.25 * 2, duration: 0.18, peak: 0.012, attack: 0.008 }, true);
    this.tone({ type: 'sine', freq: 987.77, duration: 0.5, peak: 0.075, attack: 0.008, delay: 0.11 }, true);
    this.tone(
      { type: 'triangle', freq: 987.77 * 2, duration: 0.24, peak: 0.012, attack: 0.008, delay: 0.11 },
      true,
    );
  }

  /** Short rising arpeggio for crossing the finish line (UI bus: audible on the finish screen). */
  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const last = i === notes.length - 1;
      this.tone(
        {
          type: 'sine',
          freq,
          duration: last ? 0.9 : 0.3,
          peak: 0.07,
          attack: 0.008,
          delay: i * 0.085,
        },
        true,
      );
      this.tone(
        {
          type: 'triangle',
          freq: freq * 2,
          duration: last ? 0.5 : 0.16,
          peak: 0.01,
          attack: 0.008,
          delay: i * 0.085,
        },
        true,
      );
    });
  }

  /** Soft downward blip; also cancels any running loops. */
  respawn(): void {
    this.stopLoops();
    this.tone({ type: 'sine', freq: 540, freqEnd: 190, duration: 0.26, peak: 0.085, attack: 0.01 }, true);
  }

  uiClick(): void {
    this.tone({ type: 'sine', freq: 1150, freqEnd: 820, duration: 0.045, peak: 0.045, attack: 0.002 }, true);
  }

  /* ------------------------------------------------------------------ */
  /* Graph construction                                                   */
  /* ------------------------------------------------------------------ */

  private masterLevel(): number {
    // Squared so the slider feels even to the ear rather than bunching up near the top.
    return this.volume * this.volume;
  }

  private create(): void {
    if (this.unavailable) return;
    try {
      const scope = globalThis as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
      if (!Ctor) {
        this.unavailable = true;
        return;
      }
      const ctx = new Ctor({ latencyHint: 'interactive' });

      const master = ctx.createGain();
      master.gain.value = this.masterLevel();
      master.connect(ctx.destination);
      const gameBus = ctx.createGain();
      gameBus.connect(master);
      const uiBus = ctx.createGain();
      uiBus.connect(master);

      // One shared white-noise buffer feeds every noise-based sound.
      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * NOISE_SECONDS), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.gameBus = gameBus;
      this.uiBus = uiBus;
      this.noise = noise;

      // Loops run for the life of the context at zero gain and are simply faded in and out,
      // which avoids both start-up clicks and per-use node churn.
      this.wind = this.createLoop('lowpass', 260, 0.5, 0.85);
      this.slide = this.createLoop('bandpass', 950, 0.7, 1.0);
      this.wallRun = this.createLoop('bandpass', 2100, 1.3, 1.25, 11);
    } catch {
      this.unavailable = true;
      this.ctx = null;
    }
  }

  private createLoop(
    type: BiquadFilterType,
    freq: number,
    q: number,
    rate: number,
    tremoloHz = 0,
  ): LoopVoice | null {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.gameBus) return null;

    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.playbackRate.value = rate;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    const extras: AudioNode[] = [];
    source.connect(filter);
    if (tremoloHz > 0) {
      // Fast amplitude flutter turns steady hiss into a run of light scuffs.
      const tremolo = ctx.createGain();
      tremolo.gain.value = 0.6;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = tremoloHz;
      const depth = ctx.createGain();
      depth.gain.value = 0.4;
      lfo.connect(depth);
      depth.connect(tremolo.gain);
      lfo.start();
      filter.connect(tremolo);
      tremolo.connect(gain);
      extras.push(tremolo, lfo, depth);
    } else {
      filter.connect(gain);
    }
    gain.connect(this.gameBus);
    // Different start offsets keep the three loops from sounding correlated.
    source.start(0, Math.random() * NOISE_SECONDS);

    return { source, filter, gain, extras };
  }

  private fadeLoop(voice: LoopVoice | null, level: number, timeConstant: number): void {
    if (!this.ctx || !voice) return;
    voice.gain.gain.setTargetAtTime(level, this.ctx.currentTime, timeConstant);
  }

  /* ------------------------------------------------------------------ */
  /* One-shot primitives                                                  */
  /* ------------------------------------------------------------------ */

  /** Attack/decay envelope shared by every one-shot. Returns the stop time. */
  private envelope(gain: GainNode, start: number, attack: number, duration: number, peak: number): number {
    const end = start + Math.max(duration, attack + 0.01);
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.linearRampToValueAtTime(Math.max(peak, SILENCE), start + attack);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);
    return end;
  }

  private noiseBurst(spec: NoiseBurst, ui = false): void {
    const ctx = this.ctx;
    const bus = ui ? this.uiBus : this.gameBus;
    if (!ctx || !bus || !this.noise || ctx.state === 'closed') return;

    const start = ctx.currentTime + (spec.delay ?? 0);
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.playbackRate.value = spec.rate ?? 1;

    const filter = ctx.createBiquadFilter();
    filter.type = spec.type;
    filter.Q.value = spec.q ?? 0.8;
    filter.frequency.setValueAtTime(spec.freq, start);
    if (spec.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, spec.freqEnd), start + spec.duration);
    }

    const gain = ctx.createGain();
    const end = this.envelope(gain, start, spec.attack ?? 0.004, spec.duration, spec.peak);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    // A random offset into the shared buffer makes each burst a different grain.
    source.start(start, Math.random() * (NOISE_SECONDS - 1));
    source.stop(end + 0.02);
  }

  private tone(spec: Tone, ui = false): void {
    const ctx = this.ctx;
    const bus = ui ? this.uiBus : this.gameBus;
    if (!ctx || !bus || ctx.state === 'closed') return;

    const start = ctx.currentTime + (spec.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.freq, start);
    if (spec.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.freqEnd), start + spec.duration);
    }

    const gain = ctx.createGain();
    const end = this.envelope(gain, start, spec.attack ?? 0.004, spec.duration, spec.peak);

    osc.connect(gain);
    gain.connect(bus);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(start);
    osc.stop(end + 0.02);
  }
}
