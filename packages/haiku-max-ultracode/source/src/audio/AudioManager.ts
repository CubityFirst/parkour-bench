/**
 * Procedural sound effects built from oscillators and a shared noise buffer, so no audio files are
 * downloaded. Every method is a no-op until unlock() runs inside a user gesture, and when audio is
 * unavailable the game still plays normally.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private muted = false;

  /** Creates the audio graph. Call it from the Start button so browsers allow playback. */
  unlock(): void {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const context = new AudioCtor();
    const master = context.createGain();
    master.gain.value = this.muted ? 0 : 0.55;
    master.connect(context.destination);

    const length = Math.floor(context.sampleRate * 1.5);
    const noise = context.createBuffer(1, length, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;

    this.context = context;
    this.master = master;
    this.noise = noise;
    this.startWind();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
  }

  /** Continuous wind bed. Its level follows horizontal speed; call it once per frame. */
  setWind(speed: number): void {
    if (!this.context || !this.wind) return;
    const level = this.muted ? 0 : Math.min(1, Math.max(0, (speed - 6) / 8));
    const now = this.context.currentTime;
    this.wind.gain.gain.setTargetAtTime(level * 0.09, now, 0.25);
    this.wind.filter.frequency.setTargetAtTime(380 + level * 900, now, 0.25);
  }

  footstep(sprinting: boolean): void {
    this.burst('lowpass', sprinting ? 700 : 520, 260, 0.07, sprinting ? 0.09 : 0.06);
  }

  jump(): void {
    this.tone(240, 520, 0.16, 'sine', 0.07);
    this.burst('bandpass', 1600, 800, 0.14, 0.03);
  }

  land(impact: number): void {
    const gain = Math.min(0.22, 0.05 + impact * 0.01);
    this.tone(120, 46, 0.22, 'sine', gain);
    this.burst('lowpass', 700, 180, 0.09, gain * 0.6);
  }

  slide(): void {
    this.burst('bandpass', 1400, 420, 0.5, 0.06);
  }

  vault(): void {
    this.burst('bandpass', 700, 1500, 0.26, 0.05);
    this.tone(300, 230, 0.2, 'triangle', 0.03);
  }

  wallRun(): void {
    this.burst('highpass', 2400, 1300, 0.32, 0.035);
  }

  checkpoint(): void {
    this.tone(660, 660, 0.14, 'triangle', 0.08);
    this.tone(990, 990, 0.3, 'triangle', 0.08, 0.09);
  }

  respawn(): void {
    this.tone(420, 120, 0.4, 'sine', 0.05);
  }

  finish(): void {
    [523, 659, 784, 1047].forEach((frequency, i) => this.tone(frequency, frequency, 0.45, 'triangle', 0.07, i * 0.11));
  }

  click(): void {
    this.tone(900, 900, 0.04, 'sine', 0.03);
  }

  private get ready(): { context: AudioContext; out: GainNode } | null {
    if (!this.context || !this.master || this.muted) return null;
    return { context: this.context, out: this.master };
  }

  private startWind(): void {
    const context = this.context;
    const master = this.master;
    const noise = this.noise;
    if (!context || !master || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.6;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    this.wind = { gain, filter };
  }

  private tone(from: number, to: number, duration: number, type: OscillatorType, gain: number, delay = 0): void {
    const ready = this.ready;
    if (!ready) return;
    const { context, out } = ready;
    const t0 = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, t0);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
    envelope.gain.setValueAtTime(0.0001, t0);
    envelope.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    oscillator.connect(envelope).connect(out);
    oscillator.start(t0);
    oscillator.stop(t0 + duration + 0.05);
  }

  private burst(type: BiquadFilterType, fromHz: number, toHz: number, duration: number, gain: number, delay = 0): void {
    const ready = this.ready;
    if (!ready || !this.noise) return;
    const { context, out } = ready;
    const t0 = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(fromHz, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), t0 + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, t0);
    envelope.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(envelope).connect(out);
    source.start(t0, Math.random(), duration + 0.05);
  }
}
