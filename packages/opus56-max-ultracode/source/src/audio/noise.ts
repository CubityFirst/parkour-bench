/**
 * The raw material for every sound without a clear pitch: a few seconds of
 * noise worked out once, then filtered and played back from random places.
 */

/** Every loop is levelled to this loudness (RMS), so a layer's peak means the same whichever it uses. */
const LOUDNESS = 0.25;
/** Seconds over which the end of a loop is blended into its start, so there is no seam to hear. */
const SEAM = 0.06;

/** Soft and even, with most of its energy low down. Becomes wind, breath, cloth and traffic. */
export function createAir(context: BaseAudioContext): AudioBuffer {
  return createLoop(context, 2, 6, () => {
    let low = 0;
    let mid = 0;
    let high = 0;
    // Three leaky integrators side by side fall off by about 3 dB per octave.
    return () => {
      const white = Math.random() * 2 - 1;
      low = 0.99765 * low + 0.099046 * white;
      mid = 0.963 * mid + 0.2965164 * white;
      high = 0.57 * high + 1.0526913 * white;
      return low + mid + high + 0.1848 * white;
    };
  });
}

/** Hundreds of tiny crumbs a second, each a crackle about a millisecond long. Becomes scuffs and slides. */
export function createGrit(context: BaseAudioContext): AudioBuffer {
  const chance = 900 / context.sampleRate;
  const fade = Math.exp(-1 / (0.0013 * context.sampleRate));
  return createLoop(context, 1, 3, () => {
    let energy = 0;
    return () => {
      energy *= fade;
      if (Math.random() < chance) energy = Math.min(1.4, energy + Math.random() ** 2);
      return energy * (Math.random() * 2 - 1);
    };
  });
}

/** What the towers around a roof send back: a handful of smeared echoes, then a thin wash that darkens as it fades. */
export function createEcho(context: BaseAudioContext): AudioBuffer {
  const { sampleRate } = context;
  const seconds = 1.5;
  const buffer = context.createBuffer(2, Math.round(seconds * sampleRate), sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const reflections = Array.from({ length: 9 }, (_, i) => 0.034 + 0.024 * i + 0.02 * Math.random());
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      const time = i / sampleRate;
      let strength = time < 0.03 ? 0 : 0.16 * Math.exp(-time / 0.3);
      for (const at of reflections) {
        if (time >= at && time < at + 0.012) strength += 0.9 * Math.exp(-at / 0.11 - (time - at) / 0.0022);
      }
      const brightness = 0.12 + 0.4 * Math.exp(-time / 0.16);
      smooth += ((Math.random() * 2 - 1) * strength - smooth) * brightness;
      data[i] = smooth * Math.min(1, (seconds - time) / 0.1);
    }
  }
  return buffer;
}

/** Fills a buffer from a generator, levels it and makes it loop without a break. */
function createLoop(
  context: BaseAudioContext, channels: number, seconds: number, createGenerator: () => () => number,
): AudioBuffer {
  const { sampleRate } = context;
  const length = Math.round(seconds * sampleRate);
  const seam = Math.round(SEAM * sampleRate);
  const buffer = context.createBuffer(channels, length, sampleRate);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    const next = createGenerator();
    // Let the filters inside the generator settle first.
    for (let i = 0; i < 2000; i++) next();
    for (let i = 0; i < length; i++) data[i] = next();
    // What would have followed the end fades out over the beginning.
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      data[i] = data[i]! * Math.sqrt(t) + next() * Math.sqrt(1 - t);
    }
    let sum = 0;
    let power = 0;
    for (const sample of data) {
      sum += sample;
      power += sample * sample;
    }
    const mean = sum / length;
    const scale = LOUDNESS / Math.sqrt(power / length - mean * mean);
    for (let i = 0; i < length; i++) data[i] = (data[i]! - mean) * scale;
  }
  return buffer;
}
