/** All sound is synthesised with Web Audio; there are no audio files. */
import type { PlayerController, PlayerEvent } from '../player/PlayerController.ts';

interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
}

export class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: Loop;
  private slide!: Loop;
  private cable!: Loop;
  private whine!: { gain: GainNode; osc: OscillatorNode };
  private volume = 0.7;
  private foot = 1;

  /** Must be called from a click or key press; browsers require it. */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const Context = window.AudioContext;
    if (!Context) return;
    const context = new Context();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.wind = this.loop('lowpass', 500, 0.7);
    this.slide = this.loop('bandpass', 1500, 0.6);
    this.cable = this.loop('bandpass', 2600, 4);

    const osc = context.createOscillator();
    osc.type = 'triangle';
    const gain = context.createGain();
    gain.gain.value = 0;
    osc.connect(gain).connect(this.master);
    osc.start();
    this.whine = { gain, osc };
  }

  setVolume(value: number): void {
    this.volume = value;
    if (this.context) this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.02);
  }

  /** Continuous layers: wind with speed, friction while sliding, cable hum. */
  update(player: PlayerController, active: boolean): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    const zip = player.state === 'zip' ? (player.zip?.speed ?? 0) : 0;
    const speed = active ? Math.max(zip, Math.hypot(player.horizontalSpeed, player.vel.y * 0.6)) : 0;
    const rush = Math.min(1, Math.max(0, (speed - 5.5) / 14));
    this.wind.gain.gain.setTargetAtTime(rush * rush * 0.42 + rush * 0.06, now, 0.15);
    this.wind.filter.frequency.setTargetAtTime(350 + rush * 1700, now, 0.15);
    const sliding = active && player.state === 'slide' && player.horizontalSpeed > 1;
    this.slide.gain.gain.setTargetAtTime(sliding ? Math.min(0.22, player.horizontalSpeed * 0.022) : 0, now, 0.05);
    const riding = active && zip > 0;
    this.cable.gain.gain.setTargetAtTime(riding ? 0.2 : 0, now, 0.08);
    this.cable.filter.frequency.setTargetAtTime(1600 + zip * 90, now, 0.1);
    this.whine.gain.gain.setTargetAtTime(riding ? 0.035 : 0, now, 0.1);
    this.whine.osc.frequency.setTargetAtTime(140 + zip * 22, now, 0.1);
  }

  play(event: PlayerEvent): void {
    switch (event.type) {
      case 'step': {
        this.foot *= -1;
        const pace = Math.min(1, event.strength / 10);
        this.burst('bandpass', 760 + this.foot * 90 + Math.random() * 120, 0.9, 0.07, 0.11 + pace * 0.13);
        this.tone(95 + this.foot * 8, 60, 0.07, 0.08 + pace * 0.08, 'sine');
        break;
      }
      case 'jump':
        this.burst('highpass', 900, 0.5, 0.13, 0.11);
        this.tone(150, 250, 0.1, 0.08, 'sine');
        break;
      case 'wallJump':
        this.burst('bandpass', 1100, 0.8, 0.12, 0.2);
        this.tone(190, 320, 0.11, 0.09, 'sine');
        break;
      case 'ramp':
        this.tone(140, 420, 0.24, 0.16, 'triangle');
        this.burst('highpass', 700, 0.6, 0.28, 0.14);
        break;
      case 'land': {
        const force = Math.min(1, event.strength / 16);
        this.burst('lowpass', 520, 0.7, 0.14 + force * 0.1, 0.14 + force * 0.3);
        this.tone(110, 45, 0.14, 0.1 + force * 0.25, 'sine');
        break;
      }
      case 'hardLand':
        this.burst('lowpass', 420, 0.8, 0.4, 0.55);
        this.tone(90, 32, 0.34, 0.45, 'sine');
        break;
      case 'roll':
        this.burst('lowpass', 800, 0.8, 0.34, 0.35);
        this.tone(100, 40, 0.2, 0.25, 'sine');
        break;
      case 'slideStart':
        this.burst('bandpass', 1900, 0.7, 0.18, 0.2);
        break;
      case 'vault':
        this.burst('lowpass', 1300, 0.7, 0.16, 0.22);
        this.tone(130, 70, 0.1, 0.16, 'sine');
        break;
      case 'mantle':
        this.burst('lowpass', 900, 0.7, 0.24, 0.24);
        this.tone(120, 75, 0.18, 0.14, 'sine');
        break;
      case 'wallStart':
        this.burst('bandpass', 1400, 1, 0.16, 0.2);
        break;
      case 'zipStart':
        this.tone(900, 420, 0.18, 0.12, 'square');
        break;
      case 'zipEnd':
        this.burst('highpass', 1800, 0.6, 0.12, 0.12);
        break;
      default:
        break;
    }
  }

  checkpoint(): void {
    this.tone(659, 659, 0.16, 0.14, 'sine');
    this.tone(988, 988, 0.34, 0.13, 'sine', 0.09);
  }

  finish(): void {
    [523, 659, 784, 1047].forEach((frequency, i) => this.tone(frequency, frequency, 0.5, 0.15, 'triangle', i * 0.11));
    this.tone(262, 262, 1.1, 0.14, 'sine', 0.33);
  }

  respawn(): void {
    this.tone(420, 150, 0.35, 0.14, 'sine');
    this.burst('lowpass', 700, 0.5, 0.35, 0.16);
  }

  click(): void {
    this.tone(720, 540, 0.05, 0.07, 'square');
  }

  private loop(type: BiquadFilterType, frequency: number, q: number): Loop {
    const context = this.context!;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(0, Math.random());
    return { gain, filter };
  }

  private burst(type: BiquadFilterType, frequency: number, q: number, seconds: number, level: number): void {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now, Math.random() * 1.2, seconds + 0.02);
  }

  private tone(from: number, to: number, seconds: number, level: number, type: OscillatorType, delay = 0): void {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.03);
  }
}
