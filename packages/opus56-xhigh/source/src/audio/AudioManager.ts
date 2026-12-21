import type { PlayerController, PlayerEvent } from '../player/PlayerController.ts';

interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
}

/**
 * All sound is synthesised: shaped noise for contact and air, a few sine tones
 * for signals. The audio context is created on the first click, as browsers
 * require, and everything is a no-op if Web Audio is missing.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: Loop;
  private slide!: Loop;
  private wire!: Loop;
  private wireTone!: OscillatorNode;
  private wireToneGain!: GainNode;
  private city!: Loop;
  private volume = 0.7;
  private paused = true;

  /** Call from a user gesture. */
  unlock(): void {
    if (this.context) {
      void this.context.resume().catch(() => {});
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    try {
      this.build(new AudioContext());
    } catch {
      this.context = null;
    }
  }

  private build(context: AudioContext): void {
    this.context = context;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    limiter.connect(context.destination);
    this.master = context.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(limiter);

    const length = context.sampleRate * 3;
    this.noise = context.createBuffer(1, length, context.sampleRate);
    const data = this.noise.getChannelData(0);
    // Slightly brown noise: softer and more natural than plain white.
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 1.9;
    }

    this.wind = this.loop('bandpass', 420, 0.5);
    this.slide = this.loop('bandpass', 1500, 0.8);
    this.wire = this.loop('bandpass', 2600, 2.2);
    this.city = this.loop('lowpass', 190, 0.4);
    this.wireTone = context.createOscillator();
    this.wireTone.type = 'triangle';
    this.wireTone.frequency.value = 180;
    this.wireToneGain = context.createGain();
    this.wireToneGain.gain.value = 0;
    this.wireTone.connect(this.wireToneGain).connect(this.master);
    this.wireTone.start();
  }

  private loop(type: BiquadFilterType, frequency: number, q: number): Loop {
    const context = this.context!;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(0, Math.random() * 2);
    return { gain, filter };
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.context) this.master.gain.setTargetAtTime(volume, this.context.currentTime, 0.03);
  }

  /** Fades the continuous sounds out while a menu is open. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.quiet();
  }

  private quiet(): void {
    if (!this.context) return;
    const t = this.context.currentTime;
    for (const l of [this.wind, this.slide, this.wire]) l.gain.gain.setTargetAtTime(0, t, 0.08);
    this.wireToneGain.gain.setTargetAtTime(0, t, 0.05);
    this.city.gain.gain.setTargetAtTime(0.05, t, 0.4);
  }

  /** A burst of filtered noise: the building block for every contact sound. */
  private burst(options: { level: number; from: number; to: number; time: number; q?: number; type?: BiquadFilterType; delay?: number; pan?: number }): void {
    const context = this.context;
    if (!context) return;
    const t = context.currentTime + (options.delay ?? 0);
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = options.type ?? 'bandpass';
    filter.Q.value = options.q ?? 0.9;
    filter.frequency.setValueAtTime(options.from, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, options.to), t + options.time);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.level), t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + options.time);
    const pan = context.createStereoPanner();
    pan.pan.value = options.pan ?? 0;
    source.connect(filter).connect(gain).connect(pan).connect(this.master);
    source.start(t, Math.random() * 2, options.time + 0.05);
  }

  private tone(options: { level: number; from: number; to?: number; time: number; delay?: number; type?: OscillatorType; attack?: number }): void {
    const context = this.context;
    if (!context) return;
    const t = context.currentTime + (options.delay ?? 0);
    const osc = context.createOscillator();
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(options.from, t);
    if (options.to) osc.frequency.exponentialRampToValueAtTime(options.to, t + options.time);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(options.level, t + (options.attack ?? 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + options.time);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + options.time + 0.05);
  }

  onEvent(event: PlayerEvent): void {
    if (!this.context) return;
    const vary = 0.9 + Math.random() * 0.2;
    switch (event.type) {
      case 'step': {
        const effort = Math.min(1, event.speed / 9.5);
        const pan = event.foot ? 0.16 : -0.16;
        if (event.onWall) {
          this.burst({ level: 0.32, from: 900 * vary, to: 300, time: 0.07, pan });
          this.tone({ level: 0.14, from: 150 * vary, to: 70, time: 0.08 });
        } else if (event.surface === 'metal') {
          this.burst({ level: 0.2 + effort * 0.16, from: 2300 * vary, to: 900, time: 0.09, q: 3, pan });
          this.tone({ level: 0.06, from: 420 * vary, to: 330, time: 0.14, type: 'triangle' });
        } else {
          this.burst({ level: 0.16 + effort * 0.2, from: 1150 * vary, to: 260, time: 0.075, pan });
          this.tone({ level: 0.09 + effort * 0.1, from: 105 * vary, to: 52, time: 0.075 });
        }
        break;
      }
      case 'jump':
        this.burst({ level: 0.26, from: 480 * vary, to: 1500, time: 0.19, q: 0.7 });
        this.burst({ level: 0.2, from: 1200, to: 300, time: 0.06 });
        if (event.from === 'wall') this.tone({ level: 0.2, from: 170, to: 80, time: 0.1 });
        break;
      case 'land': {
        const weight = Math.min(1, event.impact / 17);
        this.tone({ level: 0.16 + weight * 0.42, from: 120, to: 38, time: 0.12 + weight * 0.13 });
        this.burst({ level: 0.2 + weight * 0.38, from: 1000 * vary, to: 180, time: 0.1 + weight * 0.12 });
        if (event.surface === 'metal') this.burst({ level: 0.16, from: 2600, to: 1300, time: 0.2, q: 5 });
        break;
      }
      case 'slide':
        this.burst({ level: 0.32, from: 700, to: 2100, time: 0.24 });
        break;
      case 'wall':
        this.burst({ level: 0.3, from: 1300, to: 500, time: 0.11, pan: event.side * 0.4 });
        break;
      case 'vault':
        this.burst({ level: 0.34, from: 1700 * vary, to: 500, time: 0.07 });
        this.tone({ level: 0.2, from: 200, to: 95, time: 0.1 });
        this.burst({ level: 0.2, from: 420, to: 1300, time: 0.26, delay: 0.05, q: 0.6 });
        break;
      case 'mantle':
        this.burst({ level: 0.32, from: 1500 * vary, to: 420, time: 0.09 });
        this.burst({ level: 0.2, from: 500, to: 900, time: 0.24, delay: 0.08, q: 0.6 });
        break;
      case 'zip':
        this.burst({ level: 0.35, from: 3200, to: 1500, time: 0.16, q: 4 });
        this.tone({ level: 0.12, from: 620, to: 410, time: 0.2, type: 'triangle' });
        break;
      case 'zipEnd':
        this.burst({ level: 0.24, from: 1800, to: 700, time: 0.12, q: 2 });
        break;
      case 'crash':
        this.tone({ level: 0.6, from: 95, to: 30, time: 0.4 });
        break;
    }
  }

  checkpoint(): void {
    this.tone({ level: 0.17, from: 659.3, time: 0.5 });
    this.tone({ level: 0.17, from: 987.8, time: 0.8, delay: 0.09 });
    this.tone({ level: 0.05, from: 1975.5, time: 0.6, delay: 0.09 });
  }

  finish(best: boolean): void {
    const notes = best ? [523.3, 659.3, 784, 1046.5, 1318.5] : [523.3, 659.3, 784, 1046.5];
    notes.forEach((f, i) => {
      this.tone({ level: 0.17, from: f, time: 1.5, delay: i * 0.11 });
      this.tone({ level: 0.05, from: f * 2, time: 1.1, delay: i * 0.11, type: 'triangle' });
    });
    this.tone({ level: 0.2, from: 130.8, time: 2.2, attack: 0.05 });
  }

  fall(): void {
    this.burst({ level: 0.3, from: 900, to: 160, time: 0.5, q: 0.5 });
  }

  tick(): void {
    this.burst({ level: 0.08, from: 2400, to: 1500, time: 0.03, q: 2 });
  }

  /** Follows the runner with the continuous sounds. */
  update(player: PlayerController): void {
    const context = this.context;
    if (!context || this.paused) return;
    const t = context.currentTime;
    const { vel } = player.body;
    const speed = Math.hypot(vel.x, vel.y * 0.8, vel.z);
    const rush = Math.max(0, Math.min(1, (speed - 4) / 15));
    this.wind.gain.gain.setTargetAtTime(0.02 + rush * rush * 0.55, t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(300 + rush * 950, t, 0.15);
    const sliding = player.state === 'slide' ? Math.min(1, player.speed / 9) : 0;
    this.slide.gain.gain.setTargetAtTime(sliding * 0.24, t, 0.04);
    this.slide.filter.frequency.setTargetAtTime(700 + sliding * 1000, t, 0.05);
    const riding = player.state === 'zip' ? Math.min(1, player.speed / 19) : 0;
    this.wire.gain.gain.setTargetAtTime(riding * 0.2, t, 0.05);
    this.wire.filter.frequency.setTargetAtTime(1500 + riding * 2300, t, 0.1);
    this.wireToneGain.gain.setTargetAtTime(riding * 0.035, t, 0.05);
    this.wireTone.frequency.setTargetAtTime(120 + riding * 260, t, 0.1);
    this.city.gain.gain.setTargetAtTime(0.09, t, 0.5);
  }
}
