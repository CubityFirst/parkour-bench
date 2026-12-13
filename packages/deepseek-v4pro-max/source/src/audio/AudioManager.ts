/**
 * Fully procedural sound design via the Web Audio API — no assets.
 * Footsteps, jump/land, slide hiss, wall-run scuff, sprint wind,
 * checkpoint chime and a finish sting. Everything routes through a master
 * compressor so overlapping effects never clip.
 */

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;
  private wallGain: GainNode | null = null;

  private lastStepSide = 1;
  private enabled = true;

  /** Must be called from a user gesture. */
  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      comp.connect(this.ctx.destination);

      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.85 : 0;
      this.master.connect(comp);

      // shared white-noise buffer
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      // continuous wind bed
      const wind = this.ctx.createBufferSource();
      wind.buffer = this.noiseBuf;
      wind.loop = true;
      const wf = this.ctx.createBiquadFilter();
      wf.type = "lowpass";
      wf.frequency.value = 420;
      const wg = this.ctx.createGain();
      wg.gain.value = 0;
      wind.connect(wf).connect(wg).connect(this.master);
      wind.start();
      this.windGain = wg;

      // slide bed
      const slide = this.ctx.createBufferSource();
      slide.buffer = this.noiseBuf;
      slide.loop = true;
      const sf = this.ctx.createBiquadFilter();
      sf.type = "bandpass";
      sf.frequency.value = 900;
      sf.Q.value = 0.7;
      const sg = this.ctx.createGain();
      sg.gain.value = 0;
      slide.connect(sf).connect(sg).connect(this.master);
      slide.start();
      this.slideGain = sg;

      // wall-run bed
      const wall = this.ctx.createBufferSource();
      wall.buffer = this.noiseBuf;
      wall.loop = true;
      wall.playbackRate.value = 0.7;
      const wlf = this.ctx.createBiquadFilter();
      wlf.type = "bandpass";
      wlf.frequency.value = 500;
      wlf.Q.value = 1.2;
      const wg2 = this.ctx.createGain();
      wg2.gain.value = 0;
      wall.connect(wlf).connect(wg2).connect(this.master);
      wall.start();
      this.wallGain = wg2;
    } catch {
      this.ctx = null;
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.05);
    }
  }

  private env(peak: number, dur: number): GainNode | null {
    if (!this.ctx || !this.master) return null;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    g.connect(this.master);
    return g;
  }

  private burst(
    peak: number,
    dur: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 1,
    rate = 1,
  ): void {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.playbackRate.value = rate;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.env(peak, dur);
    if (!g) return;
    src.connect(f).connect(g);
    src.start();
    src.stop(this.ctx.currentTime + dur + 0.05);
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    peak: number,
    dur: number,
    delay = 0,
  ): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  footstep(speedT: number): void {
    this.lastStepSide *= -1;
    const hard = 0.35 + speedT * 0.45;
    this.burst(hard, 0.09, "lowpass", 480 + speedT * 500 + this.lastStepSide * 40, 0.8, 0.9 + speedT * 0.5);
  }

  jump(): void {
    this.tone("sine", 330, 620, 0.22, 0.14);
  }

  land(impact: number): void {
    const k = Math.min(1, impact / 18);
    this.burst(0.3 + k * 0.4, 0.12, "lowpass", 300, 0.6);
    this.tone("sine", 110, 55, 0.25 * k + 0.1, 0.12);
  }

  vault(): void {
    this.burst(0.25, 0.22, "bandpass", 700, 0.8, 1.4);
  }

  checkpoint(): void {
    this.tone("sine", 660, 660, 0.2, 0.1);
    this.tone("sine", 990, 990, 0.18, 0.22, 0.09);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone("triangle", f, f, 0.22, 0.4, i * 0.11));
  }

  /** Per-frame continuous beds: wind with sprint speed, slide hiss, wall scuff. */
  update(speedT: number, sliding: boolean, wallrun: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(
        Math.max(0, (speedT - 0.55) / 0.45) * 0.13,
        t,
        0.12,
      );
    }
    if (this.slideGain) {
      this.slideGain.gain.setTargetAtTime(sliding ? 0.22 : 0, t, sliding ? 0.05 : 0.1);
    }
    if (this.wallGain) {
      this.wallGain.gain.setTargetAtTime(wallrun ? 0.2 : 0, t, wallrun ? 0.04 : 0.1);
    }
  }

  dispose(): void {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
