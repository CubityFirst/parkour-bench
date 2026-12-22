export class AudioManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null

  private lastFootstep = 0
  private footstepInterval = 0.3

  init(): void {
    try {
      this.ctx = new AudioContext()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.3
      this.masterGain.connect(this.ctx.destination)
    } catch {
      console.warn('Web Audio not available')
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.5): void {
    if (!this.ctx || !this.masterGain) return

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = type
    osc.frequency.value = frequency

    gain.gain.setValueAtTime(volume, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.ctx.currentTime + duration)
  }

  private playNoise(duration: number, volume = 0.3): void {
    if (!this.ctx || !this.masterGain) return

    const bufferSize = this.ctx.sampleRate * duration
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const source = this.ctx.createBufferSource()
    source.buffer = buffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 800

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(volume, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    source.start()
  }

  playFootstep(time: number): void {
    if (time - this.lastFootstep < this.footstepInterval) return
    this.lastFootstep = time

    const freq = 60 + Math.random() * 40
    this.playTone(freq, 0.1, 'sine', 0.2)
    this.playNoise(0.05, 0.1)
  }

  setFootstepSpeed(speed: number): void {
    this.footstepInterval = speed > 8 ? 0.2 : 0.35
  }

  playJump(): void {
    this.playTone(200, 0.15, 'sine', 0.3)
    this.playTone(300, 0.1, 'sine', 0.2)
  }

  playLand(impact: number): void {
    const volume = Math.min(0.5, impact * 0.1)
    this.playTone(80, 0.2, 'sine', volume)
    this.playNoise(0.1, volume * 0.5)
  }

  playSlide(): void {
    this.playNoise(0.3, 0.2)
  }

  playWallRun(): void {
    this.playNoise(0.1, 0.15)
  }

  playCheckpoint(): void {
    this.playTone(440, 0.1, 'sine', 0.4)
    setTimeout(() => this.playTone(660, 0.1, 'sine', 0.4), 100)
    setTimeout(() => this.playTone(880, 0.15, 'sine', 0.4), 200)
  }

  playFinish(): void {
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.5), i * 100)
    })
  }

  playWind(speed: number): void {
    if (!this.ctx || !this.masterGain) return
    if (speed < 6) return

    const volume = Math.min(0.1, (speed - 6) * 0.01)
    this.playNoise(0.2, volume)
  }
}
