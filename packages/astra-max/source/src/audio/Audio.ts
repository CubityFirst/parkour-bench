import { SPRINT } from '../player/Player'

export class Audio {
  private ctx?: AudioContext
  private master?: GainNode
  private wind?: GainNode
  private noise?: AudioBuffer
  private volume = .65

  unlock() {
    if (!window.AudioContext) return
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const c = this.ctx = new AudioContext()
    this.master = c.createGain()
    this.master.gain.value = this.volume
    this.master.connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const air = c.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 590
    const wind = this.wind = c.createGain()
    wind.gain.value = 0
    air.connect(filter).connect(wind).connect(this.master)
    air.start()
    void c.resume()
  }

  setVolume(v: number) {
    this.volume = v
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .025)
  }

  air(speed: number) {
    if (!this.wind || !this.ctx) return
    const strength = Math.min(1, speed / SPRINT)
    this.wind.gain.setTargetAtTime(.145 * strength ** 2.3, this.ctx.currentTime, .19)
  }

  private tone(hz: number, end: number, length: number, amp: number, delay = 0) {
    const c = this.ctx
    if (!c || !this.master || !this.volume) return
    const at = c.currentTime + delay
    const osc = c.createOscillator()
    const volume = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + length)
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(amp, at + .009)
    volume.gain.exponentialRampToValueAtTime(.0001, at + length)
    osc.connect(volume).connect(this.master)
    osc.start(at)
    osc.stop(at + length)
  }

  private rush(hz: number, end: number, length: number, amp: number) {
    const c = this.ctx
    if (!c || !this.master || !this.noise || !this.volume) return
    const at = c.currentTime
    const noise = c.createBufferSource()
    noise.buffer = this.noise
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, at)
    filter.frequency.exponentialRampToValueAtTime(end, at + length)
    const volume = c.createGain()
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(amp, at + .012)
    volume.gain.exponentialRampToValueAtTime(.0005, at + length)
    noise.connect(filter).connect(volume).connect(this.master)
    noise.start(at, Math.random() * .7)
    noise.stop(at + length)
  }

  play = (kind: string, amount = 1) => {
    switch (kind) {
      case 'step':
        this.tone(127 + Math.random() * 25, 61, .115, .13 * amount)
        this.rush(970 + Math.random() * 340, 260, .154, .36 * amount)
        break
      case 'jump':
        this.rush(490, 1880, .31, .28)
        this.tone(118, 59, .17, .14)
        break
      case 'slide': this.rush(2240, 386, 1.01, .5); break
      case 'land':
        this.tone(139, 42, .23, amount * .29)
        this.rush(760, 226, .29, .53 * amount)
        break
      case 'wall':
      case 'climb':
      case 'vault':
        this.rush(530, 1650, .41, .34)
        this.tone(203, 80, .12, .16)
        break
      case 'checkpoint':
        this.tone(740, 740, .28, .088)
        this.tone(1109, 1109, .41, .073, .105)
        break
      case 'finish':
        ;[554, 659, 831, 1109, 1318].forEach((hz, i) => this.tone(hz, hz, .9, .11, i * .13))
        break
      case 'fall': this.rush(750, 128, .62, .48); break
      case 'click': this.tone(780, 510, .083, .066)
    }
  }

  dispose() { void this.ctx?.close() }
}

