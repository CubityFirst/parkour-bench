let ctx: AudioContext, noise: AudioBuffer, wind: GainNode;
export function initAudio() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  wind = burst(370, 0, 0);
}
function burst(freq: number, volume: number, length: number) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  src.buffer = noise;
  src.loop = !length;
  filter.frequency.value = freq;
  src.connect(filter).connect(gain).connect(ctx.destination);
  gain.gain.value = volume;
  src.start();
  if (length) {
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
    src.stop(ctx.currentTime + length);
  }
  return gain;
}
export function breeze(speed: number) {
  wind?.gain.setTargetAtTime(speed * 0.003, ctx.currentTime, 0.12);
}
export function sound(name: string) {
  if (!ctx) return;
  if (name === "check" || name === "finish") {
    const notes = name === "check" ? [660, 990] : [440, 660, 880, 1320];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + i * 0.11;
      osc.frequency.value = n;
      osc.connect(gain).connect(ctx.destination);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.43);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  } else if (name === "slide") burst(1400, 0.16, 0.8);
  else if (name === "jump") burst(700, 0.13, 0.28);
  else burst(name === "land" ? 190 : 310, name === "land" ? 0.65 : 0.28, 0.18);
}
