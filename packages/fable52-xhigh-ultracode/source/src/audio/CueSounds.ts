/**
 * One-shot recipes for the game's signals: checkpoint, finish, respawn, run start and the
 * interface ticks. The tonal cues share one key (D major) so they sound like one instrument:
 * the checkpoint leaves a rising fifth hanging, the finish resolves it onto the tonic.
 */
import type { AudioEngine } from './AudioEngine';

/** Equal-tempered pitches in Hz. */
const NOTE = {
  D3: 146.83,
  A3: 220.0,
  D4: 293.66,
  Fs4: 369.99,
  A4: 440.0,
  D5: 587.33,
  A5: 880.0,
} as const;

/** The finish arpeggio climbs the D major chord and comes to rest on the tonic. */
const ARPEGGIO = [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5] as const;
/** Seconds between the notes of the arpeggio. */
const ARPEGGIO_STEP = 0.09;
/** Length of the finish cue, including the last, barely audible part of its tail. */
const FINISH_SECONDS = 1.8;

/** A clean two-note rising chime: D up to A, a perfect fifth. */
export function checkpoint(engine: AudioEngine): void {
  if (!engine.tryBegin('checkpoint', 4, 0.3, true)) return;
  chimeNote(engine, NOTE.D5, 0, 0.12, 0.42);
  chimeNote(engine, NOTE.A5, 0.13, 0.135, 0.55);
}

/** A warm D major arpeggio rising over a slow swell of its root and fifth. */
export function finish(engine: AudioEngine): void {
  if (!engine.tryBegin('finish', ARPEGGIO.length + 2, 0.5, true)) return;
  swellNote(engine, NOTE.D3, 0.06);
  swellNote(engine, NOTE.A3, 0.05);
  const lastIndex = ARPEGGIO.length - 1;
  for (let index = 0; index <= lastIndex; index++) {
    const delay = 0.04 + index * ARPEGGIO_STEP;
    const attack = 0.016;
    engine.tone('cue', {
      wave: 'triangle',
      frequency: ARPEGGIO[index],
      delay,
      attack,
      // Later notes get a shorter decay so the whole chord fades out together.
      decay: FINISH_SECONDS - delay - attack,
      // The note the arpeggio lands on rings a little fuller.
      peak: index === lastIndex ? 0.09 : 0.075,
    });
  }
}

/** A soft downward whoosh: the run is rewound to the last checkpoint. */
export function respawn(engine: AudioEngine): void {
  if (!engine.tryBegin('respawn', 2, 0.25, true)) return;
  engine.noise('cue', {
    color: 'pink',
    filter: 'bandpass',
    frequency: 1500,
    frequencyEnd: 320,
    q: 0.9,
    attack: 0.05,
    decay: 0.4,
    peak: 0.5,
  });
  // A faint tone falling an octave gives the whoosh its direction.
  engine.tone('cue', {
    wave: 'sine',
    frequency: NOTE.A4,
    frequencyEnd: NOTE.A3,
    attack: 0.04,
    decay: 0.34,
    peak: 0.035,
  });
}

/** A subtle rising swell as a run begins: air gathering under an open fifth. */
export function start(engine: AudioEngine): void {
  if (!engine.tryBegin('start', 3, 0.5, true)) return;
  engine.noise('cue', {
    color: 'pink',
    filter: 'bandpass',
    frequency: 320,
    frequencyEnd: 1300,
    q: 0.8,
    attack: 0.5,
    decay: 0.55,
    peak: 0.42,
  });
  engine.tone('cue', { wave: 'sine', frequency: NOTE.D4, attack: 0.45, decay: 0.65, peak: 0.03 });
  engine.tone('cue', { wave: 'sine', frequency: NOTE.A4, attack: 0.5, decay: 0.6, peak: 0.022 });
}

/** A tiny, very quiet tick under the pointer. */
export function uiHover(engine: AudioEngine): void {
  if (!engine.tryBegin('uiHover', 1, 0.05)) return;
  engine.tone('cue', { wave: 'sine', frequency: 1760, attack: 0.002, decay: 0.03, peak: 0.028 });
}

/** A soft click: a short falling blip with a trace of contact noise. */
export function uiClick(engine: AudioEngine): void {
  if (!engine.tryBegin('uiClick', 2, 0.05)) return;
  engine.tone('cue', {
    wave: 'sine',
    frequency: 720,
    frequencyEnd: 540,
    attack: 0.002,
    decay: 0.07,
    peak: 0.07,
  });
  engine.noise('cue', {
    color: 'white',
    filter: 'bandpass',
    frequency: 2600,
    q: 1.5,
    attack: 0.001,
    decay: 0.022,
    peak: 0.12,
  });
}

/** One bell-like note: a sine with a quieter, shorter triangle an octave above for shimmer. */
function chimeNote(engine: AudioEngine, frequency: number, delay: number, peak: number, decay: number): void {
  engine.tone('cue', { wave: 'sine', frequency, delay, attack: 0.012, decay, peak });
  engine.tone('cue', {
    wave: 'triangle',
    frequency: frequency * 2,
    delay,
    attack: 0.012,
    decay: decay * 0.6,
    peak: peak * 0.16,
  });
}

/** One voice of the finish chord: swells in slowly, holds, and lets go with the arpeggio. */
function swellNote(engine: AudioEngine, frequency: number, peak: number): void {
  const attack = 0.5;
  const hold = 0.25;
  engine.tone('cue', { wave: 'sine', frequency, attack, hold, decay: FINISH_SECONDS - attack - hold, peak });
}
