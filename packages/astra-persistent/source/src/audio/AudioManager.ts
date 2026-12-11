import type { PlayerEvent } from '../player/PlayerController'

/** Short envelopes and filtered noise. No downloads or continuously scheduled notes. */
export class AudioManager {
  private context?: AudioContext
  private master!: GainNode
  private noise!: AudioBuffer
  private wind!: GainNode
  private slide!: GainNode
  private foot = 0
  private volume = 0.65
  private running = false
  private sliding = false

  start() {
    if (!window.AudioContext) return
    if (!this.context) {
      try {
        this.context = new AudioContext()
      } catch {
        return
      }
      const c = this.context
      this.master = c.createGain()
      this.master.gain.value = this.volume
      this.master.connect(c.destination)
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      this.wind = this.layer(505, 0.36)
      this.slide = this.layer(2050, 0.76)
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
  }

  setVolume(next: number) {
    this.volume = next
    if (this.context) this.master.gain.setTargetAtTime(next, this.context.currentTime, 0.022)
  }

  private layer(frequency: number, resonance: number) {
    const c = this.context!
    const source = c.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = resonance
    const gain = c.createGain()
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(this.master)
    source.start()
    return gain
  }

  private tone(hz: number, endHz: number, volume: number, duration: number, delay = 0) {
    if (!this.context || !this.volume) return
    const c = this.context
    const t = c.currentTime + delay
    const osc = c.createOscillator()
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(endHz, t + duration)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(this.master)
    osc.start(t)
    osc.stop(t + duration + 0.005)
  }

  private rush(frequency: number, volume: number, duration: number, delay = 0) {
    if (!this.context || !this.volume) return
    const c = this.context
    const t = c.currentTime + delay
    const src = c.createBufferSource()
    src.buffer = this.noise
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(frequency, t)
    filter.frequency.exponentialRampToValueAtTime(frequency * 0.32, t + duration)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter).connect(gain).connect(this.master)
    src.start(t, Math.random())
    src.stop(t + duration + 0.005)
  }

  move(event: PlayerEvent, intensity: number) {
    const v = intensity
    switch (event) {
      case 'step':
        this.foot = 1 - this.foot
        this.tone(138 + this.foot * 9, 47, 0.137 * v, 0.099)
        this.rush(1450, 0.157 * v, 0.111)
        this.rush(2600, 0.045 * v, 0.12, 0.029)
        break
      case 'jump':
        this.rush(1480, 0.22, 0.25)
        this.tone(159, 76, 0.13, 0.141)
        break
      case 'land':
        this.tone(118, 38, 0.35 * v, 0.22)
        this.rush(1340, 0.39 * v, 0.27)
        this.rush(2230, 0.095 * v, 0.19, 0.045)
        break
      case 'slide': this.rush(3400, 0.18, 0.53); break
      case 'mantle':
      case 'vault':
        this.rush(2100, 0.18, 0.19)
        this.tone(213, 78, 0.137, 0.15)
        this.rush(950, 0.21, 0.21, 0.16)
        break
      case 'wall': this.rush(1430, 0.23, 0.28); break
    }
  }

  motion(speed: number, sliding: boolean, falling: number) {
    if (!this.context) return
    const t = this.context.currentTime
    const amount = Math.min(1, Math.max((speed - 4.5) / 7, falling / 13, 0))
    this.wind.gain.setTargetAtTime(0.005 + amount * amount * 0.075, t, 0.175)
    if (this.sliding !== sliding) {
      this.slide.gain.setTargetAtTime(sliding ? 0.09 : 0, t, 0.04)
      this.sliding = sliding
    }
    this.running = true
  }

  quiet() {
    if (!this.running || !this.context) return
    const t = this.context.currentTime
    this.wind.gain.setTargetAtTime(0, t, 0.058)
    this.slide.gain.setTargetAtTime(0, t, 0.031)
    this.sliding = this.running = false
  }

  click() {
    this.start()
    this.tone(854, 664, 0.055, 0.069)
  }

  checkpoint() {
    this.tone(698, 698, 0.082, 0.22)
    this.tone(1046, 1046, 0.066, 0.36, 0.072)
  }

  finish() {
    for (const [i, hz] of [392, 523.25, 659.25, 784, 1046.5].entries()) {
      this.tone(hz, hz, 0.119, 0.81, i * 0.108)
      this.tone(hz * 2, hz * 2, 0.029, 0.63, i * 0.108)
    }
  }

  dispose() {
    if (this.context) void this.context.close().catch(() => {})
  }
}
