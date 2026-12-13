/* ============================================================================
   AudioManager — lightweight procedural sound via the Web Audio API. No assets.

   The context is created on the first user gesture (Start) to satisfy browser
   autoplay policies. Every effect is synthesised from oscillators and filtered
   noise. A continuous wind layer scales with speed.
   ========================================================================== */

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noiseBuffer!: AudioBuffer;
  private wind!: { gain: GainNode };
  private slideGain: GainNode | null = null;
  private enabled = true;
  private muted = false;

  init(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(ctx.destination);

    // one second of white noise, reused everywhere
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // continuous wind layer (lowpassed noise), silent until the player speeds up
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 650;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(this.master);
    windSrc.start();
    this.wind = { gain: windGain };
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.value = m ? 0 : 0.6;
  }

  setEnabled(e: boolean): void { this.enabled = e; }

  /** Create, start and auto-stop a looping noise source. Callers connect it and
   *  schedule their own gain envelope (start must precede stop). */
  private noise(dur: number): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const now = this.ctx!.currentTime;
    src.start(now);
    src.stop(now + dur);
    return src;
  }

  private canPlay(): boolean {
    return this.enabled && !!this.ctx && this.ctx.state === 'running';
  }

  footstep(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = this.noise(0.08);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 900 + Math.random() * 400;
    filt.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(filt).connect(g).connect(this.master);
  }

  jump(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  land(intensity: number): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const amp = Math.min(0.22, 0.05 + intensity * 0.012);
    const src = this.noise(0.14);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(filt).connect(g).connect(this.master);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);
    const og = ctx.createGain();
    og.gain.setValueAtTime(amp * 0.8, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(og).connect(this.master);
    osc.start(t); osc.stop(t + 0.14);
  }

  slideStart(): void {
    if (!this.canPlay() || this.slideGain) return;
    const ctx = this.ctx!;
    const src = this.noise(2.5);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1600;
    filt.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
    src.connect(filt).connect(g).connect(this.master);
    this.slideGain = g;
  }

  slideStop(): void {
    if (!this.ctx || !this.slideGain) return;
    const t = this.ctx.currentTime;
    this.slideGain.gain.cancelScheduledValues(t);
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t);
    this.slideGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    this.slideGain = null;
  }

  wallAttach(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = this.noise(0.18);
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(filt).connect(g).connect(this.master);
  }

  setWind(speed01: number): void {
    if (!this.ctx) return;
    const target = Math.min(0.14, Math.max(0, speed01 - 0.35) * 0.2);
    this.wind.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.2);
  }

  checkpoint(): void {
    if (!this.canPlay()) return;
    this.tone(660, 0.0, 0.1, 0.12);
    this.tone(990, 0.08, 0.14, 0.1);
  }

  finish(): void {
    if (!this.canPlay()) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.tone(f, i * 0.1, 0.4, 0.12));
  }

  private tone(freq: number, delay: number, dur: number, amp: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  dispose(): void {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
