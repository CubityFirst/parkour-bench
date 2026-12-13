/**
 * All sound is synthesized at runtime through the Web Audio API — no audio
 * assets, no network requests. Everything is intentionally quiet and filtered
 * so it supports movement feedback without dominating the experience.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private enabled = true;
  private initialised = false;
  private stepFlip = false;

  async init(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.initialised && this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return;
    }

    const Ctor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    try {
      const context = new Ctor();
      this.context = context;
      await context.resume();

      this.master = context.createGain();
      this.master.gain.value = this.enabled ? 0.72 : 0;
      this.master.connect(context.destination);

      this.noise = this.createNoiseBuffer(context, 2.2, false);
      this.createAmbience(context);
      this.initialised = true;
    } catch {
      this.context = null;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.context) {
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(enabled ? 0.72 : 0, now, 0.08);
    }
  }

  setPaused(paused: boolean): void {
    if (this.context && this.master) {
      const gain = paused ? 0.28 : 0.72;
      this.master.gain.setTargetAtTime(this.enabled ? gain : 0, this.context.currentTime, 0.2);
    }
    this.setWind(0);
    this.setSliding(false);
  }

  /* ---------------------------------------------------------------- */
  /*  Ambience + movement loops                                        */
  /* ---------------------------------------------------------------- */

  private createAmbience(context: AudioContext): void {
    if (!this.noise) return;

    // Create a second, shorter loop for the slide and a dedicated brown-ish
    // noise bed for the high-altitude wind.
    const windSource = context.createBufferSource();
    windSource.buffer = this.createNoiseBuffer(context, 4, true);
    windSource.loop = true;

    this.windFilter = context.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 460;
    this.windFilter.Q.value = 0.6;

    this.windGain = context.createGain();
    this.windGain.gain.value = 0;

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master!);
    windSource.start();
    this.windSource = windSource;

    const slideSource = context.createBufferSource();
    slideSource.buffer = this.noise;
    slideSource.loop = true;

    const slideFilter = context.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 820;
    slideFilter.Q.value = 0.8;

    this.slideGain = context.createGain();
    this.slideGain.gain.value = 0;

    slideSource.connect(slideFilter);
    slideFilter.connect(this.slideGain);
    this.slideGain.connect(this.master!);
    slideSource.start();
    this.slideSource = slideSource;
  }

  setWind(intensity: number): void {
    if (!this.context || !this.windGain || !this.windFilter) return;
    const now = this.context.currentTime;
    const target = this.enabled ? Math.min(0.18, 0.012 + intensity * 0.2) : 0;
    this.windGain.gain.setTargetAtTime(target, now, 0.22);
    this.windFilter.frequency.setTargetAtTime(340 + intensity * 620, now, 0.35);
  }

  setSliding(active: boolean): void {
    if (!this.context || !this.slideGain) return;
    const now = this.context.currentTime;
    this.slideGain.gain.setTargetAtTime(this.enabled && active ? 0.1 : 0, now, 0.06);
  }

  /* ---------------------------------------------------------------- */
  /*  One shots                                                        */
  /* ---------------------------------------------------------------- */

  footstep(strength = 1): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    this.stepFlip = !this.stepFlip;

    const source = context.createBufferSource();
    source.buffer = this.noise;
    source.playbackRate.value = 0.9 + Math.random() * 0.25;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950 + (this.stepFlip ? 260 : 0) + Math.random() * 180;
    filter.Q.value = 0.9;
    const gain = context.createGain();
    const volume = 0.055 * Math.max(0.2, Math.min(1, strength));
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.6, 0.14);

    this.thump(86 + Math.random() * 16, 0.05 * strength, 0.16);
  }

  jump(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.18);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.4, 0.32);
  }

  land(strength = 0.5): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const s = Math.max(0.1, Math.min(1, strength));

    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.12 * s, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.8, 0.3);

    this.thump(56, 0.16 * s, 0.3);
  }

  slideStart(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.9, 0.4);
  }

  wallRun(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.4);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.5, 0.48);
  }

  vault(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 0.18);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start(now, Math.random() * 0.7, 0.34);
  }

  mantle(): void {
    this.vault();
    this.thump(120, 0.04, 0.15);
  }

  wallJump(): void {
    if (!this.available()) return;
    this.jump();
    this.thump(150, 0.06, 0.2);
  }

  checkpoint(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    for (const [freq, delay, volume] of [
      [740, 0, 0.06],
      [1110, 0.09, 0.055],
    ] as const) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.6);
      osc.connect(gain);
      gain.connect(this.master!);
      osc.start(now + delay);
      osc.stop(now + delay + 0.65);
    }
  }

  finish(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, index) => {
      const osc = context.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = context.createGain();
      const start = now + index * 0.1;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(gain);
      gain.connect(this.master!);
      osc.start(start);
      osc.stop(start + 1.5);
    });
    this.thump(65, 0.12, 0.9);
  }

  uiClick(): void {
    if (!this.available()) return;
    const context = this.context!;
    const now = context.currentTime;
    const osc = context.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1250, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.05);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                          */
  /* ---------------------------------------------------------------- */

  private windSource: AudioBufferSourceNode | null = null;
  private slideSource: AudioBufferSourceNode | null = null;

  private available(): boolean {
    return this.initialised && this.enabled && !!this.context && !!this.master;
  }

  private thump(frequency: number, volume: number, duration: number): void {
    if (!this.context || !this.master) return;
    const context = this.context;
    const now = context.currentTime;
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, frequency * 0.7), now + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private createNoiseBuffer(context: AudioContext, seconds: number, brown: boolean): AudioBuffer {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white;
      }
    }
    return buffer;
  }

  dispose(): void {
    this.windSource?.stop();
    this.slideSource?.stop();
    this.context?.close().catch(() => undefined);
    this.context = null;
    this.initialised = false;
  }
}
