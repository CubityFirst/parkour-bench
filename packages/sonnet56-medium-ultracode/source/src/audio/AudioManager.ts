/**
 * All game audio, synthesised with Web Audio (no sample files).
 *
 * Signal path: voices -> bus (sfx | ambient) -> master gain -> compressor -> out.
 * Every public method is a no-op until `unlock()` has created the context.
 */
import type { GameEvent, PlayerState } from '../types';

/** A continuous sound: one output gain plus the sources that feed it. */
interface Loop {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  /** Filters whose frequency follows the player's speed. */
  filter: BiquadFilterNode;
  pitched: OscillatorNode[];
}

interface NoiseOpts {
  /** Peak gain. */
  gain: number;
  dur: number;
  attack?: number;
  delay?: number;
  type?: BiquadFilterType;
  freq: number;
  /** Filter frequency at the end of the sound (sweep). */
  freqEnd?: number;
  q?: number;
  /** Use the darker, rumbling noise buffer. */
  brown?: boolean;
}

interface ToneOpts {
  gain: number;
  dur: number;
  freq: number;
  freqEnd?: number;
  attack?: number;
  delay?: number;
  type?: OscillatorType;
}

/** Slow chord cycle for the city pad (Hz). Open voicings, no tension. */
const PAD_CHORDS: readonly (readonly number[])[] = [
  [110.0, 164.81, 246.94, 329.63], // A  add9
  [87.31, 130.81, 220.0, 329.63], // F  maj7
  [130.81, 196.0, 293.66, 329.63], // C  add9
  [98.0, 146.83, 220.0, 293.66], // G  sus2
];

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const rand = (min: number, max: number): number => min + Math.random() * (max - min);

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private ambient: GainNode | null = null;
  private white: AudioBuffer | null = null;
  private brown: AudioBuffer | null = null;

  private wind: Loop | null = null;
  private slide: Loop | null = null;
  private zip: Loop | null = null;

  private volume = 0.7;
  private suspended = false;
  private disposed = false;
  private suspendTimer: ReturnType<typeof setTimeout> | undefined;

  private mode: PlayerState['mode'] = 'ground';
  private airTime = 0;
  private wallTimer = 0;
  private padTimer = 0;
  private padIndex = 0;
  private foot: 1 | -1 = 1;

  /** Create or resume the context. Call from a user gesture. */
  unlock(): void {
    if (this.disposed || typeof AudioContext === 'undefined') return;
    if (!this.ctx) this.build(new AudioContext());
    this.resume();
  }

  setVolume(v: number): void {
    this.volume = clamp01(v);
    // While suspended the level is applied by resume(), so the fade-out is not undone.
    if (this.ctx && this.master && !this.suspended) {
      this.master.gain.setTargetAtTime(this.masterLevel(), this.ctx.currentTime, 0.05);
    }
  }

  onEvent(e: GameEvent): void {
    if (!this.ctx || this.suspended) return;
    switch (e.type) {
      case 'step':
        // Wall-run scuffs are timed in update(), so ignore ground steps there.
        if (this.mode !== 'wall') this.footstep(e.speed);
        break;
      case 'jump':
        this.jumpWhoosh();
        break;
      case 'land':
        this.landing(e.impact);
        break;
      case 'slideStart':
        this.noise({ gain: 0.16, dur: 0.22, freq: 1500, freqEnd: 600, q: 0.8 });
        break;
      case 'slideEnd':
        this.stopSlide();
        this.noise({ gain: 0.07, dur: 0.14, freq: 700, q: 0.7 });
        break;
      case 'wallStart':
        this.scuff(0.2);
        this.wallTimer = 0.16;
        break;
      case 'wallEnd':
        break;
      case 'wallJump':
        this.scuff(0.24);
        this.jumpWhoosh();
        break;
      case 'vault':
        this.clothAndSlap(0);
        break;
      case 'mantle':
        this.clothAndSlap(0);
        this.noise({ gain: 0.1, dur: 0.3, attack: 0.08, delay: 0.14, freq: 900, freqEnd: 1600, q: 0.6 });
        this.clothAndSlap(0.24, 0.6);
        break;
      case 'zipStart':
        this.tone({ gain: 0.09, dur: 0.18, freq: 1240, freqEnd: 900, type: 'triangle' });
        this.noise({ gain: 0.14, dur: 0.08, freq: 2600, q: 2 });
        break;
      case 'zipEnd':
        this.stopZip();
        this.tone({ gain: 0.07, dur: 0.12, freq: 760, freqEnd: 420, type: 'triangle' });
        this.noise({ gain: 0.09, dur: 0.12, freq: 1400, q: 1 });
        break;
      case 'spring':
        this.springClang();
        break;
      case 'checkpoint':
        this.chime();
        break;
      case 'finish':
        this.stopSlide();
        this.stopZip();
        this.fanfare();
        break;
      case 'respawn':
        this.stopSlide();
        this.stopZip();
        this.silenceWind();
        this.mode = 'ground';
        this.airTime = 0;
        this.swoosh();
        break;
    }
  }

  /** Drive the continuous sounds from the current player state. */
  update(dt: number, state: PlayerState): void {
    const ctx = this.ctx;
    if (!ctx || this.suspended) return;
    const now = ctx.currentTime;
    const { mode, speed } = state;
    this.mode = mode;

    // Wind: grows with speed, opens up when airborne or on a zipline.
    const airborne = mode === 'air' || mode === 'zip';
    this.airTime = airborne ? this.airTime + dt : 0;
    const total = Math.hypot(state.vel.x, state.vel.y, state.vel.z);
    const rush = clamp01((total - 3) / 14);
    const lift = airborne ? clamp01(this.airTime / 0.6) : 0;
    if (this.wind) {
      const level = 0.008 + rush * rush * 0.2 + lift * 0.05 + (mode === 'zip' ? 0.04 : 0);
      this.wind.gain.gain.setTargetAtTime(level, now, 0.18);
      this.wind.filter.frequency.setTargetAtTime(280 + rush * 900 + lift * 250, now, 0.2);
    }

    if (mode === 'slide' && speed > 0.3) {
      this.slide ??= this.startSlide();
      const s = clamp01(speed / 10);
      this.slide?.gain.gain.setTargetAtTime(0.03 + s * 0.15, now, 0.06);
      this.slide?.filter.frequency.setTargetAtTime(500 + s * 1300 + rand(-90, 90), now, 0.05);
    } else {
      this.stopSlide();
    }

    if (mode === 'zip') {
      this.zip ??= this.startZip();
      const s = clamp01(total / 18);
      const base = 120 + s * 300;
      this.zip?.gain.gain.setTargetAtTime(0.05 + s * 0.08, now, 0.1);
      this.zip?.pitched.forEach((osc, i) => osc.frequency.setTargetAtTime(base * (i + 1) * (i ? 1.007 : 1), now, 0.12));
      this.zip?.filter.frequency.setTargetAtTime(900 + s * 1800, now, 0.12);
    } else {
      this.stopZip();
    }

    if (mode === 'wall') {
      this.wallTimer -= dt;
      if (this.wallTimer <= 0) {
        this.scuff(0.1 + clamp01(speed / 10) * 0.08);
        this.wallTimer = 0.24 - clamp01(speed / 12) * 0.08;
      }
    } else {
      this.wallTimer = 0;
    }

    this.padTimer -= dt;
    if (this.padTimer <= 0) this.playPad();
  }

  /** Keeps the music going on the finish screen while the movement sounds fade out. */
  settle(dt: number): void {
    const ctx = this.ctx;
    if (!ctx || this.suspended) return;
    this.stopSlide();
    this.stopZip();
    this.wind?.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    this.padTimer -= dt;
    if (this.padTimer <= 0) this.playPad();
  }

  /** Pause all audio (pause menu, hidden tab). */
  suspend(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.suspended = true;
    this.stopSlide();
    this.stopZip();
    this.silenceWind();
    // Fade before freezing the clock; cutting a live waveform clicks.
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    clearTimeout(this.suspendTimer);
    this.suspendTimer = setTimeout(() => void ctx.suspend().catch(() => undefined), 90);
  }

  resume(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.suspended = false;
    clearTimeout(this.suspendTimer);
    this.master.gain.setTargetAtTime(this.masterLevel(), ctx.currentTime, 0.03);
    // Always ask: a suspend() may still be in flight while the state reads "running".
    void ctx.resume().catch(() => undefined);
  }

  /** Throw away everything still sounding or scheduled, ready for a new run. */
  reset(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.stopSlide();
    this.stopZip();
    const old = [this.sfx, this.ambient];
    const wind = this.wind;
    for (const bus of old) bus?.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    setTimeout(() => {
      for (const bus of old) bus?.disconnect();
    }, 120);
    this.stopLoop(wind);
    this.buildBuses(ctx, this.master);
    this.wind = this.startWind();
    this.padTimer = 0;
    this.mode = 'ground';
    this.airTime = 0;
  }

  dispose(): void {
    this.disposed = true;
    clearTimeout(this.suspendTimer);
    this.stopSlide();
    this.stopZip();
    this.stopLoop(this.wind);
    this.wind = null;
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.master = this.sfx = this.ambient = null;
    this.white = this.brown = null;
  }

  // ---------------------------------------------------------------- setup

  private masterLevel(): number {
    // Perceptual-ish taper for the volume slider.
    return Math.pow(this.volume, 1.6);
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.masterLevel();
    this.master.connect(comp);

    this.buildBuses(ctx, this.master);

    this.white = this.makeNoise(ctx, false);
    this.brown = this.makeNoise(ctx, true);
    this.wind = this.startWind();
    this.padTimer = 0;
  }

  private buildBuses(ctx: AudioContext, master: GainNode): void {
    this.sfx = ctx.createGain();
    this.sfx.connect(master);
    this.ambient = ctx.createGain();
    this.ambient.connect(master);
  }

  private makeNoise(ctx: AudioContext, brown: boolean): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 3.5;
      } else {
        data[i] = w;
      }
    }
    return buffer;
  }

  // ---------------------------------------------------------------- voices

  /** One-shot filtered noise with a percussive envelope. */
  private noise(o: NoiseOpts): void {
    const ctx = this.ctx;
    const buffer = o.brown ? this.brown : this.white;
    if (!ctx || !this.sfx || !buffer) return;
    const t = ctx.currentTime + (o.delay ?? 0);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = o.type ?? 'bandpass';
    filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.freq, t);
    if (o.freqEnd) filter.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur);

    const gain = this.envelope(t, o.gain, o.attack ?? 0.004, o.dur);
    src.connect(filter).connect(gain).connect(this.sfx);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(t, Math.random() * 1.5);
    src.stop(t + o.dur + 0.02);
  }

  /** One-shot oscillator with a percussive envelope. */
  private tone(o: ToneOpts): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx) return;
    const t = ctx.currentTime + (o.delay ?? 0);

    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur);

    const gain = this.envelope(t, o.gain, o.attack ?? 0.004, o.dur);
    osc.connect(gain).connect(this.sfx);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(t);
    osc.stop(t + o.dur + 0.02);
  }

  private envelope(t: number, peak: number, attack: number, dur: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return gain;
  }

  // ---------------------------------------------------------------- effects

  private footstep(speed: number): void {
    const s = clamp01((speed - 2) / 8);
    const level = 0.09 + s * 0.14;
    this.foot = this.foot === 1 ? -1 : 1;
    const tilt = this.foot === 1 ? 1.08 : 0.93; // left and right differ slightly
    // Heel thump, then the grit of the sole on the roof.
    this.tone({ gain: level * 0.8, dur: 0.09, freq: rand(95, 125) * tilt, freqEnd: 55 });
    this.noise({ gain: level, dur: rand(0.06, 0.1), type: 'lowpass', freq: rand(700, 1100) * tilt, q: 0.7 });
    this.noise({ gain: level * 0.3, dur: 0.045, delay: rand(0.008, 0.022), freq: rand(2200, 3600), q: 1.4 });
  }

  private jumpWhoosh(): void {
    this.noise({ gain: 0.13, dur: 0.28, attack: 0.07, freq: 420, freqEnd: rand(1300, 1700), q: 0.9 });
    this.tone({ gain: 0.08, dur: 0.1, freq: 150, freqEnd: 80 });
  }

  private landing(impact: number): void {
    // Accept either a 0..1 factor or a downward speed in m/s.
    const k = clamp01(impact > 1 ? impact / 16 : impact);
    this.tone({ gain: 0.14 + k * 0.3, dur: 0.14 + k * 0.16, freq: 110 - k * 25, freqEnd: 38 });
    this.noise({ gain: 0.11 + k * 0.22, dur: 0.12 + k * 0.18, type: 'lowpass', freq: 900 + k * 500, freqEnd: 200, q: 0.6 });
    if (k > 0.45) this.noise({ gain: 0.08 * k, dur: 0.3, delay: 0.03, freq: 1800, freqEnd: 700, q: 0.8 });
  }

  private scuff(level: number): void {
    this.noise({ gain: level, dur: rand(0.07, 0.11), freq: rand(1100, 1900), freqEnd: rand(600, 900), q: 1.2 });
    this.tone({ gain: level * 0.5, dur: 0.07, freq: rand(120, 160), freqEnd: 70 });
  }

  private clothAndSlap(delay: number, level = 1): void {
    this.noise({ gain: 0.17 * level, dur: 0.07, delay, freq: rand(1300, 1800), q: 0.9 });
    this.tone({ gain: 0.11 * level, dur: 0.08, delay, freq: 190, freqEnd: 90 });
    this.noise({ gain: 0.09 * level, dur: 0.34, attack: 0.1, delay: delay + 0.03, freq: 600, freqEnd: 1100, q: 0.6 });
  }

  private springClang(): void {
    // Inharmonic partials give a sprung steel plate; sines keep it soft.
    [196, 327, 521, 846].forEach((f, i) => {
      this.tone({ gain: 0.13 / (i + 1), dur: 0.55 - i * 0.09, freq: f * 1.06, freqEnd: f });
    });
    this.tone({ gain: 0.1, dur: 0.3, freq: 90, freqEnd: 260, type: 'triangle' });
    this.noise({ gain: 0.1, dur: 0.09, freq: 2000, q: 1 });
  }

  private chime(): void {
    [659.25, 987.77, 1318.51].forEach((f, i) => {
      this.tone({ gain: 0.11 - i * 0.02, dur: 0.9, attack: 0.012, delay: i * 0.09, freq: f });
      this.tone({ gain: 0.02, dur: 0.4, delay: i * 0.09, freq: f * 2.76 });
    });
  }

  private fanfare(): void {
    const run = [440, 554.37, 659.25, 880];
    run.forEach((f, i) => {
      this.tone({ gain: 0.1, dur: 0.5, attack: 0.012, delay: i * 0.12, freq: f, type: 'triangle' });
    });
    [220, 440, 554.37, 659.25, 987.77].forEach((f) => {
      this.tone({ gain: 0.055, dur: 2.4, attack: 0.08, delay: 0.5, freq: f });
    });
    this.noise({ gain: 0.035, dur: 1.6, attack: 0.5, delay: 0.3, type: 'highpass', freq: 3500 });
  }

  private swoosh(): void {
    this.noise({ gain: 0.14, dur: 0.6, attack: 0.22, freq: 1400, freqEnd: 260, q: 0.8 });
    this.tone({ gain: 0.04, dur: 0.55, attack: 0.15, freq: 420, freqEnd: 210 });
  }

  /** Swap in the next chord; long overlapping fades make it continuous. */
  private playPad(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambient) return;
    const length = 11;
    this.padTimer = length - 3; // overlap with the next chord
    const chord = PAD_CHORDS[this.padIndex];
    this.padIndex = (this.padIndex + 1) % PAD_CHORDS.length;
    const t = ctx.currentTime;

    chord.forEach((freq, i) => {
      // Upper voices drop out at random so the loop never sounds identical.
      if (i > 1 && Math.random() < 0.25) return;
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = rand(-6, 6);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.012, t + 4);
      gain.gain.setValueAtTime(0.012, t + length - 4);
      gain.gain.linearRampToValueAtTime(0, t + length);
      osc.connect(gain).connect(this.ambient!);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + length + 0.05);
    });
  }

  // ---------------------------------------------------------------- loops

  private noiseLoop(buffer: AudioBuffer, type: BiquadFilterType, freq: number, q: number): Loop {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.sfx!);
    src.start(0, Math.random() * 1.5);
    return { gain, filter, sources: [src], nodes: [src, filter, gain], pitched: [] };
  }

  private startWind(): Loop | null {
    return this.white ? this.noiseLoop(this.white, 'lowpass', 300, 0.5) : null;
  }

  private startSlide(): Loop | null {
    return this.white ? this.noiseLoop(this.white, 'bandpass', 1000, 0.8) : null;
  }

  /** Cable whir: pulley tones plus friction hiss through a shared lowpass. */
  private startZip(): Loop | null {
    const ctx = this.ctx;
    if (!ctx || !this.white) return null;
    const loop = this.noiseLoop(this.white, 'lowpass', 1200, 1.5);
    const hiss = ctx.createGain();
    hiss.gain.value = 0.35;
    loop.sources[0].disconnect();
    loop.sources[0].connect(hiss).connect(loop.filter);
    loop.nodes.push(hiss);
    for (const [freq, level] of [[140, 0.5], [281, 0.2]]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(loop.filter);
      osc.start();
      loop.sources.push(osc);
      loop.pitched.push(osc);
      loop.nodes.push(osc, gain);
    }
    return loop;
  }

  private stopSlide(): void {
    this.stopLoop(this.slide);
    this.slide = null;
  }

  private stopZip(): void {
    this.stopLoop(this.zip);
    this.zip = null;
  }

  /** Short fade, then stop and disconnect. */
  private stopLoop(loop: Loop | null): void {
    const ctx = this.ctx;
    if (!ctx || !loop) return;
    const t = ctx.currentTime;
    loop.gain.gain.cancelScheduledValues(t);
    loop.gain.gain.setValueAtTime(loop.gain.gain.value, t);
    loop.gain.gain.linearRampToValueAtTime(0, t + 0.08);
    loop.sources[0].onended = () => loop.nodes.forEach((n) => n.disconnect());
    loop.sources.forEach((s) => s.stop(t + 0.1));
  }

  /** Cut the wind immediately; update() fades it back in. */
  private silenceWind(): void {
    if (!this.ctx || !this.wind) return;
    const t = this.ctx.currentTime;
    this.wind.gain.gain.cancelScheduledValues(t);
    this.wind.gain.gain.setTargetAtTime(0, t, 0.015);
  }
}
