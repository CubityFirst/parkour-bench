import type { SurfaceType } from '../world/CollisionWorld';
import type { PlayerEvents, PlayerState } from '../player/PlayerPhysics';

/**
 * Lightweight procedural Web Audio synthesizer for footsteps, jumps, landings,
 * slides, speed wind, zipline whine, checkpoint chimes, and finish chord.
 * Zero external audio assets required.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private zipGain: GainNode | null = null;
  private zipOsc: OscillatorNode | null = null;
  private muted = false;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.65;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Shared 2-second white noise buffer
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    // Continuous speed-scaled wind bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.7;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windFilter = windFilter;
    this.windGain = windGain;

    // Continuous slide concrete scrape bed
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = buffer;
    slideSrc.loop = true;
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 1150;
    slideFilter.Q.value = 1.4;
    const slideGain = ctx.createGain();
    slideGain.gain.value = 0;
    slideSrc.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(master);
    slideSrc.start();
    this.slideGain = slideGain;

    // Continuous zipline steel cable whine
    const zipOsc = ctx.createOscillator();
    zipOsc.type = 'sawtooth';
    zipOsc.frequency.value = 260;
    const zipFilter = ctx.createBiquadFilter();
    zipFilter.type = 'bandpass';
    zipFilter.frequency.value = 880;
    zipFilter.Q.value = 4.0;
    const zipGain = ctx.createGain();
    zipGain.gain.value = 0;
    zipOsc.connect(zipFilter);
    zipFilter.connect(zipGain);
    zipGain.connect(master);
    zipOsc.start();
    this.zipOsc = zipOsc;
    this.zipGain = zipGain;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, this.ctx.currentTime, 0.04);
    }
  }

  private playFootstep(surface: SurfaceType): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (surface === 'metal') {
      filter.type = 'bandpass';
      filter.frequency.value = 900 + Math.random() * 280;
      filter.Q.value = 2.6;
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    } else if (surface === 'red') {
      filter.type = 'lowpass';
      filter.frequency.value = 620 + Math.random() * 140;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 460 + Math.random() * 160;
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 1.2, 0.12);
  }

  private playJump(boosted = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(boosted ? 360 : 280, t);
    filter.frequency.exponentialRampToValueAtTime(boosted ? 1500 : 880, t + 0.16);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(boosted ? 0.19 : 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (boosted ? 0.24 : 0.16));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random(), 0.28);
  }

  private playLanding(impactSpeed: number): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const intensity = Math.min(1, impactSpeed / 16);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + intensity * 30, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12 + intensity * 0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  private playActionSnap(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 720;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random(), 0.13);
  }

  playCheckpoint(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25]; // C5 -> E5 crisp modern chime
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx!.createGain();
      const start = t + i * 0.08;
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  playFinish(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    // Uplifting sunlit major-9th chord
    const notes = [261.63, 392.0, 493.88, 587.33, 659.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx!.createGain();
      const start = t + i * 0.045;
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.12, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, start + 1.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 1.75);
    });
  }

  update(state: PlayerState, events: PlayerEvents, active: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain || !this.zipGain || !this.zipOsc) {
      return;
    }
    const t = this.ctx.currentTime;
    if (!active) {
      this.windGain.gain.setTargetAtTime(0, t, 0.08);
      this.slideGain.gain.setTargetAtTime(0, t, 0.06);
      this.zipGain.gain.setTargetAtTime(0, t, 0.06);
      return;
    }

    const speed = Math.hypot(state.vel.x, state.vel.z);
    const windAmt = Math.max(0, Math.min(1, (speed - 5.0) / 16.0));
    this.windGain.gain.setTargetAtTime(windAmt * 0.14, t, 0.08);
    this.windFilter.frequency.setTargetAtTime(280 + windAmt * 900, t, 0.08);

    const slideAmt = state.isSliding && state.grounded ? Math.min(1, speed / 10.0) : 0;
    this.slideGain.gain.setTargetAtTime(slideAmt * 0.16, t, 0.05);

    const zipAmt = state.action === 'zipline' ? 1 : 0;
    this.zipGain.gain.setTargetAtTime(zipAmt * 0.075, t, 0.06);
    this.zipOsc.frequency.setTargetAtTime(230 + speed * 14, t, 0.06);

    if (events.footstep) this.playFootstep(events.footstep);
    if (events.launchRampBoosted) this.playJump(true);
    else if (events.jumped) this.playJump(false);
    if (events.landed > 1.8) this.playLanding(events.landed);
    if (events.vaulted || events.mantled || events.wallRunStarted) this.playActionSnap();
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
