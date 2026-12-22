/** True from the moment the loading screen (see index.html) starts to clear. */
export function isCityReady(): boolean {
  return document.body.classList.contains('ready');
}

/** Calls back at that moment, before the next frame is drawn. */
export function whenCityIsReady(run: () => void): void {
  const observer = new MutationObserver(() => {
    if (!isCityReady()) return;
    observer.disconnect();
    run();
  });
  observer.observe(document.body, { attributeFilter: ['class'] });
}

/** Where the loading screen's pennant is on its way up just now, as a CSS transform. */
export function loadingHoist(): string {
  const climbing = document.querySelector('.loading-hoist')!;
  return `${getComputedStyle(climbing).transform} ${getComputedStyle(climbing.firstElementChild!).transform}`;
}
