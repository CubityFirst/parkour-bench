/**
 * Everything is synthesised at runtime with the Web Audio API — no asset downloads.
 * Noise bursts shaped by filters give footsteps/landings; oscillators give the
 * movement cues; a looping filtered-noise bed gives slide and wind.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private slideSource: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;

  enabled = true;
  private started = false;

  /** Must be called from a user gesture (the Start button). */
  init() {
    if (this.started) { void this.ctx?.resume(); return; }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    // 2 seconds of white noise, reused by every noise-based effect.
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    this.buildWind();
    this.buildSlide();
    this.started = true;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.55 : 0;
  }

  suspend() { void this.ctx?.suspend(); }
  resume() { void this.ctx?.resume(); }

  private get ok(): boolean { return this.enabled && !!this.ctx && this.ctx.state === 'running'; }
  private now(): number { return this.ctx!.currentTime; }

  private noise(duration: number, gain: number, type: BiquadFilterType, freq: number, q = 1) {
    if (!this.ok) return;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    const t = this.now();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(t, Math.random() * 1.5);
    src.stop(t + duration + 0.05);
  }

  private tone(freq: number, endFreq: number, duration: number, gain: number, type: OscillatorType = 'sine', delay = 0) {
    if (!this.ok) return;
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    const g = ctx.createGain();
    const t = this.now() + delay;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  // ---------------------------------------------------------------- loops

  private buildWind() {
    const ctx = this.ctx!;
    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 650;
    this.windFilter.Q.value = 0.7;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSource.connect(this.windFilter).connect(this.windGain).connect(this.master!);
    this.windSource.start();
  }

  private buildSlide() {
    const ctx = this.ctx!;
    this.slideSource = ctx.createBufferSource();
    this.slideSource.buffer = this.noiseBuffer;
    this.slideSource.loop = true;
    this.slideFilter = ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass';
    this.slideFilter.frequency.value = 1400;
    this.slideFilter.Q.value = 1.4;
    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    this.slideSource.connect(this.slideFilter).connect(this.slideGain).connect(this.master!);
    this.slideSource.start();
  }

  /** Wind intensity follows speed; called every rendered frame. */
  setWind(speed: number) {
    if (!this.ok || !this.windGain || !this.windFilter) return;
    const t = this.now();
    const amount = Math.max(0, Math.min(1, (speed - 5.5) / 9));
    this.windGain.gain.setTargetAtTime(amount * 0.17, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(500 + amount * 900, t, 0.3);
  }

  // ---------------------------------------------------------------- one-shots

  footstep(intensity: number) {
    this.noise(0.1, 0.1 + intensity * 0.16, 'lowpass', 900 + intensity * 700, 1.1);
  }

  jump() {
    this.noise(0.12, 0.12, 'highpass', 700);
    this.tone(330, 520, 0.12, 0.05, 'triangle');
  }

  land(intensity: number) {
    this.noise(0.22, 0.14 + intensity * 0.3, 'lowpass', 420 + intensity * 300, 1.2);
    this.tone(150, 60, 0.18, 0.05 + intensity * 0.1, 'sine');
  }

  vault() {
    this.noise(0.26, 0.16, 'bandpass', 1500, 1.1);
    this.tone(240, 400, 0.16, 0.04, 'triangle');
  }

  mantle() {
    this.noise(0.3, 0.14, 'lowpass', 1100, 0.9);
  }

  wallRun() {
    if (!this.ok || !this.slideGain) return;
    this.slideFilter!.frequency.setTargetAtTime(2400, this.now(), 0.05);
    this.slideGain.gain.setTargetAtTime(0.1, this.now(), 0.05);
  }

  wallRunStop() {
    if (!this.ok || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(0, this.now(), 0.08);
  }

  wallJump() {
    this.wallRunStop();
    this.noise(0.16, 0.2, 'bandpass', 900, 1);
    this.tone(400, 680, 0.14, 0.06, 'triangle');
  }

  slideStart() {
    if (!this.ok || !this.slideGain) return;
    this.slideFilter!.frequency.setTargetAtTime(1200, this.now(), 0.05);
    this.slideGain.gain.setTargetAtTime(0.16, this.now(), 0.04);
    this.noise(0.3, 0.2, 'lowpass', 1800, 0.8);
  }

  slideUpdate(speed: number) {
    if (!this.ok || !this.slideGain) return;
    const amount = Math.max(0, Math.min(1, speed / 13));
    this.slideGain.gain.setTargetAtTime(0.05 + amount * 0.14, this.now(), 0.1);
  }

  slideStop() {
    if (!this.ok || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(0, this.now(), 0.1);
  }

  checkpoint() {
    this.tone(660, 660, 0.16, 0.08, 'sine');
    this.tone(990, 990, 0.26, 0.07, 'sine', 0.1);
  }

  finish() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n, 0.5, 0.09, 'triangle', i * 0.11));
  }

  respawn() {
    this.slideStop();
    this.tone(220, 110, 0.3, 0.07, 'sine');
  }

  uiClick() {
    this.tone(880, 880, 0.05, 0.04, 'square');
  }
}
