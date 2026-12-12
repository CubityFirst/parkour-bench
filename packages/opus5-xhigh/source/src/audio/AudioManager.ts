/**
 * Every sound in the game is synthesised with the Web Audio API — no assets,
 * no downloads. Footsteps and slides are filtered noise; jumps, checkpoints
 * and the finish fanfare are short oscillator envelopes.
 */
export class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null

  private windSource: AudioBufferSourceNode | null = null
  private windGain: GainNode | null = null
  private windFilter: BiquadFilterNode | null = null

  private slideSource: AudioBufferSourceNode | null = null
  private slideGain: GainNode | null = null

  private enabled = true
  private footFlip = false

  setEnabled(on: boolean): void {
    this.enabled = on
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05)
    }
  }

  /** Must be called from a user gesture (the Play button). */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
    } catch {
      return
    }
    const ctx = this.ctx
    this.master = ctx.createGain()
    this.master.gain.value = this.enabled ? 0.55 : 0
    this.master.connect(ctx.destination)

    // 2 s of white noise, reused by every noise-based effect.
    const len = Math.floor(ctx.sampleRate * 2)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    this.noise = buf

    this.startWind()
  }

  private startWind(): void {
    const ctx = this.ctx
    if (!ctx || !this.noise || !this.master) return
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 620
    filter.Q.value = 0.6
    const gain = ctx.createGain()
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(this.master)
    src.start()
    this.windSource = src
    this.windGain = gain
    this.windFilter = filter
  }

  /** Continuous wind, scaled by how fast the runner is moving. */
  setWind(speed: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return
    const t = Math.min(1, Math.max(0, (speed - 6) / 9))
    this.windGain.gain.setTargetAtTime(t * t * 0.3, this.ctx.currentTime, 0.12)
    this.windFilter.frequency.setTargetAtTime(480 + t * 900, this.ctx.currentTime, 0.2)
  }

  footstep(speed: number): void {
    const ctx = this.ctx
    if (!ctx || !this.noise || !this.master) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.playbackRate.value = 0.8 + Math.random() * 0.4
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    this.footFlip = !this.footFlip
    filter.frequency.value = (this.footFlip ? 1250 : 980) + Math.random() * 180
    filter.Q.value = 1.1
    const gain = ctx.createGain()
    const vol = 0.1 + Math.min(0.17, speed * 0.014)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(vol, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11)
    src.connect(filter).connect(gain).connect(this.master)
    src.start(now, Math.random() * 1.5, 0.14)
    src.stop(now + 0.14)
  }

  jump(): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.1)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    osc.connect(gain).connect(this.master)
    osc.start(now)
    osc.stop(now + 0.18)
    this.burst(0.05, 2200, 0.07)
  }

  land(impact: number): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    const strength = Math.min(1, Math.max(0.15, (impact - 3) / 16))
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(130, now)
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.17)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.09 + strength * 0.22, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)
    osc.connect(gain).connect(this.master)
    osc.start(now)
    osc.stop(now + 0.28)
    this.burst(0.05 + strength * 0.12, 900, 0.13)
  }

  slideStart(): void {
    const ctx = this.ctx
    if (!ctx || !this.noise || !this.master || this.slideSource) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1500
    filter.Q.value = 0.8
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.19, now + 0.05)
    src.connect(filter).connect(gain).connect(this.master)
    src.start()
    this.slideSource = src
    this.slideGain = gain
  }

  slideStop(): void {
    const ctx = this.ctx
    if (!ctx || !this.slideSource || !this.slideGain) return
    const now = ctx.currentTime
    const src = this.slideSource
    this.slideGain.gain.setTargetAtTime(0, now, 0.07)
    try {
      src.stop(now + 0.35)
    } catch {
      /* already stopped */
    }
    this.slideSource = null
    this.slideGain = null
  }

  wallRun(): void {
    this.burst(0.11, 1700, 0.3, 'bandpass')
  }

  vault(): void {
    this.burst(0.1, 760, 0.16)
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(260, now)
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.14)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
    osc.connect(gain).connect(this.master)
    osc.start(now)
    osc.stop(now + 0.22)
  }

  checkpoint(): void {
    this.tones([740, 1108], 0.1, 0.1, 'sine')
  }

  finish(): void {
    this.tones([587, 740, 880, 1175], 0.13, 0.085, 'triangle')
  }

  fall(): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(320, now)
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.45)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900
    osc.connect(filter).connect(gain).connect(this.master)
    osc.start(now)
    osc.stop(now + 0.52)
  }

  // ---- helpers ---------------------------------------------------------

  private burst(
    volume: number,
    frequency: number,
    duration: number,
    type: BiquadFilterType = 'highpass',
  ): void {
    const ctx = this.ctx
    if (!ctx || !this.noise || !this.master) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration)
    src.connect(filter).connect(gain).connect(this.master)
    src.start(now, Math.random() * 1.5, duration + 0.02)
    src.stop(now + duration + 0.02)
  }

  private tones(freqs: number[], volume: number, step: number, type: OscillatorType): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = f
      const gain = ctx.createGain()
      const t0 = now + i * step
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + step + 0.22)
      osc.connect(gain).connect(this.master!)
      osc.start(t0)
      osc.stop(t0 + step + 0.26)
    })
  }

  dispose(): void {
    this.slideStop()
    try {
      this.windSource?.stop()
    } catch {
      /* ignore */
    }
    void this.ctx?.close()
    this.ctx = null
    this.master = null
  }
}
