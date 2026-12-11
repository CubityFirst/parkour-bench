/**
 * All sound is synthesised with the Web Audio API — no assets to download.
 * Each effect is a short burst of filtered noise or a tiny oscillator
 * envelope, which is plenty for movement feedback.
 */
export class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  private windGain: GainNode | null = null
  private slideGain: GainNode | null = null
  private enabled = true

  /** Must be called from a user gesture (browser autoplay policy). */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext }
    const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext
    if (!Ctor) return

    const ctx = new Ctor()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = this.enabled ? 0.55 : 0
    this.master.connect(ctx.destination)

    // One second of white noise, reused by every noise-based effect.
    const length = ctx.sampleRate
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    this.noiseBuffer = buffer

    this.windGain = this.startLoop(420, 'bandpass', 0)
    this.slideGain = this.startLoop(900, 'lowpass', 0)
  }

  setEnabled(on: boolean): void {
    this.enabled = on
    if (this.master) {
      this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx!.currentTime, 0.05)
    }
  }

  /** A continuously running filtered-noise source with a controllable gain. */
  private startLoop(freq: number, type: BiquadFilterType, gain: number): GainNode | null {
    if (!this.ctx || !this.noiseBuffer || !this.master) return null
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = type === 'bandpass' ? 0.7 : 1
    const g = this.ctx.createGain()
    g.gain.value = gain
    src.connect(filter).connect(g).connect(this.master)
    src.start()
    return g
  }

  private burst(
    duration: number, volume: number, filterType: BiquadFilterType,
    startFreq: number, endFreq: number,
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.master) return
    const t = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.playbackRate.value = 0.8 + Math.random() * 0.4

    const filter = this.ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(startFreq, t)
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + duration)
    filter.Q.value = 1.2

    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)

    src.connect(filter).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + duration + 0.02)
  }

  private tone(
    freq: number, endFreq: number, duration: number, volume: number,
    type: OscillatorType = 'sine', delay = 0,
  ): void {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration)

    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)

    osc.connect(g).connect(this.master)
    osc.start(t)
    osc.stop(t + duration + 0.02)
  }

  // ---- Movement events ----
  footstep(speed: number): void {
    const v = 0.1 + Math.min(0.16, speed * 0.016)
    this.burst(0.09, v, 'bandpass', 1500 + Math.random() * 700, 420)
  }

  jump(): void {
    this.burst(0.1, 0.1, 'highpass', 700, 1800)
    this.tone(220, 330, 0.12, 0.05, 'triangle')
  }

  land(speed: number): void {
    const v = Math.min(0.34, 0.07 + speed * 0.018)
    this.burst(0.19, v, 'lowpass', 900, 110)
    this.tone(110, 58, 0.16, v * 0.5, 'sine')
  }

  slideStart(): void {
    this.burst(0.14, 0.16, 'bandpass', 2400, 900)
    if (this.slideGain && this.ctx) {
      this.slideGain.gain.setTargetAtTime(0.1, this.ctx.currentTime, 0.04)
    }
  }

  slideEnd(): void {
    if (this.slideGain && this.ctx) {
      this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08)
    }
  }

  wallRun(): void {
    this.burst(0.3, 0.14, 'bandpass', 1800, 500)
  }

  vault(): void {
    this.burst(0.16, 0.15, 'bandpass', 1200, 400)
    this.tone(180, 260, 0.14, 0.05, 'triangle')
  }

  checkpoint(): void {
    this.tone(660, 660, 0.14, 0.1, 'sine')
    this.tone(990, 990, 0.2, 0.09, 'sine', 0.1)
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => this.tone(f, f, 0.5, 0.11, 'sine', i * 0.1))
  }

  respawn(): void {
    this.tone(330, 160, 0.26, 0.08, 'triangle')
  }

  /** Wind volume follows speed; call every frame. */
  setSpeed(speed: number): void {
    if (!this.windGain || !this.ctx) return
    const target = Math.max(0, Math.min(0.12, (speed - 5) * 0.016))
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12)
  }

  silenceLoops(): void {
    if (!this.ctx) return
    this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
    this.slideGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
  }

  dispose(): void {
    void this.ctx?.close()
    this.ctx = null
  }
}
