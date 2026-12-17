import './styles/main.css';
import { Palette } from './core/palette';
import { Game } from './game/Game';

/** Plain, self-contained notice: it must not depend on anything that could itself have failed. */
function showFatal(root: HTMLElement, title: string, detail: string): void {
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.style.cssText =
    'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;' +
    'gap:12px;padding:8vw;pointer-events:auto;font-family:system-ui,sans-serif;' +
    `background:${Palette.uiPaper};color:${Palette.uiInk};`;
  const heading = document.createElement('h1');
  heading.textContent = title;
  heading.style.cssText = 'margin:0;font-size:28px;letter-spacing:0.04em;';
  const text = document.createElement('p');
  text.textContent = detail;
  text.style.cssText = `margin:0;max-width:56ch;line-height:1.5;color:${Palette.uiGrey};`;
  box.append(heading, text);
  root.appendChild(box);
}

function boot(): void {
  const canvas = document.getElementById('game');
  const ui = document.getElementById('ui');
  if (!(canvas instanceof HTMLCanvasElement) || !ui) {
    throw new Error('ROOFTOP FLOW: #game canvas or #ui root is missing from the page.');
  }

  const debug = new URLSearchParams(window.location.search).get('debug') === '1';
  let game: Game;
  try {
    game = new Game(canvas, ui, { debug });
  } catch (error) {
    console.error(error);
    showFatal(
      ui,
      'ROOFTOP FLOW could not start',
      'This game needs WebGL, which is unavailable in this browser or is switched off. ' +
        'Try a current version of Chrome, Firefox or Edge with hardware acceleration enabled.',
    );
    return;
  }
  game.start();

  // Vite hot reload: release the old GPU resources and listeners before the new module runs.
  if (import.meta.hot) import.meta.hot.dispose(() => game.dispose());
}

boot();
