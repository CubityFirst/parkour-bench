import type { Action } from './runner'

export class Sound {
  private ctx?: AudioContext
  private wind?: GainNode
  private noise?: AudioBuffer
  enabled = true
  start() {
    if (!this.enabled) return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate))
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      source.buffer = noise
      source.loop = true
      filter.frequency.value = 600
      this.wind = ctx.createGain()
      this.wind.gain.value = 0
      source.connect(filter).connect(this.wind).connect(ctx.destination)
      source.start()
    }
    void this.ctx.resume()
  }
  speed(v: number) {
    if (this.ctx && this.wind)
      this.wind.gain.setTargetAtTime(
        this.enabled ? Math.min(0.115, v * v * 0.0007) : 0,
        this.ctx.currentTime,
        0.115,
      )
  }
  play(action: Action) {
    if (!this.enabled || !this.ctx || !this.noise || action === 'reset') return
    const ctx = this.ctx,
      now = ctx.currentTime
    if (action === 'checkpoint' || action === 'finish') {
      const notes = action === 'checkpoint' ? [659, 988] : [494, 659, 831, 988, 1318]
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = now + i * 0.115
        osc.frequency.value = f
        gain.gain.setValueAtTime(0.06, t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62)
        osc.connect(gain).connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.63)
      })
      return
    }
    const [duration, freq, volume] = {
      jump: [0.23, 1120, 0.16],
      slide: [1, 1640, 0.24],
      step: [0.11, 430, 0.42],
      land: [0.25, 290, 0.85],
      wall: [0.34, 940, 0.33],
      vault: [0.18, 510, 0.45],
    }[action]
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    source.buffer = this.noise
    filter.frequency.value = freq * (0.87 + Math.random() * 0.25)
    filter.frequency.exponentialRampToValueAtTime(105, now + duration)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.002, now + duration)
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(now, Math.random() * 0.85, duration)
  }
}
