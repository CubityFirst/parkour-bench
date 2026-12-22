import { chain, type Dial, type Mixer } from './Mixer';
import { tap } from './Signals';
import type { Voices } from './Voices';

/** The city itself, far below and always there, so that standing still is never dead silence. */
export class City {
  private readonly level: Dial;
  /** Seconds until the wind next knocks a halyard against its mast, and until a ship next sounds its horn. */
  private untilTaps = between(2, 6);
  private untilHorn = between(15, 35);

  constructor(mixer: Mixer, private readonly voices: Voices) {
    const out = mixer.gain(0);
    chain(out, mixer.input);
    this.level = mixer.dial(out.gain);
    // Traffic, too far off to make out a single car.
    const swell = mixer.gain(1);
    const depth = mixer.gain(0.22);
    chain(mixer.oscillator('sine', 0.07), depth);
    depth.connect(swell.gain);
    chain(mixer.loop(mixer.air, 0.55), mixer.filter('lowpass', 260), mixer.gain(0.8), swell, out);
    chain(mixer.loop(mixer.air, 0.83), mixer.filter('bandpass', 640, 0.5), mixer.gain(0.2), swell, out);
  }

  update(dt: number): void {
    this.level.to(0.11, 4);
    this.untilTaps -= dt;
    if (this.untilTaps <= 0) {
      this.untilTaps = between(7, 18);
      this.tapMast();
    }
    this.untilHorn -= dt;
    if (this.untilHorn <= 0) {
      this.untilHorn = between(35, 80);
      this.soundHorn();
    }
  }

  private tapMast(): void {
    const pitch = [987.77, 1174.66, 1479.98][Math.floor(Math.random() * 3)]!;
    this.voices.play({ level: between(0.007, 0.018), pan: between(-0.8, 0.8), echo: 0.9 }, (voice) => {
      const taps = Math.floor(between(1, 5));
      for (let i = 0, at = 0; i < taps; i++, at += between(0.16, 0.55)) {
        tap(voice, { at, pitch: pitch * between(0.998, 1.002), peak: between(0.4, 1), decay: 0.5 });
      }
    });
  }

  private soundHorn(): void {
    this.voices.play({ level: 0.045, pan: between(-0.7, 0.7), echo: 0.9 }, (voice) => {
      for (const [pitch, peak] of [[110, 0.6], [146.83, 0.4], [147.6, 0.3]] as const) {
        voice.tone({ wave: 'triangle', from: pitch * 0.985, to: pitch, glide: 0.4, peak, attack: 0.3, hold: 1.3, decay: 1.4 });
      }
    });
  }
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
