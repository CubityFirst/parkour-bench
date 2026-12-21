import { Glide } from './Glide.ts';

/**
 * Chords as MIDI notes, low to high. All in D major with the A held throughout, so the progression drifts
 * rather than resolves, and both checkpoint notes (A and E) fit every chord.
 */
const CHORDS = [
  [50, 57, 64, 66, 69],
  [47, 54, 62, 66, 69],
  [43, 50, 59, 66, 69],
  [45, 52, 59, 64, 69],
] as const;
const VOICE_LEVELS = [0.3, 0.24, 0.17, 0.14, 0.12];
const CHORD_SECONDS = 9;
const FADE_OUT = 1.1;
const FADE_IN = 2.4;
/** The voices move one after another, like players breathing at different moments. */
const STAGGER = 0.9;

interface PadVoice {
  oscillators: OscillatorNode[];
  gain: GainNode;
  note: number;
}

/** A barely-there chord bed that opens up while the runner keeps moving. */
export class Pad {
  private readonly context: BaseAudioContext;
  private readonly voices: PadVoice[] = [];
  private readonly level: Glide;
  private readonly brightness: Glide;
  private chord = 0;
  private nextChange: number;

  constructor(context: BaseAudioContext, output: AudioNode) {
    this.context = context;
    const levelNode = new GainNode(context, { gain: 0 });
    const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 500, Q: -3 });
    filter.connect(levelNode).connect(output);
    this.level = new Glide(levelNode.gain, context, 1.2);
    this.brightness = new Glide(filter.frequency, context, 1.5);

    const wave = new PeriodicWave(context, { real: [0, 0, 0, 0, 0, 0], imag: [0, 1, 0.34, 0.16, 0.06, 0.03], disableNormalization: true });
    CHORDS[0].forEach((note, index) => {
      const gain = new GainNode(context, { gain: VOICE_LEVELS[index] });
      const stereo = new ChannelMergerNode(context, { numberOfInputs: 2 });
      const oscillators = [-1, 1].map((side) => {
        const detune = side * (3.2 - index * 0.35);
        const oscillator = new OscillatorNode(context, { type: 'custom', periodicWave: wave, frequency: noteFrequency(note), detune });
        oscillator.connect(stereo, 0, side < 0 ? 0 : 1);
        oscillator.start();
        return oscillator;
      });
      stereo.connect(gain).connect(filter);
      this.voices.push({ oscillators, gain, note });
    });
    this.nextChange = context.currentTime + CHORD_SECONDS;
  }

  /** `flow` 0..1: how well the run is going. */
  update(flow: number): void {
    this.level.to(flow * 0.022);
    this.brightness.to(420 + 1100 * flow);
    if (this.context.currentTime < this.nextChange) return;
    this.chord = (this.chord + 1) % CHORDS.length;
    this.nextChange = this.context.currentTime + CHORD_SECONDS;
    this.voices.forEach((voice, index) => this.moveVoice(voice, index, CHORDS[this.chord][index]));
  }

  private moveVoice(voice: PadVoice, index: number, note: number): void {
    if (note === voice.note) return;
    voice.note = note;
    const start = this.context.currentTime + index * STAGGER;
    const { gain } = voice.gain;
    gain.setValueAtTime(VOICE_LEVELS[index], start);
    gain.linearRampToValueAtTime(0, start + FADE_OUT);
    for (const oscillator of voice.oscillators) oscillator.frequency.setValueAtTime(noteFrequency(note), start + FADE_OUT);
    gain.linearRampToValueAtTime(VOICE_LEVELS[index], start + FADE_OUT + FADE_IN);
  }
}

const noteFrequency = (note: number) => 440 * 2 ** ((note - 69) / 12);
