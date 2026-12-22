import type { Voice, Voices } from './Voices';

/** Notes of D major, the key everything with a clear pitch in the game is tuned to, in Hz. */
const NOTE = {
  D3: 146.83, A3: 220, D4: 293.66, FS4: 369.99, A4: 440, D5: 587.33, FS5: 739.99, A5: 880, B5: 987.77,
  D6: 1174.66, E6: 1318.51, FS6: 1479.98, A6: 1760, D7: 2349.32,
};
/** What the second tap of the checkpoint signal is tuned to. It climbs as the course goes on. */
const CHECKPOINT_NOTES = [NOTE.FS5, NOTE.A5, NOTE.B5, NOTE.D6, NOTE.E6, NOTE.FS6, NOTE.A6];

/** The sounds that tell the player something, rather than belonging to the runner's body. */
export class Signals {
  constructor(private readonly voices: Voices) {}

  /** Two taps of a halyard against its mast, and the flag it carries catching the wind. `index` counts from 1. */
  checkpoint(index: number): void {
    const note = CHECKPOINT_NOTES[Math.min(index, CHECKPOINT_NOTES.length) - 1] ?? NOTE.A5;
    this.voices.play({ level: 0.125, echo: 0.3 }, (voice) => {
      tap(voice, { pitch: NOTE.D5, peak: 0.75, decay: 0.5 });
      tap(voice, { at: 0.115, pitch: note, peak: 0.8, decay: 1 });
      voice.tone({ at: 0.115, from: NOTE.D4, peak: 0.34, attack: 0.03, decay: 0.8 });
      voice.tone({ at: 0.115, from: NOTE.A4, peak: 0.2, attack: 0.04, decay: 0.7 });
      this.flag(voice, 0.14, 0.5);
    });
  }

  /** The signal grown into a run up the mast and a chord. A new best adds a second, higher run. */
  finish(newBest: boolean): void {
    this.voices.play({ level: 0.17, echo: 0.35 }, (voice) => {
      [NOTE.D5, NOTE.A5, NOTE.D6, NOTE.FS6].forEach((pitch, i) => {
        tap(voice, { at: i * 0.1, pitch, peak: 0.7, decay: 0.6 + 0.25 * i });
      });
      this.flag(voice, 0.32, 1);
      for (const pitch of [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.FS4, NOTE.A4]) {
        voice.tone({ at: 0.28, wave: 'triangle', from: pitch, peak: 0.2, attack: 0.07, hold: 0.5, decay: 1.9 });
      }
      if (!newBest) return;
      [NOTE.A5, NOTE.D6, NOTE.FS6, NOTE.A6, NOTE.D7].forEach((pitch, i) => {
        tap(voice, { at: 0.72 + i * 0.09, pitch, peak: 0.62 - 0.05 * i, decay: 0.7 + 0.2 * i });
      });
      for (const pitch of [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.FS5]) {
        voice.tone({ at: 1.06, wave: 'triangle', from: pitch, peak: 0.13, attack: 0.05, hold: 0.4, decay: 1.8 });
      }
    });
  }

  /** The roofs dropping away. */
  fall(): void {
    this.voices.play({ level: 0.5, echo: 0.15 }, (voice) => {
      voice.noise({ from: 1500, to: 240, glide: 0.5, q: 0.9, peak: 0.8, attack: 0.09, decay: 0.55 });
      voice.tone({ from: 210, to: 62, glide: 0.5, peak: 0.3, attack: 0.06, decay: 0.5 });
    });
  }

  /** A clip snapping shut, for the menus. */
  click(): void {
    this.voices.play({ level: 0.3, echo: 0.04 }, (voice) => {
      voice.noise({ filter: 'highpass', from: 2600, peak: 0.5, attack: 0.0008, decay: 0.012 });
      voice.tone({ wave: 'triangle', from: NOTE.D6, peak: 0.42, attack: 0.001, decay: 0.05 });
      voice.tone({ at: 0.028, wave: 'triangle', from: NOTE.A5, peak: 0.24, attack: 0.001, decay: 0.05 });
    });
  }

  /** Cloth snapping open: a few quick beats of air. */
  private flag(voice: Voice, at: number, strength: number): void {
    for (let i = 0; i < 4; i++) {
      voice.noise({
        at: at + i * 0.07, from: 700 + 160 * i, to: 1100 + 200 * i, q: 0.8,
        peak: 0.5 * strength * (1 - 0.2 * i), attack: 0.018, decay: 0.07,
      });
    }
  }
}

/** Metal on a hollow metal mast: a clear note with a few partials that do not quite belong to it and die first. */
export function tap(
  voice: Voice, { at = 0, pitch, peak, decay }: { at?: number; pitch: number; peak: number; decay: number },
): void {
  voice.tone({ at, from: pitch, peak, attack: 0.0025, decay });
  voice.tone({ at, from: pitch * 2.003, peak: peak * 0.24, attack: 0.002, decay: decay * 0.5 });
  voice.tone({ at, from: pitch * 2.76, peak: peak * 0.14, attack: 0.0015, decay: decay * 0.22 });
  voice.noise({ at, from: Math.min(9000, pitch * 5), q: 1.5, peak: peak * 0.25, attack: 0.0008, decay: 0.012 });
}
