/**
 * The bus layout and master chain:
 *
 *   effects ──────────────────┐
 *   movement loops ── pause ──┤
 *   ambience ──────── pause ──┼─> compressor ─> make-up ─> soft clip ─> master volume ─> out
 *   music ─ volume ─ duck ─ pause (muffle) ──┤
 *   reverb sends ─> convolver ──────────────┘
 */
import { impulseResponse, softClipCurve } from './dsp.ts';

/**
 * The sounds are mixed hot on their buses, so the bus is pulled down ahead of the compressor, which then
 * only works on real peaks (big landings, pile-ups). Web Audio compressors also add their own make-up
 * gain: UNITY takes it back out (measured with the settings below, see the preview page).
 */
const HEADROOM = 0.4;
const UNITY = 0.607;
/** Final trim of the whole mix, +2 dB. */
const TRIM = 1.26;
/** Keeps the soundtrack sitting under the movement sounds at equal slider positions. */
const MUSIC_LEVEL = 0.75;

/** Volume sliders feel even when gain follows the square of the position. */
const taper = (volume: number): number => {
  const v = Math.min(1, Math.max(0, volume));
  return v * v;
};

export interface Mixer {
  /** One-shot effects. */
  readonly sfx: AudioNode;
  /** Continuous movement layers; silenced while a menu is open. */
  readonly loops: AudioNode;
  readonly ambience: AudioNode;
  /** Soundtrack input, ahead of the music volume. */
  readonly music: AudioNode;
  readonly sfxReverb: AudioNode;
  /** Soundtrack reverb send; follows the music volume. */
  readonly musicReverb: AudioNode;
  setVolumes(master: number, music: number, at: number): void;
  setPaused(paused: boolean, at: number): void;
  /** Dip the soundtrack to `level` (0..1) for `hold` seconds to make room for a cue. */
  duckMusic(level: number, at: number, hold: number): void;
  dispose(): void;
}

export function createMixer(ctx: BaseAudioContext, initialMaster: number, initialMusic: number): Mixer {
  const nodes: AudioNode[] = [];
  const make = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };
  const gain = (value: number, into: AudioNode): GainNode => {
    const node = make(ctx.createGain());
    node.gain.value = value;
    node.connect(into);
    return node;
  };

  const master = gain(taper(initialMaster), ctx.destination);
  const clipper = make(ctx.createWaveShaper());
  clipper.curve = softClipCurve();
  clipper.connect(master);
  const compensation = gain((UNITY / HEADROOM) * TRIM, clipper);
  const compressor = make(ctx.createDynamicsCompressor());
  compressor.threshold.value = -10;
  compressor.knee.value = 6;
  compressor.ratio.value = 12;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.2;
  compressor.connect(compensation);
  const bus = gain(HEADROOM, compressor);

  const sfx = gain(1, bus);
  const loopPause = gain(1, bus);
  const loops = gain(1, loopPause);
  const ambiencePause = gain(1, bus);
  const ambience = gain(1, ambiencePause);

  const musicPauseGain = gain(1, bus);
  const muffle = make(ctx.createBiquadFilter());
  muffle.type = 'lowpass';
  muffle.frequency.value = 18000;
  muffle.Q.value = 0.4;
  muffle.connect(musicPauseGain);
  const musicDuck = gain(1, muffle);
  const musicVolume = gain(taper(initialMusic) * MUSIC_LEVEL, musicDuck);
  const music = gain(1, musicVolume);

  const convolver = make(ctx.createConvolver());
  convolver.buffer = impulseResponse(ctx, 1.7);
  const reverbReturn = gain(0.9, bus);
  convolver.connect(reverbReturn);
  const sfxReverb = gain(1, convolver);
  const musicSendVolume = gain(taper(initialMusic) * MUSIC_LEVEL, convolver);
  const musicSendPause = gain(1, musicSendVolume);
  const musicReverbDuck = gain(1, musicSendPause);

  return {
    sfx,
    loops,
    ambience,
    music,
    sfxReverb,
    musicReverb: musicReverbDuck,
    setVolumes(masterValue, musicValue, at) {
      master.gain.setTargetAtTime(taper(masterValue), at, 0.03);
      musicVolume.gain.setTargetAtTime(taper(musicValue) * MUSIC_LEVEL, at, 0.03);
      musicSendVolume.gain.setTargetAtTime(taper(musicValue) * MUSIC_LEVEL, at, 0.03);
    },
    setPaused(paused, at) {
      loopPause.gain.setTargetAtTime(paused ? 0 : 1, at, paused ? 0.05 : 0.08);
      ambiencePause.gain.setTargetAtTime(paused ? 0.6 : 1, at, 0.3);
      muffle.frequency.setTargetAtTime(paused ? 2600 : 18000, at, 0.25);
      musicPauseGain.gain.setTargetAtTime(paused ? 0.6 : 1, at, 0.3);
      musicSendPause.gain.setTargetAtTime(paused ? 0.35 : 1, at, 0.3);
    },
    duckMusic(level, at, hold) {
      for (const node of [musicDuck, musicReverbDuck]) {
        node.gain.cancelScheduledValues(at);
        node.gain.setTargetAtTime(level, at, 0.07);
        node.gain.setTargetAtTime(1, at + hold, 0.55);
      }
    },
    dispose() {
      for (const node of nodes) node.disconnect();
    },
  };
}
