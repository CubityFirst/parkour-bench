/**
 * Cues: the tones of the line, and the ticks of the interface.
 *
 * The four chimes are cut from one phrase in E major pentatonic, built on the idea in the name:
 * a skip (a leap of a fifth) and a stop (a note that settles).
 *
 *     B4  F#5  C#6  B5  E6
 *     start ..                 the first two notes: a question, left open
 *         checkpoint ....      the middle three: skip up, settle a step down
 *     finish ..............    the whole phrase, landing on the tonic it has been avoiding
 *
 * Every note is a soft-mallet bell: a sine with two quiet overtones that die away sooner.
 */
import { burst, tone } from './Parts';
import type { SynthKit } from './Parts';
import type { Voice } from './Voice';

/** One-shot sounds that are not tied to a player movement event. */
export type AudioCue = 'start' | 'checkpoint' | 'finish' | 'newBest' | 'respawn' | 'uiMove' | 'uiSelect' | 'uiBack';

/** Equal-tempered pitch `semitones` above A4 (440 Hz). */
function pitch(semitones: number): number {
  return 440 * Math.pow(2, semitones / 12);
}

const B4 = pitch(2);
const E5 = pitch(7);
const F_SHARP_5 = pitch(9);
const B5 = pitch(14);
const C_SHARP_6 = pitch(16);
const E6 = pitch(19);
const G_SHARP_6 = pitch(23);
const B6 = pitch(26);
const E7 = pitch(31);

interface ChimeNote {
  hz: number;
  /** Seconds after the start of the cue. */
  at: number;
  level: number;
  decay: number;
}

const START_NOTES: readonly ChimeNote[] = [
  { hz: B4, at: 0, level: 0.092, decay: 0.38 },
  { hz: F_SHARP_5, at: 0.15, level: 0.092, decay: 0.6 },
];

const CHECKPOINT_NOTES: readonly ChimeNote[] = [
  { hz: F_SHARP_5, at: 0, level: 0.104, decay: 0.35 },
  { hz: C_SHARP_6, at: 0.1, level: 0.104, decay: 0.45 },
  { hz: B5, at: 0.22, level: 0.115, decay: 0.75 },
];

const FINISH_NOTES: readonly ChimeNote[] = [
  { hz: B4, at: 0, level: 0.096, decay: 0.4 },
  { hz: F_SHARP_5, at: 0.13, level: 0.096, decay: 0.4 },
  { hz: C_SHARP_6, at: 0.26, level: 0.096, decay: 0.45 },
  { hz: B5, at: 0.39, level: 0.096, decay: 0.5 },
  { hz: E6, at: 0.54, level: 0.118, decay: 0.8 },
  // The tonic an octave down, under the last note: the phrase comes to rest on it.
  { hz: E5, at: 0.54, level: 0.063, decay: 0.8 },
];

/** A new best time: the E major triad climbing on above the finished phrase. */
const NEW_BEST_SPARKLE: readonly ChimeNote[] = [
  { hz: G_SHARP_6, at: 0.68, level: 0.045, decay: 0.35 },
  { hz: B6, at: 0.76, level: 0.045, decay: 0.35 },
  { hz: E7, at: 0.84, level: 0.048, decay: 0.5 },
];

/** Overtones of a bell note, relative to its fundamental. */
const BELL_OCTAVE_LEVEL = 0.14;
const BELL_OCTAVE_DECAY = 0.5;
const BELL_TWELFTH_LEVEL = 0.05;
const BELL_TWELFTH_DECAY = 0.28;
/** A trace of noise at the onset: the felt of the mallet. It is what makes the note struck, not switched on. */
const BELL_MALLET_LEVEL = 0.06;

/** The two interface ticks that move are the skip itself, up for yes and down for no. */
const TICK_GAP = 0.045;

export function playCue(kit: SynthKit, voice: Voice, time: number, cue: AudioCue): void {
  const out = voice.output;
  switch (cue) {
    case 'start':
      playChime(kit, voice, time, START_NOTES);
      break;
    case 'checkpoint':
      playChime(kit, voice, time, CHECKPOINT_NOTES);
      break;
    case 'finish':
      playChime(kit, voice, time, FINISH_NOTES);
      break;
    case 'newBest':
      playChime(kit, voice, time, FINISH_NOTES);
      playChime(kit, voice, time, NEW_BEST_SPARKLE);
      break;
    case 'respawn':
      // Air rushing back the way it came, with a faint falling tone inside it.
      burst(kit, voice, out, time, {
        filter: 'bandpass', hz: 1900, hzEnd: 320, q: 1.6, level: 0.035, attack: 0.03, decay: 0.38,
      });
      tone(voice, out, time, { hz: 520, hzEnd: 260, glide: 0.3, level: 0.03, attack: 0.03, decay: 0.36 });
      break;
    case 'uiMove':
      tone(voice, out, time, { hz: E6, level: 0.065, attack: 0.0015, decay: 0.03 });
      burst(kit, voice, out, time, { filter: 'bandpass', hz: 3000, q: 1.5, level: 0.012, attack: 0.0005, decay: 0.008 });
      break;
    case 'uiSelect':
      tone(voice, out, time, { hz: F_SHARP_5, level: 0.07, attack: 0.002, decay: 0.05 });
      tone(voice, out, time + TICK_GAP, { hz: C_SHARP_6, level: 0.08, attack: 0.002, decay: 0.08 });
      break;
    case 'uiBack':
      tone(voice, out, time, { hz: C_SHARP_6, level: 0.06, attack: 0.002, decay: 0.05 });
      tone(voice, out, time + TICK_GAP, { hz: F_SHARP_5, level: 0.06, attack: 0.002, decay: 0.08 });
      break;
  }
}

function playChime(kit: SynthKit, voice: Voice, time: number, notes: readonly ChimeNote[]): void {
  const out = voice.output;
  for (const note of notes) {
    const at = time + note.at;
    tone(voice, out, at, { hz: note.hz, level: note.level, attack: 0.006, decay: note.decay });
    tone(voice, out, at, {
      hz: note.hz * 2, level: note.level * BELL_OCTAVE_LEVEL, attack: 0.004, decay: note.decay * BELL_OCTAVE_DECAY,
    });
    tone(voice, out, at, {
      hz: note.hz * 3, level: note.level * BELL_TWELFTH_LEVEL, attack: 0.003, decay: note.decay * BELL_TWELFTH_DECAY,
    });
    burst(kit, voice, out, at, {
      filter: 'bandpass', hz: note.hz * 2, q: 2, level: note.level * BELL_MALLET_LEVEL, attack: 0.001, decay: 0.012,
    });
  }
}
