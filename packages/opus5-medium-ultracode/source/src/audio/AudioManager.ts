/**
 * AudioManager
 * ------------
 * Every sound is synthesised with the Web Audio API — no files, no loading.
 * Footsteps and impacts are short filtered noise bursts; the UI stingers are
 * simple enveloped oscillators; sprint wind is a continuously-running noise
 * bed whose filter and gain track the player's speed.
 *
 * The AudioContext is created lazily on the first user gesture so browsers
 * never block it.
 */

export class AudioManager {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private noiseBuffer!: AudioBuffer

  private windSource: AudioBufferSourceNode | null = null
  private windGain!: GainNode
  private windFilter!: BiquadFilterNode

  private slideSource: AudioBufferSourceNode | null = null
  private slideGain!: GainNode

  private _volume = 0.6
  private muted = false

  get ready(): boolean { return this.ctx !== null }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    try {
      this.ctx = new Ctor()
    } catch {
      this.ctx = null
      return
    }
    const ctx = this.ctx

    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : this._volume
    this.master.connect(ctx.destination)

    // 2 s of white noise, reused by every noise-based sound.
    const len = Math.floor(ctx.sampleRate * 2)
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = this.noiseBuffer.getChannelData(0)
    let seed = 7919
    for (let i = 0; i < len; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0
      data[i] = (seed / 2147483648) - 1
    }

    // --- sprint wind bed ---
    this.windFilter = ctx.createBiquadFilter()
    this.windFilter.type = 'bandpass'
    this.windFilter.frequency.value = 500
    this.windFilter.Q.value = 0.7
    this.windGain = ctx.createGain()
    this.windGain.gain.value = 0
    this.windSource = ctx.createBufferSource()
    this.windSource.buffer = this.noiseBuffer
    this.windSource.loop = true
    this.windSource.connect(this.windFilter)
    this.windFilter.connect(this.windGain)
    this.windGain.connect(this.master)
    this.windSource.start()

    // --- slide bed (gated on and off) ---
    const slideFilter = ctx.createBiquadFilter()
    slideFilter.type = 'lowpass'
    slideFilter.frequency.value = 1600
    this.slideGain = ctx.createGain()
    this.slideGain.gain.value = 0
    this.slideSource = ctx.createBufferSource()
    this.slideSource.buffer = this.noiseBuffer
    this.slideSource.loop = true
    this.slideSource.connect(slideFilter)
    slideFilter.connect(this.slideGain)
    this.slideGain.connect(this.master)
    this.slideSource.start()
  }

  set volume(v: number) {
    this._volume = v
    if (this.ctx) this.master.gain.value = this.muted ? 0 : v
  }
  get volume(): number { return this._volume }

  setMuted(m: boolean): void {
    this.muted = m
    if (this.ctx) this.master.gain.value = m ? 0 : this._volume
  }

  suspend(): void { if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend() }
  resume(): void { if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume() }

  // ---------------------------------------------------------------- noises

  private burst(opts: {
    duration: number
    gain: number
    type: BiquadFilterType
    freq: number
    freqEnd?: number
    q?: number
  }): void {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = opts.type
    filter.Q.value = opts.q ?? 1
    filter.frequency.setValueAtTime(opts.freq, t)
    if (opts.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), t + opts.duration)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration)
    src.connect(filter); filter.connect(g); g.connect(this.master)
    src.start(t)
    src.stop(t + opts.duration + 0.02)
  }

  private tone(freq: number, freqEnd: number, duration: number, gain: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(g); g.connect(this.master)
    osc.start(t)
    osc.stop(t + duration + 0.02)
  }

  // ---------------------------------------------------------------- events

  footstep(speed: number): void {
    const k = Math.min(1, speed / 11)
    this.burst({ duration: 0.075, gain: 0.05 + k * 0.08, type: 'bandpass', freq: 900 + k * 700, freqEnd: 260, q: 1.2 })
  }

  jump(): void {
    this.burst({ duration: 0.11, gain: 0.08, type: 'highpass', freq: 700, freqEnd: 1800 })
    this.tone(330, 480, 0.09, 0.035, 'triangle')
  }

  land(impact: number): void {
    const k = Math.min(1, Math.max(0, (impact - 3) / 16))
    this.burst({ duration: 0.13 + k * 0.1, gain: 0.08 + k * 0.17, type: 'lowpass', freq: 900 + k * 500, freqEnd: 140, q: 0.8 })
    if (k > 0.45) this.tone(90, 48, 0.17, 0.09, 'sine')
  }

  slideStart(): void {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.slideGain.gain.cancelScheduledValues(t)
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t)
    this.slideGain.gain.linearRampToValueAtTime(0.1, t + 0.05)
    this.burst({ duration: 0.18, gain: 0.12, type: 'bandpass', freq: 1700, freqEnd: 500, q: 0.9 })
  }

  slideEnd(): void {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.slideGain.gain.cancelScheduledValues(t)
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t)
    this.slideGain.gain.linearRampToValueAtTime(0, t + 0.12)
  }

  wallRun(): void {
    this.burst({ duration: 0.3, gain: 0.07, type: 'bandpass', freq: 2200, freqEnd: 800, q: 0.8 })
  }

  wallJump(): void {
    this.burst({ duration: 0.12, gain: 0.11, type: 'highpass', freq: 900, freqEnd: 2200 })
    this.tone(420, 620, 0.1, 0.04, 'triangle')
  }

  vault(): void {
    this.burst({ duration: 0.16, gain: 0.09, type: 'bandpass', freq: 1300, freqEnd: 420, q: 1 })
  }

  checkpoint(): void {
    this.tone(660, 660, 0.09, 0.07, 'sine')
    window.setTimeout(() => this.tone(990, 990, 0.14, 0.06, 'sine'), 85)
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((n, i) => window.setTimeout(() => this.tone(n, n, 0.3, 0.075, 'triangle'), i * 110))
  }

  respawn(): void {
    this.tone(300, 120, 0.25, 0.06, 'sawtooth')
  }

  uiClick(): void {
    this.tone(880, 880, 0.04, 0.03, 'square')
  }

  /** Per-frame: ties the wind bed to how fast the player is moving. */
  updateWind(speed: number, airborne: boolean): void {
    if (!this.ctx) return
    const k = Math.min(1, Math.max(0, (speed - 5.5) / 9))
    const target = k * (airborne ? 0.085 : 0.055)
    const t = this.ctx.currentTime
    this.windGain.gain.setTargetAtTime(target, t, 0.12)
    this.windFilter.frequency.setTargetAtTime(420 + k * 900, t, 0.2)
  }

  dispose(): void {
    this.windSource?.stop()
    this.slideSource?.stop()
    void this.ctx?.close()
    this.ctx = null
  }
}
