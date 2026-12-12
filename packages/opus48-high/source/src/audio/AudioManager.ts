/**
 * AudioManager — lightweight procedural sound via the Web Audio API.
 * No external assets: every sound is synthesised from oscillators and a single
 * noise buffer. A persistent wind layer swells with the player's speed.
 */

import { GameState } from '../game/GameState';
import { PlayerEventType } from '../player/PlayerPhysics';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private windTarget = 0;

  private state: GameState;

  constructor(state: GameState) {
    this.state = state;
  }

  /** Lazily create / resume the audio graph (call from a user gesture). */
  resume() {
    if (!this.ctx) {
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.makeNoise(2);
      this.startWind();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  private get enabled(): boolean {
    return this.state.settings.sound && this.ctx !== null;
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private noiseSource(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    return src;
  }

  // ---- Wind layer ----
  private startWind() {
    const ctx = this.ctx!;
    const src = this.noiseSource();
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 520;
    band.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(band);
    band.connect(gain);
    gain.connect(this.master!);
    src.start();
    this.windGain = gain;
  }

  setWind(level: number) {
    this.windTarget = Math.max(0, Math.min(1, level));
    if (!this.enabled || !this.windGain || !this.ctx) return;
    const target = this.state.settings.sound ? this.windTarget * 0.16 : 0;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  // ---- Player events ----
  trigger(type: PlayerEventType, intensity = 1) {
    if (!this.enabled) return;
    switch (type) {
      case 'jump':
        this.blip(300, 520, 0.12, 0.14);
        break;
      case 'land':
        this.thud(Math.min(1, 0.3 + intensity * 0.06));
        break;
      case 'footstep':
        this.step(Math.min(1, 0.25 + intensity * 0.04));
        break;
      case 'slidestart':
        this.whoosh(0.45, 900, 200, 0.16);
        break;
      case 'slideend':
        this.whoosh(0.18, 400, 150, 0.06);
        break;
      case 'wallstart':
        this.whoosh(0.4, 300, 1200, 0.14);
        break;
      case 'walljump':
        this.blip(260, 620, 0.16, 0.18);
        break;
      case 'vault':
      case 'mantle':
        this.whoosh(0.22, 700, 300, 0.12);
        this.step(0.5);
        break;
    }
  }

  playCheckpoint() {
    if (!this.enabled) return;
    this.tone(660, 0.0, 0.5, 0.14, 'sine');
    this.tone(990, 0.08, 0.5, 0.12, 'sine');
  }

  playFinish() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, i * 0.12, 0.5, 0.16, 'triangle'));
  }

  // ---- Synthesis primitives ----
  private blip(f0: number, f1: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private tone(
    freq: number,
    delay: number,
    dur: number,
    vol: number,
    type: OscillatorType,
  ) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private thud(vol: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.24);

    // noise impact
    const n = this.noiseSource();
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(this.master!);
    n.start(t);
    n.stop(t + 0.13);
  }

  private step(vol: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const n = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    n.connect(f);
    f.connect(g);
    g.connect(this.master!);
    n.start(t);
    n.stop(t + 0.08);
  }

  private whoosh(dur: number, f0: number, f1: number, vol: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const n = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f);
    f.connect(g);
    g.connect(this.master!);
    n.start(t);
    n.stop(t + dur + 0.02);
  }
}
