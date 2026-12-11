import type { Action } from './player/runner.ts'
type Cue = Action | 'checkpoint' | 'finish' | 'reset' | 'start'

export class AudioManager {
  private context?: AudioContext
  private master!: GainNode
  private buffer!: AudioBuffer
  private air!: GainNode
  private filter!: BiquadFilterNode
  enabled = true
  start() {
    if (!this.enabled || !window.AudioContext) return
    if (this.context) {
      void this.context.resume()
      return
    }
    const c = (this.context = new AudioContext())
    this.master = c.createGain()
    this.master.gain.value = 0.42
    this.master.connect(c.destination)
    const buffer = (this.buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate))
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const source = c.createBufferSource()
    source.buffer = buffer
    source.loop = true
    this.filter = c.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.air = c.createGain()
    this.air.gain.value = 0
    source.connect(this.filter).connect(this.air).connect(this.master)
    source.start()
  }
  toggle() {
    this.enabled = !this.enabled
    if (this.enabled) this.start()
    if (this.context)
      this.master.gain.setTargetAtTime(this.enabled ? 0.42 : 0, this.context.currentTime, 0.02)
  }
  wind(speed: number) {
    if (!this.context) return
    this.air.gain.setTargetAtTime(Math.min(0.32, speed * speed * 0.00165), this.context.currentTime, 0.11)
    this.filter.frequency.setTargetAtTime(240 + speed * 33, this.context.currentTime, 0.08)
  }
  private note(hz: number, volume: number, duration: number, delay = 0, bend = 1) {
    const c = this.context!,
      t = c.currentTime + delay
    const node = c.createOscillator(),
      envelope = c.createGain()
    node.type = 'sine'
    node.frequency.setValueAtTime(hz, t)
    node.frequency.exponentialRampToValueAtTime(hz * bend, t + duration)
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(volume, t + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    node.connect(envelope).connect(this.master)
    node.start(t)
    node.stop(t + duration)
  }
  private rustle(freq: number, duration: number, gain: number) {
    const c = this.context!,
      t = c.currentTime
    const n = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      level = c.createGain()
    n.buffer = this.buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(freq * 0.35, t + duration)
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(gain, t + 0.014)
    level.gain.exponentialRampToValueAtTime(0.001, t + duration)
    n.connect(filter).connect(level).connect(this.master)
    n.start(t, Math.random() * 0.6)
    n.stop(t + duration)
  }
  play(cue: Cue, strength = 1) {
    if (!this.enabled || !this.context) return
    switch (cue) {
      case 'step':
      case 'land':
        this.rustle(cue === 'step' ? 970 : 570, 0.19, strength * 0.75)
        this.note(114 + Math.random() * 19, 0.32 * strength, 0.14, 0, 0.36)
        break
      case 'jump':
      case 'vault':
      case 'mantle':
      case 'wall':
        this.rustle(530, 0.28, 0.38)
        this.rustle(2200, 0.16, 0.085)
        if (cue !== 'jump') this.note(143, 0.15, 0.11, 0, 0.4)
        break
      case 'slide':
        this.rustle(2100, 1.05, 0.25)
        this.rustle(470, 0.83, 0.44)
        break
      case 'reset':
        this.note(306, 0.12, 0.37, 0, 0.56)
        break
      default:
        ;(cue === 'finish'
          ? [523, 659, 784, 1046, 1318]
          : cue === 'checkpoint'
            ? [784, 1046]
            : [523, 784]
        ).forEach((f, i) => this.note(f, 0.115, cue === 'finish' ? 0.76 : 0.42, 0.093 * i))
    }
  }
  dispose() {
    void this.context?.close()
  }
}
