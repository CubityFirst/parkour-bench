export class AudioManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private initContext() {
    if (this.audioContext) return;

    try {
      this.audioContext = new AudioContext();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.audioContext.destination);
    } catch {
      console.warn('Web Audio not available');
    }
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', attack = 0.01, decay = 0.1) {
    this.initContext();
    if (!this.audioContext || !this.masterGain) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = type;
    osc.frequency.value = frequency;

    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.01, now + attack + decay);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  private playNoise(duration: number, attack = 0.01, decay = 0.1) {
    this.initContext();
    if (!this.audioContext || !this.masterGain) return;

    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;

    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2000;

    const gain = this.audioContext.createGain();
    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.01, now + attack + decay);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start();
  }

  playJump() {
    this.playTone(200, 0.15, 'sine', 0.01, 0.12);
    this.playTone(300, 0.1, 'sine', 0.02, 0.08);
  }

  playLand() {
    this.playNoise(0.15, 0.01, 0.12);
    this.playTone(80, 0.1, 'sine', 0.01, 0.08);
  }

  playSlide() {
    this.playNoise(0.3, 0.02, 0.25);
    this.playTone(100, 0.2, 'sawtooth', 0.02, 0.15);
  }

  playVault() {
    this.playTone(250, 0.15, 'triangle', 0.01, 0.1);
    this.playTone(350, 0.1, 'triangle', 0.05, 0.08);
  }

  playCheckpoint() {
    this.playTone(440, 0.15, 'sine', 0.01, 0.1);
    setTimeout(() => this.playTone(550, 0.15, 'sine', 0.01, 0.12), 100);
    setTimeout(() => this.playTone(660, 0.2, 'sine', 0.01, 0.15), 200);
  }

  playFinish() {
    this.playTone(440, 0.2, 'sine', 0.01, 0.15);
    setTimeout(() => this.playTone(550, 0.2, 'sine', 0.01, 0.15), 100);
    setTimeout(() => this.playTone(660, 0.2, 'sine', 0.01, 0.15), 200);
    setTimeout(() => this.playTone(880, 0.4, 'sine', 0.01, 0.35), 300);
  }
}
