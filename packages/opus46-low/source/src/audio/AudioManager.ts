export class AudioManager {
  private ctx: AudioContext | null = null;
  private initialized = false;

  init() {
    if (this.initialized) return;
    this.ctx = new AudioContext();
    this.initialized = true;
  }

  private play(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.1) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private playNoise(duration: number, volume = 0.05) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * volume;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  }

  playFootstep() {
    this.playNoise(0.08, 0.03);
    this.play(80 + Math.random() * 40, 0.06, 'triangle', 0.03);
  }

  playJump() {
    this.play(200, 0.15, 'sine', 0.08);
    this.play(300, 0.1, 'sine', 0.05);
  }

  playLand() {
    this.playNoise(0.12, 0.06);
    this.play(60, 0.15, 'triangle', 0.06);
  }

  playCheckpoint() {
    this.play(523, 0.15, 'sine', 0.1);
    setTimeout(() => this.play(659, 0.15, 'sine', 0.1), 100);
    setTimeout(() => this.play(784, 0.2, 'sine', 0.1), 200);
  }

  playFinish() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      setTimeout(() => this.play(n, 0.3, 'sine', 0.12), i * 150);
    });
  }
}
