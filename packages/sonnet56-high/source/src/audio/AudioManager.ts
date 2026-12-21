// All sound is synthesised with the Web Audio API from noise and a few oscillators.

interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
}

export class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: Loop;
  private slide!: Loop;
  private cable!: Loop;
  private volume = 0.7;
  private stepSide = 1;

  /** Must be called from a click or key press. */
  unlock(): void {
    try {
      if (!this.context) this.create();
      void this.context!.resume();
    } catch {
      this.context = null; // No audio device: play silently.
    }
  }

  private create(): void {
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.wind = this.loop('lowpass', 500, 0.4);
    this.slide = this.loop('bandpass', 1500, 0.8);
    this.cable = this.loop('bandpass', 2600, 9);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.context) this.master.gain.value = volume;
  }

  pause(): void {
    void this.context?.suspend();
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
    source.start(0, Math.random());
    return { gain, filter };
  }

  /** Continuous sounds that follow the player's state. */
  update(speed: number, sliding: boolean, zipping: boolean): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    const rush = Math.max(0, Math.min(1, (speed - 5) / 12));
    this.wind.gain.gain.setTargetAtTime(rush * rush * 0.55, now, 0.15);
    this.wind.filter.frequency.setTargetAtTime(350 + rush * 1100, now, 0.2);
    this.slide.gain.gain.setTargetAtTime(sliding ? Math.min(0.28, speed * 0.028) : 0, now, 0.04);
    this.slide.filter.frequency.setTargetAtTime(700 + speed * 90, now, 0.1);
    this.cable.gain.gain.setTargetAtTime(zipping ? 0.5 : 0, now, 0.08);
    this.cable.filter.frequency.setTargetAtTime(1400 + speed * 110, now, 0.1);
  }

  private burst(frequency: number, duration: number, level: number, type: BiquadFilterType = 'lowpass', delay = 0): void {
    const context = this.context;
    if (!context) return;
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at, Math.random() * 1.5, duration + 0.05);
  }

  private tone(from: number, to: number, duration: number, level: number, type: OscillatorType = 'sine', delay = 0): void {
    const context = this.context;
    if (!context) return;
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.05);
  }

  step(speed: number): void {
    this.stepSide = -this.stepSide;
    const level = Math.min(0.3, 0.08 + speed * 0.022);
    this.burst(900 + this.stepSide * 130 + Math.random() * 200, 0.08, level);
    this.tone(110 + this.stepSide * 8, 60, 0.07, level * 0.5);
  }

  jump(): void {
    this.burst(1600, 0.14, 0.18, 'bandpass');
    this.tone(170, 250, 0.11, 0.08, 'triangle');
  }

  land(impact: number): void {
    const level = Math.min(0.65, 0.14 + impact * 0.03);
    this.burst(700, 0.2, level);
    this.tone(120, 40, 0.2, level * 0.8);
  }

  scrape(): void {
    this.burst(2600, 0.18, 0.2, 'highpass');
  }

  whoosh(): void {
    this.burst(900, 0.28, 0.26, 'bandpass');
    this.burst(500, 0.1, 0.24, 'lowpass', 0.05);
  }

  clip(): void {
    this.tone(1900, 900, 0.09, 0.16, 'square');
    this.burst(3000, 0.1, 0.25, 'highpass');
  }

  spring(): void {
    this.tone(160, 520, 0.28, 0.22, 'triangle');
    this.whoosh();
  }

  checkpoint(): void {
    this.tone(660, 660, 0.18, 0.18, 'triangle');
    this.tone(990, 990, 0.4, 0.16, 'triangle', 0.09);
  }

  complete(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.55, 0.18, 'triangle', i * 0.12));
    this.tone(1319, 1319, 0.9, 0.12, 'sine', 0.48);
  }

  fall(): void {
    this.tone(320, 60, 0.5, 0.18, 'sawtooth');
    this.burst(500, 0.45, 0.3);
  }
}
