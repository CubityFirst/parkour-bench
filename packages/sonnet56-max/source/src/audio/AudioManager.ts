/**
 * All sound is synthesised with the Web Audio API: footsteps, cloth, impacts,
 * slide hiss, wind, chimes and a quiet generative score. Nothing is downloaded.
 */

type Band = BiquadFilterType;

interface Burst {
  duration: number;
  gain: number;
  filter: Band;
  from: number;
  to?: number;
  q?: number;
  attack?: number;
  delay?: number;
}

interface Tone {
  frequency: number;
  to?: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
  delay?: number;
  attack?: number;
  bus?: 'effects' | 'music';
}

/** D major pentatonic-leaning progression, one chord per bar. */
const CHORDS = [
  [146.83, 220, 293.66, 369.99],
  [123.47, 246.94, 293.66, 369.99],
  [98, 196, 293.66, 392],
  [110, 220, 329.63, 440],
];
const SPARKLE = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
const BEAT = 60 / 96;

export class AudioManager {
  private context: AudioContext | null = null;
  private effects!: GainNode;
  private music!: GainNode;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private windGain!: GainNode;
  private windFilter!: BiquadFilterNode;
  private slideGain!: GainNode;
  private volume = 0.8;
  private musicOn = true;
  private nextBeat = 0;
  private beat = 0;
  private timer = 0;
  private foot = 0;
  /** 0..1, how hard the player is moving; the score opens up with it. */
  private energy = 0;

  /** Browsers only allow audio after a user gesture, so this is called on click. */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    const context = new AudioContext();
    this.context = context;

    this.master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    this.master.connect(limiter).connect(context.destination);
    this.effects = context.createGain();
    this.effects.connect(this.master);
    this.music = context.createGain();
    this.music.connect(this.master);

    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.noise.getChannelData(0);
    let state = 12345;
    for (let i = 0; i < data.length; i++) {
      state = (Math.imul(state, 1103515245) + 12345) | 0;
      data[i] = state / 2147483648;
    }

    const loop = (filter: Band, frequency: number, q: number) => {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      source.loop = true;
      const biquad = context.createBiquadFilter();
      biquad.type = filter;
      biquad.frequency.value = frequency;
      biquad.Q.value = q;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(biquad).connect(gain).connect(this.effects);
      source.start();
      return { gain, biquad };
    };
    const wind = loop('bandpass', 520, 0.6);
    this.windGain = wind.gain;
    this.windFilter = wind.biquad;
    this.slideGain = loop('bandpass', 1900, 0.9).gain;

    this.applyVolume();
    this.nextBeat = context.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 120);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.applyVolume();
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    this.applyVolume();
  }

  private applyVolume(): void {
    if (!this.context) return;
    this.master.gain.value = this.volume;
    this.music.gain.setTargetAtTime(this.musicOn ? 0.5 : 0, this.context.currentTime, 0.4);
  }

  /** Continuous layers: wind rises with speed, hiss follows the slide. */
  frame(speed: number, fall: number, sliding: boolean, active: boolean): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    const rush = active ? Math.min(1, Math.max(0, (speed - 4) / 8) + Math.max(0, fall - 9) / 24) : 0;
    this.energy = rush;
    this.windGain.gain.setTargetAtTime(active ? 0.008 + rush * rush * 0.34 : 0.006, now, 0.18);
    this.windFilter.frequency.setTargetAtTime(380 + rush * 900, now, 0.2);
    this.slideGain.gain.setTargetAtTime(active && sliding ? Math.min(0.2, speed * 0.018) : 0, now, 0.05);
  }

  private burst(spec: Burst, bus: AudioNode = this.effects): void {
    const context = this.context;
    if (!context) return;
    const start = context.currentTime + (spec.delay ?? 0);
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = spec.filter;
    filter.Q.value = spec.q ?? 1;
    filter.frequency.setValueAtTime(spec.from, start);
    if (spec.to) filter.frequency.exponentialRampToValueAtTime(spec.to, start + spec.duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(spec.gain, start + (spec.attack ?? 0.004));
    gain.gain.exponentialRampToValueAtTime(0.001, start + spec.duration);
    source.connect(filter).connect(gain).connect(bus);
    source.start(start, Math.random() * 1.4, spec.duration + 0.05);
  }

  private tone(spec: Tone): void {
    const context = this.context;
    if (!context) return;
    const start = context.currentTime + (spec.delay ?? 0);
    const oscillator = context.createOscillator();
    oscillator.type = spec.type ?? 'sine';
    oscillator.frequency.setValueAtTime(spec.frequency, start);
    if (spec.to) oscillator.frequency.exponentialRampToValueAtTime(spec.to, start + spec.duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(spec.gain, start + (spec.attack ?? 0.008));
    gain.gain.exponentialRampToValueAtTime(0.001, start + spec.duration);
    oscillator.connect(gain).connect(spec.bus === 'music' ? this.music : this.effects);
    oscillator.start(start);
    oscillator.stop(start + spec.duration + 0.05);
  }

  step(speed: number, wall: boolean): void {
    this.foot++;
    const vary = 0.9 + ((this.foot * 37) % 10) / 50;
    const weight = Math.min(1, speed / 10);
    this.burst({ duration: 0.075, gain: 0.12 + weight * 0.14, filter: 'lowpass', from: (wall ? 1400 : 900) * vary });
    this.burst({ duration: 0.03, gain: 0.04 + weight * 0.04, filter: 'highpass', from: 2600 * vary });
    this.tone({ frequency: 96 * vary, to: 55, duration: 0.07, gain: 0.09 * weight });
  }

  jump(): void {
    this.burst({ duration: 0.2, gain: 0.13, filter: 'bandpass', from: 420, to: 1500, q: 1.2, attack: 0.03 });
    this.tone({ frequency: 130, to: 70, duration: 0.11, gain: 0.14 });
  }

  land(speed: number): void {
    const force = Math.min(1, Math.max(0.15, (speed - 4) / 14));
    this.tone({ frequency: 120, to: 42, duration: 0.2, gain: 0.18 + force * 0.34 });
    this.burst({ duration: 0.16, gain: 0.12 + force * 0.22, filter: 'lowpass', from: 1100, to: 300 });
  }

  slide(): void {
    this.burst({ duration: 0.3, gain: 0.22, filter: 'bandpass', from: 2600, to: 900, q: 0.8, attack: 0.02 });
  }

  wallJump(): void {
    this.jump();
    this.burst({ duration: 0.09, gain: 0.2, filter: 'lowpass', from: 1600 });
  }

  wallGrab(): void {
    this.burst({ duration: 0.12, gain: 0.18, filter: 'bandpass', from: 1200, to: 2400, q: 1.6 });
  }

  vault(): void {
    this.burst({ duration: 0.06, gain: 0.26, filter: 'bandpass', from: 1500, q: 1.4 });
    this.burst({ duration: 0.3, gain: 0.12, filter: 'bandpass', from: 700, to: 1700, attack: 0.08, delay: 0.04 });
  }

  mantle(): void {
    this.burst({ duration: 0.07, gain: 0.24, filter: 'bandpass', from: 1300, q: 1.2 });
    this.burst({ duration: 0.26, gain: 0.12, filter: 'lowpass', from: 900, to: 2000, attack: 0.06, delay: 0.08 });
    this.tone({ frequency: 105, to: 62, duration: 0.14, gain: 0.14, delay: 0.05 });
  }

  checkpoint(): void {
    [587.33, 880, 1174.66].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.7, gain: 0.16, type: 'triangle', delay: i * 0.09 });
      this.tone({ frequency: frequency * 2, duration: 0.45, gain: 0.04, delay: i * 0.09 });
    });
  }

  finish(): void {
    [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((frequency, i) => {
      this.tone({ frequency, duration: 1.5, gain: 0.14, type: 'triangle', delay: i * 0.11 });
    });
    [587.33, 739.99, 880, 1174.66].forEach((frequency) => this.tone({ frequency, duration: 2.6, gain: 0.07, delay: 0.75, attack: 0.05 }));
  }

  respawn(): void {
    this.burst({ duration: 0.5, gain: 0.2, filter: 'bandpass', from: 2400, to: 200, q: 0.9, attack: 0.05 });
  }

  click(): void {
    this.tone({ frequency: 880, to: 660, duration: 0.06, gain: 0.09, type: 'square' });
  }

  /** A slow pad with a soft pulse that brightens while the player is moving fast. */
  private schedule(): void {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    if (this.nextBeat < context.currentTime) this.nextBeat = context.currentTime + 0.05;
    while (this.nextBeat < context.currentTime + 0.35) {
      const delay = this.nextBeat - context.currentTime;
      const chord = CHORDS[Math.floor(this.beat / 8) % CHORDS.length]!;
      if (this.musicOn) {
        if (this.beat % 8 === 0) {
          for (const frequency of chord) {
            this.tone({ frequency, duration: BEAT * 8.6, gain: 0.035, type: 'triangle', delay, attack: 1.4, bus: 'music' });
            this.tone({ frequency: frequency * 1.003, duration: BEAT * 8.6, gain: 0.02, delay, attack: 1.8, bus: 'music' });
          }
        }
        this.tone({ frequency: chord[0]! / 2, duration: BEAT * 0.8, gain: 0.05 + this.energy * 0.07, delay, bus: 'music' });
        const pick = (this.beat * 5 + Math.floor(this.beat / 3)) % SPARKLE.length;
        if (this.energy > 0.45 || this.beat % 4 === 2) {
          this.tone({ frequency: SPARKLE[pick]!, duration: 0.5, gain: 0.016 + this.energy * 0.02, delay: delay + BEAT / 2, bus: 'music' });
        }
        if (this.energy > 0.6) this.burst({ duration: 0.04, gain: 0.05, filter: 'highpass', from: 6000, delay: delay + BEAT / 2 }, this.music);
      }
      this.beat++;
      this.nextBeat += BEAT;
    }
  }

  dispose(): void {
    window.clearInterval(this.timer);
    void this.context?.close();
    this.context = null;
  }
}
