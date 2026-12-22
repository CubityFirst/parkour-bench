import type { Settings } from '../game/Settings';

/** Reports, now and whenever it changes, whether the player asked their system or the game for less motion. */
export function watchStillness(settings: Settings, report: (still: boolean) => void): void {
  const system = window.matchMedia('(prefers-reduced-motion: reduce)');
  const update = (): void => report(system.matches || settings.data.reduceMotion);
  system.addEventListener('change', update);
  settings.observe(update);
}
