/**
 * Lightweight procedural sound effects via the Web Audio API — no external
 * audio assets. Every sound is a short synthesized burst of oscillator/noise.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  muted = false;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainValue: number, freqEnd?: number) {
    if (this.muted) return;
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  private noiseBurst(duration: number, gainValue: number, filterFreq: number) {
    if (this.muted) return;
    const ctx = this.getCtx();
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + duration);
  }

  footstep() {
    this.noiseBurst(0.06, 0.18, 900);
  }

  jump() {
    this.tone(420, 0.14, 'triangle', 0.22, 620);
  }

  land() {
    this.noiseBurst(0.09, 0.3, 500);
  }

  slide() {
    this.noiseBurst(0.3, 0.12, 2200);
  }

  checkpoint() {
    this.tone(660, 0.1, 'sine', 0.18, 880);
    setTimeout(() => this.tone(990, 0.12, 'sine', 0.16), 90);
  }

  levelComplete() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'sine', 0.2), i * 110);
    });
  }

  vault() {
    this.tone(260, 0.1, 'square', 0.12, 180);
  }

  setWind(intensity: number) {
    if (this.muted) {
      if (this.windGain) this.windGain.gain.value = 0;
      return;
    }
    const ctx = this.getCtx();
    if (!this.windSource) {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 500;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      this.windSource = source;
      this.windGain = gain;
    }
    this.windGain!.gain.setTargetAtTime(Math.min(0.14, intensity), ctx.currentTime, 0.15);
  }
}
