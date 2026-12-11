export class AudioFX {
  ctx?: AudioContext
  wind?: GainNode
  init() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.wind = c.createGain()
    this.wind.gain.value = 0
    this.wind.connect(c.destination)
    const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = c.createBiquadFilter()
    filter.frequency.value = 580
    src.connect(filter).connect(this.wind)
    src.start()
  }
  speed(v: number) {
    if (this.ctx && this.wind)
      this.wind.gain.setTargetAtTime(
        Math.max(0, v - 4) * 0.013,
        this.ctx.currentTime,
        0.1,
      )
  }
  play(id: string) {
    const c = this.ctx
    if (!c) return
    const tones: Record<string, number[]> = {
      step: [104],
      jump: [165],
      land: [78],
      slide: [72],
      checkpoint: [660, 990],
      finish: [440, 660, 880, 1320],
    }
    const notes = tones[id]
    notes.forEach((hz, i) => {
      const t = c.currentTime + i * 0.105,
        o = c.createOscillator(),
        g = c.createGain()
      const duration = notes.length > 1 ? 0.45 : id === 'slide' ? 0.55 : 0.135
      o.frequency.setValueAtTime(hz, t)
      o.frequency.exponentialRampToValueAtTime(
        notes.length > 1 ? hz : hz * 0.34,
        t + duration,
      )
      o.type = id === 'slide' ? 'triangle' : 'sine'
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(id === 'land' ? 0.21 : 0.075, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      o.connect(g).connect(c.destination)
      o.start(t)
      o.stop(t + duration)
    })
  }
}
