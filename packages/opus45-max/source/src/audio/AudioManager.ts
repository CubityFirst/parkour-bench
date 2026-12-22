export class AudioManager {
  private context: AudioContext | null = null
  private masterGain: GainNode | null = null
  private initialized = false

  async init(): Promise<void> {
    if (this.initialized) return

    try {
      this.context = new AudioContext()
      this.masterGain = this.context.createGain()
      this.masterGain.connect(this.context.destination)
      this.masterGain.gain.value = 0.3
      this.initialized = true
    } catch {
      console.warn('Web Audio API not available')
    }
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    attack = 0.01,
    decay = 0.1
  ): void {
    if (!this.context || !this.masterGain) return

    const osc = this.context.createOscillator()
    const gain = this.context.createGain()

    osc.type = type
    osc.frequency.value = frequency

    gain.gain.setValueAtTime(0, this.context.currentTime)
    gain.gain.linearRampToValueAtTime(0.3, this.context.currentTime + attack)
    gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.context.currentTime + duration + decay)
  }

  private playNoise(duration: number, attack = 0.01): void {
    if (!this.context || !this.masterGain) return

    const bufferSize = this.context.sampleRate * duration
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5
    }

    const source = this.context.createBufferSource()
    source.buffer = buffer

    const filter = this.context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 2000

    const gain = this.context.createGain()
    gain.gain.setValueAtTime(0, this.context.currentTime)
    gain.gain.linearRampToValueAtTime(0.1, this.context.currentTime + attack)
    gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    source.start()
  }

  playFootstep(): void {
    if (!this.context) return
    const freq = 80 + Math.random() * 40
    this.playTone(freq, 0.08, 'triangle', 0.005, 0.05)
  }

  playJump(): void {
    if (!this.context) return
    this.playTone(200, 0.15, 'sine', 0.01, 0.1)
    this.playTone(300, 0.1, 'sine', 0.02, 0.08)
  }

  playLand(): void {
    if (!this.context) return
    this.playTone(100, 0.12, 'triangle', 0.005, 0.1)
    this.playNoise(0.08, 0.005)
  }

  playSlide(): void {
    this.playNoise(0.3, 0.02)
  }

  playWallRun(): void {
    if (!this.context) return
    this.playTone(150, 0.1, 'sawtooth', 0.01, 0.05)
  }

  playCheckpoint(): void {
    if (!this.context) return
    this.playTone(440, 0.15, 'sine', 0.01, 0.1)
    setTimeout(() => this.playTone(660, 0.2, 'sine', 0.01, 0.15), 100)
  }

  playFinish(): void {
    if (!this.context) return
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.02, 0.2), i * 100)
    })
  }

  playVault(): void {
    if (!this.context) return
    this.playTone(180, 0.12, 'triangle', 0.01, 0.08)
  }

  resume(): void {
    if (this.context?.state === 'suspended') {
      this.context.resume()
    }
  }
}
