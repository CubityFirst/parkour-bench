import '@fontsource-variable/archivo/wdth.css';
import { Game } from './game/Game.ts';
import { el } from './ui/dom.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view');
const interfaceRoot = document.querySelector<HTMLElement>('#interface');

/** Shown when the game cannot start at all, so the page is never just blank. */
function showProblem(root: HTMLElement, text: string): void {
  root.replaceChildren(
    el('div', 'sheet is-open', el('section', 'view', el('h1', 'headline', 'PARAPET cannot start'), el('p', 'error-text', text))),
  );
}

if (canvas && interfaceRoot) {
  if (document.createElement('canvas').getContext('webgl2')) {
    const game = new Game(canvas, interfaceRoot);
    if (import.meta.env.DEV) Object.assign(window, { __parapet: game });
    game.load().catch((error: unknown) => {
      console.error(error);
      showProblem(interfaceRoot, 'Something went wrong while building the city. Reload the page to try again.');
    });
  } else {
    showProblem(interfaceRoot, 'This browser has no WebGL 2. Try a current version of Chrome, Edge or Firefox with hardware acceleration switched on.');
  }
}
