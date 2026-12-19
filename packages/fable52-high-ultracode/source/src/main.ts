/**
 * Entry point: loads the stylesheet, checks that the browser can run the game
 * and creates it. Everything else lives in game/Game.ts.
 */
import './styles/main.css';
import { Game, showSystemMessage } from './game/Game';

/** WebGL2 is required (three.js no longer supports WebGL1). Tested on a throw-away canvas. */
function isWebGL2Available(): boolean {
  try {
    const probe = document.createElement('canvas');
    return typeof WebGL2RenderingContext !== 'undefined' && probe.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`index.html is missing #${id}`);
  return element as T;
}

function boot(): Game | null {
  const menuRoot = requireElement<HTMLElement>('menu');
  if (!isWebGL2Available()) {
    // A space keeps the boot wordmark of index.html from showing through the card.
    menuRoot.textContent = ' ';
    showSystemMessage(
      'WebGL 2 is not available',
      'ROOFTOP FLOW needs WebGL 2 to draw its city. Please use a current version of Chrome, Edge or Firefox ' +
        'and make sure hardware acceleration is switched on in the browser settings.',
    );
    return null;
  }

  try {
    return new Game(requireElement<HTMLCanvasElement>('game'), requireElement<HTMLElement>('hud'), menuRoot);
  } catch (error) {
    console.error(error);
    menuRoot.textContent = ' ';
    showSystemMessage(
      'The game could not start',
      'Something went wrong while setting up the graphics. Reloading the page usually helps; if it does not, ' +
        'try another browser or update your graphics driver.',
      { label: 'Reload', run: () => window.location.reload() },
    );
    return null;
  }
}

const game = boot();

// Development only: when a module is hot-replaced, tear the old game down
// completely before the new one starts, so loops, listeners, GPU resources
// and audio contexts never pile up.
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(() => {
    game?.dispose();
    // Fresh elements: a canvas keeps its old WebGL context, and the old HUD /
    // menu nodes keep their listeners.
    for (const id of ['game', 'hud', 'menu']) {
      const element = document.getElementById(id);
      if (element !== null) element.replaceWith(element.cloneNode(false));
    }
  });
}
