import { SoundHooks } from "../player/types";

/**
 * Lightweight procedural sound using the Web Audio API — no external assets.
 * Footsteps, jumps, landings, slide/wall whooshes, checkpoint and finish
 * stings, plus a sprint-wind layer whose volume follows player speed.
 */
export class AudioManager implements SoundHooks {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noiseBuffer!: AudioBuffer;

  private windGain!: GainNode;
  private slideGain!: GainNode;
  private slideSrc: AudioBufferSourceNode | null = null;
  enabled = true;

  /** Must be called from a user gesture (e.g. Start button). */
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const Ctor =
      window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    // Pre-render a short white-noise buffer.
    const len = this.ctx.sampleRate * 1.0;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Persistent wind layer (always playing, gain driven by speed).
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 500;
    windFilter.Q.value = 0.6;
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    wind.connect(windFilter).connect(this.windGain).connect(this.master);
    wind.start();

    // Slide layer.
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    const slideFilter = this.ctx.createBiquadFilter();
    slideFilter.type = "lowpass";
    slideFilter.frequency.value = 900;
    this.slideGain.connect(this.master);
    this.slideFilterNode = slideFilter;
    slideFilter.connect(this.slideGain);
  }

  private slideFilterNode!: BiquadFilterNode;

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
    if (!this.ctx || !this.enabled) return;
    const t = this.now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, freq: number, type: BiquadFilterType = "lowpass") {
    if (!this.ctx || !this.enabled) return;
    const t = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // ---- SoundHooks ----
  footstep() {
    this.noise(0.08, 0.12, 1800, "bandpass");
  }
  jump() {
    this.tone(260, 0.16, "sine", 0.18, 440);
  }
  land(strength: number) {
    this.noise(0.14, 0.18 + strength * 0.25, 500);
    this.tone(120, 0.1, "sine", 0.12 + strength * 0.1);
  }
  slide(on: boolean) {
    if (!this.ctx) return;
    if (on) {
      if (this.slideSrc) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      src.connect(this.slideFilterNode);
      src.start();
      this.slideSrc = src;
      this.slideGain.gain.cancelScheduledValues(this.now());
      this.slideGain.gain.setTargetAtTime(0.22, this.now(), 0.02);
    } else {
      this.slideGain.gain.setTargetAtTime(0, this.now(), 0.05);
      const s = this.slideSrc;
      this.slideSrc = null;
      if (s) setTimeout(() => s.stop(), 200);
    }
  }
  wallrun(on: boolean) {
    if (on) this.noise(0.3, 0.16, 1200, "bandpass");
  }
  vault() {
    this.noise(0.18, 0.14, 2200, "bandpass");
    this.tone(330, 0.12, "triangle", 0.1);
  }
  checkpoint() {
    this.tone(660, 0.12, "sine", 0.2);
    this.tone(990, 0.16, "sine", 0.18);
  }
  finish() {
    this.tone(523, 0.2, "sine", 0.22);
    setTimeout(() => this.tone(659, 0.2, "sine", 0.22), 110);
    setTimeout(() => this.tone(784, 0.35, "sine", 0.24), 230);
  }

  /** 0..1 sprint intensity. */
  setWind(level: number) {
    if (!this.ctx) return;
    this.windGain.gain.setTargetAtTime(level * 0.16, this.now(), 0.1);
  }
}
