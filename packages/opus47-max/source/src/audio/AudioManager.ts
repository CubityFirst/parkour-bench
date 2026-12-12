/**
 * Procedurally-generated SFX via the Web Audio API.
 * No external samples.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windNode: { gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private slideNode: { gain: GainNode; src: AudioBufferSourceNode; filter: BiquadFilterNode } | null = null;

  private noiseBuffer: AudioBuffer | null = null;

  isReady(): boolean {
    return this.ctx != null && this.ctx.state === "running";
  }

  /** Called from a user gesture so the AudioContext is allowed. */
  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const C = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
    this.ctx = new C();
    const master = this.ctx.createGain();
    master.gain.value = 0.7;
    master.connect(this.ctx.destination);
    this.master = master;

    // Pre-generate ~2s of white/pink noise
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 2, sr);
    const data = buf.getChannelData(0);
    // Pink-ish noise (Voss approximation)
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      const pink = b0 + b1 + b2 + w * 0.1848;
      data[i] = pink * 0.11;
    }
    this.noiseBuffer = buf;
  }

  /** Volume from settings 0..1 */
  setMasterVolume(v: number): void {
    if (this.master) this.master.gain.value = Math.max(0, Math.min(1, v));
  }

  stopAll(): void {
    this.stopSlide();
    this.stopWind();
  }

  // ---------- One-shots ----------
  playFootstep(fast: boolean): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = fast ? 1100 : 820;
    filter.Q.value = 1.1;
    const gain = c.createGain();
    gain.gain.value = 0;
    const now = c.currentTime;
    const dur = fast ? 0.085 : 0.11;
    const peak = fast ? 0.24 : 0.17;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(now, Math.random() * 0.3, dur + 0.02);
    src.stop(now + dur + 0.05);
  }

  playJump(): void {
    if (!this.ctx || !this.master) return;
    const c = this.ctx;
    const osc = c.createOscillator();
    osc.type = "sine";
    const gain = c.createGain();
    gain.gain.value = 0;
    const now = c.currentTime;
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playLand(impact: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const c = this.ctx;
    // Thud: low sine + short noise burst
    const osc = c.createOscillator();
    osc.type = "sine";
    const og = c.createGain();
    og.gain.value = 0;
    const now = c.currentTime;
    const f0 = 70 + 40 * impact;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.14);
    og.gain.setValueAtTime(0, now);
    og.gain.linearRampToValueAtTime(0.5 * impact, now + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(og).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.28);

    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    const nf = c.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 500;
    const ng = c.createGain();
    ng.gain.value = 0;
    ng.gain.setValueAtTime(0, now);
    ng.gain.linearRampToValueAtTime(0.35 * impact, now + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    src.connect(nf).connect(ng).connect(this.master);
    src.start(now, Math.random() * 0.2, 0.2);
    src.stop(now + 0.2);
  }

  playCheckpoint(): void {
    if (!this.ctx || !this.master) return;
    const c = this.ctx;
    const now = c.currentTime;
    const freqs = [523.25, 783.99]; // C5, G5
    freqs.forEach((f, i) => {
      const osc = c.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = f;
      const g = c.createGain();
      g.gain.value = 0;
      g.gain.setValueAtTime(0, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.22, now + i * 0.06 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.3);
      osc.connect(g).connect(this.master!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.35);
    });
  }

  playFinish(): void {
    if (!this.ctx || !this.master) return;
    const c = this.ctx;
    const now = c.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      const osc = c.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = f;
      const g = c.createGain();
      const t0 = now + i * 0.04;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.0);
      osc.connect(g).connect(this.master!);
      osc.start(t0);
      osc.stop(t0 + 1.1);
    });
  }

  // ---------- Loops ----------
  updateWind(speed: number, maxSpeed: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const target = Math.max(0, Math.min(1, (speed - 4) / (maxSpeed - 4 + 0.01))) * 0.22;
    if (target < 0.01) {
      this.stopWind();
      return;
    }
    if (!this.windNode) {
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const gain = c.createGain();
      gain.gain.value = 0;
      const filter = c.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 350;
      src.connect(filter).connect(gain).connect(this.master);
      src.start();
      this.windNode = { src, gain };
    }
    this.windNode.gain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.1);
  }

  stopWind(): void {
    if (!this.windNode || !this.ctx) return;
    const node = this.windNode;
    node.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1);
    setTimeout(() => {
      try { node.src.stop(); } catch { /* ignore */ }
    }, 200);
    this.windNode = null;
  }

  startSlide(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    this.stopSlide();
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 650;
    filter.Q.value = 0.7;
    const gain = c.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.28, c.currentTime + 0.03);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    this.slideNode = { src, gain, filter };
  }

  stopSlide(): void {
    if (!this.slideNode || !this.ctx) return;
    const node = this.slideNode;
    const now = this.ctx.currentTime;
    node.gain.gain.cancelScheduledValues(now);
    node.gain.gain.setValueAtTime(node.gain.gain.value, now);
    node.gain.gain.linearRampToValueAtTime(0, now + 0.08);
    setTimeout(() => {
      try { node.src.stop(); } catch { /* ignore */ }
    }, 140);
    this.slideNode = null;
  }
}
