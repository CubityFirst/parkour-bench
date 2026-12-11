export function formatTime(time: number) {
  const n = Math.floor(time * 100)
  const digits = (x: number) => x.toString().padStart(2, '0')
  return digits(Math.floor(n / 6000)) + ':' + digits(Math.floor(n / 100) % 60) + '.' + digits(n % 100)
}
