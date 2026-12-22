/** 83.456 -> "1:23.45" */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds * 100 + 1e-6));
  const minutes = Math.floor(total / 6000);
  const secs = Math.floor((total % 6000) / 100);
  const hundredths = total % 100;
  return `${minutes}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

/** +0.35 / -1.20 */
export function formatDelta(seconds: number): string {
  return `${seconds < 0 ? '−' : '+'}${Math.abs(seconds).toFixed(2)}`;
}
