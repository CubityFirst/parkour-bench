/**
 * AudioManager - entirely procedural sound via the Web Audio API.
 * No audio files: every effect is synthesised from oscillators and filtered
 * noise. Movement feedback (footsteps, jump, land, slide, wall, wind) plus
 * UI stingers (checkpoint, finish).
 *
 * The AudioContext must be created/resumed from a user gesture, so call
 * `resume()` when the player starts the game.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // continuous wind
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  // continuous slide
  private slideSource: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;

  enabled = true;
  private volume = 0.7;

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? this.volume : 0;
  }

  private init() {
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? this.volume : 0;
    this.master.connect(ctx.destination);

    // white-noise buffer (1s) reused everywhere
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // persistent wind bed
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 650;
    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = buf;
    this.windSource.loop = true;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSource.start();
  }

  private now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private noise(): AudioBufferSourceNode | null {
    if (!this.ctx || !this.noiseBuffer) return null;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    s.loop = true;
    return s;
  }

  // -------------------------------------------------------------------------
  footstep() {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    const src = this.noise();
    if (!src) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400 + Math.random() * 400;
    const g = this.ctx.createGain();
    const vol = 0.12;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.1);
  }

  jump() {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.11);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  land(speed: number) {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    const amt = Math.min(1, speed / 14);
    // low thud
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.14);
    og.gain.setValueAtTime(0.12 + amt * 0.12, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(og);
    og.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
    // noise impact
    const src = this.noise();
    if (src) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08 + amt * 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + 0.12);
    }
  }

  slide(on: boolean) {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    if (on) {
      if (this.slideSource) return;
      const src = this.noise();
      if (!src) return;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.05);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
      this.slideSource = src;
      this.slideGain = g;
    } else {
      if (this.slideSource && this.slideGain) {
        const g = this.slideGain;
        const src = this.slideSource;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        src.stop(t + 0.14);
        this.slideSource = null;
        this.slideGain = null;
      }
    }
  }

  wall() {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    const src = this.noise();
    if (!src) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.32);
  }

  vault() {
    if (!this.ctx || !this.master) return;
    const t = this.now();
    const src = this.noise();
    if (!src) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, t);
    filter.frequency.exponentialRampToValueAtTime(1600, t + 0.12);
    filter.frequency.exponentialRampToValueAtTime(400, t + 0.26);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.13, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.3);
  }

  setWind(level: number) {
    if (!this.windGain || !this.ctx) return;
    const target = level * 0.14;
    this.windGain.gain.setTargetAtTime(target, this.now(), 0.15);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(500 + level * 900, this.now(), 0.2);
    }
  }

  checkpoint() {
    this.chime([523.25, 783.99], 0.16);
  }

  finish() {
    this.chime([523.25, 659.25, 783.99, 1046.5], 0.5, 0.11);
  }

  private chime(freqs: number[], dur: number, step = 0.08) {
    if (!this.ctx || !this.master) return;
    const t0 = this.now();
    freqs.forEach((f, i) => {
      const t = t0 + i * step;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }
}
