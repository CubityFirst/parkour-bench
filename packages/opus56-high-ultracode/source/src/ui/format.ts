const MINUS = '\u2212';
const EMPTY = '\u2013';

/** Whole hundredths, cut off rather than rounded, as on a stadium clock. */
function toHundredths(seconds: number): number {
  // The nudge keeps 72.34 (stored as 72.33999...) from showing as 72.33.
  return Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds * 100 + 1e-6)) : 0;
}

const twoDigits = (value: number) => (value < 10 ? `0${value}` : `${value}`);

/** `1:02.34`. Minutes keep counting past 59. */
export function formatTime(seconds: number): string {
  const hundredths = toHundredths(seconds);
  const minutes = Math.floor(hundredths / 6000);
  return `${minutes}:${twoDigits(Math.floor(hundredths / 100) % 60)}.${twoDigits(hundredths % 100)}`;
}

export function formatOptionalTime(seconds: number | null): string {
  return seconds === null ? EMPTY : formatTime(seconds);
}

/** Signed gap to the best run: `−0.42`, `+1.10`, `+1:02.10`. */
export function formatDelta(seconds: number): string {
  const hundredths = Math.round(Math.abs(seconds) * 100);
  const sign = hundredths === 0 ? '\u00b1' : seconds < 0 ? MINUS : '+';
  const magnitude = hundredths / 100;
  return sign + (magnitude < 60 ? magnitude.toFixed(2) : formatTime(magnitude));
}

/** Metres per second to whole km/h. */
export function toKilometresPerHour(metresPerSecond: number): number {
  return Number.isFinite(metresPerSecond) ? Math.round(Math.max(0, metresPerSecond) * 3.6) : 0;
}
