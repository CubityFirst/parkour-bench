export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  async unlock(): Promise<void> {
    if (!this.context) this.initialize();
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  update(speed: number, sliding: boolean, playing: boolean): void {
    if (!this.context || !this.windGain || !this.slideGain) return;
    const now = this.context.currentTime;
    const wind = playing ? Math.max(0, speed - 5) / 8 * 0.14 : 0;
    this.windGain.gain.setTargetAtTime(wind, now, 0.12);
    this.slideGain.gain.setTargetAtTime(playing && sliding ? 0.17 : 0, now, 0.05);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.context.currentTime, 0.03);
    return this.muted;
  }

  play(event: string): void {
    if (!this.context || !this.master || this.muted) return;
    if (event === 'step') this.footstep();
    else if (event === 'jump') this.tone(170, 260, 0.1, 0.09);
    else if (event.startsWith('land:')) this.land(Number(event.split(':')[1]));
    else if (event === 'vault' || event === 'mantle') this.noise(0.1, 700, 0.1);
    else if (event === 'wallrun') this.tone(210, 340, 0.14, 0.1);
    else if (event === 'walljump') this.tone(190, 390, 0.13, 0.12);
  }

  checkpoint(): void {
    this.tone(440, 660, 0.16, 0.12);
    if (!this.context) return;
    window.setTimeout(() => this.tone(660, 880, 0.2, 0.1), 90);
  }

  finish(): void {
    [0, 120, 240, 390].forEach((delay, index) => {
      window.setTimeout(() => this.tone(330 * (1 + index * 0.25), 440 * (1 + index * 0.25), 0.3, 0.13), delay);
    });
  }

  respawn(): void {
    this.noise(0.18, 260, 0.1);
  }

  private initialize(): void {
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(this.context.destination);
    const length = this.context.sampleRate * 2;
    this.noiseBuffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = this.noiseBuffer.getChannelData(0);
    for (let index = 0; index < length; index++) channel[index] = Math.random() * 2 - 1;

    const wind = this.context.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const windFilter = this.context.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 620;
    windFilter.Q.value = 0.45;
    this.windGain = this.context.createGain();
    this.windGain.gain.value = 0;
    wind.connect(windFilter).connect(this.windGain).connect(this.master);
    wind.start();

    const slide = this.context.createBufferSource();
    slide.buffer = this.noiseBuffer;
    slide.loop = true;
    const slideFilter = this.context.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 1050;
    this.slideGain = this.context.createGain();
    this.slideGain.gain.value = 0;
    slide.connect(slideFilter).connect(this.slideGain).connect(this.master);
    slide.start();
  }

  private footstep(): void {
    this.noise(0.055, 240, 0.12);
    this.tone(75, 48, 0.065, 0.08);
  }

  private land(intensity: number): void {
    this.noise(0.12, 190, 0.1 + intensity * 0.13);
    this.tone(82, 42, 0.12, 0.08 + intensity * 0.08);
  }

  private noise(duration: number, frequency: number, volume: number): void {
    if (!this.context || !this.master || !this.noiseBuffer) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now + duration);
  }

  private tone(from: number, to: number, duration: number, volume: number): void {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + duration);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
