/** All sound is synthesized with the Web Audio API — no audio files are loaded. */
export class AudioManager {
  private ctx: AudioContext;
  private master: GainNode;
  private noiseBuffer: AudioBuffer;

  private slideGain: GainNode;
  private windGain: GainNode;

  constructor() {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.noiseBuffer = this.makeNoiseBuffer(2);

    const slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;
    const slideFilter = this.ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 1700;
    slideFilter.Q.value = 0.6;
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    slideSrc.connect(slideFilter).connect(this.slideGain).connect(this.master);
    slideSrc.start();

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 850;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();
  }

  unlock(): void {
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private now(): number {
    return this.ctx.currentTime;
  }

  private makeNoiseBuffer(seconds: number): AudioBuffer {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gain: number, glideTo?: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.now());
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), this.now() + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, this.now());
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), this.now() + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, this.now() + duration);
    osc.connect(g).connect(this.master);
    osc.start();
    osc.stop(this.now() + duration + 0.02);
  }

  private playNoiseBurst(duration: number, freq: number, gain: number, type: BiquadFilterType = 'bandpass'): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, gain), this.now());
    g.gain.exponentialRampToValueAtTime(0.0001, this.now() + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    src.stop(this.now() + duration + 0.02);
  }

  footstep(intensity: number): void {
    this.playNoiseBurst(0.07, 1300 + Math.random() * 500, 0.1 * intensity, 'bandpass');
  }

  jump(): void {
    this.playTone(420, 0.12, 'sine', 0.18, 760);
  }

  land(impactSpeed: number): void {
    const g = Math.min(0.3, 0.07 + impactSpeed * 0.018);
    this.playNoiseBurst(0.18, 220, g, 'lowpass');
    this.playTone(85, 0.15, 'sine', g * 0.6);
  }

  vault(): void {
    this.playNoiseBurst(0.12, 950, 0.1, 'bandpass');
  }

  checkpointSound(): void {
    this.playTone(520, 0.12, 'triangle', 0.2, 520);
    window.setTimeout(() => this.playTone(780, 0.18, 'triangle', 0.2, 780), 110);
  }

  finishSound(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => window.setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.22), i * 120));
  }

  updateSlide(active: boolean, speed: number): void {
    const target = active ? Math.min(0.22, 0.05 + speed * 0.012) : 0;
    this.slideGain.gain.setTargetAtTime(target, this.now(), 0.08);
  }

  updateWind(active: boolean, intensity: number): void {
    const target = active ? Math.min(0.18, intensity * 0.016) : 0;
    this.windGain.gain.setTargetAtTime(target, this.now(), 0.25);
  }
}
