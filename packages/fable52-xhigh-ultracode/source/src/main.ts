/**
 * Entry point: creates the game on the page's canvas and UI root and starts it, or
 * explains on screen why it could not.
 */
import './styles/main.css';
import { installDebugApi, isDebugApiEnabled } from './game/DebugApi';
import { Game } from './game/Game';
import { cssColor } from './world/Palette';

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`UPDRAFT: index.html is missing ${selector}`);
  return element;
}

/** Asked only after start-up failed, to tell a missing WebGL 2 apart from any other error. */
function isWebGL2Available(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    // The probe context is not needed any longer: hand its GPU resources straight back.
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    return probe !== null;
  } catch {
    return false;
  }
}

/**
 * Builds the start-up failure message. It is styled inline so that it stays readable even
 * when the stylesheet is what failed to load.
 */
function createStartupMessage(title: string, text: string, detail: string): HTMLElement {
  const paragraph = (content: string, style: string): HTMLParagraphElement => {
    const element = document.createElement('p');
    element.textContent = content;
    element.style.cssText = style;
    return element;
  };

  const box = document.createElement('div');
  box.style.cssText = 'max-width: 34rem;';
  box.append(
    paragraph(title, 'margin: 0 0 0.6em; font-size: 1.5rem; font-weight: 600; letter-spacing: 0.04em;'),
    paragraph(text, 'margin: 0 0 1em; line-height: 1.5;'),
    paragraph(detail, `margin: 0; font-size: 0.85rem; line-height: 1.4; color: ${cssColor('uiMuted')}; word-break: break-word;`),
  );

  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'alert');
  overlay.style.cssText =
    'position: absolute; inset: 0; display: grid; place-items: center; padding: 2rem; ' +
    `box-sizing: border-box; background: ${cssColor('uiInk')}; color: ${cssColor('uiPaper')}; ` +
    'font-family: system-ui, sans-serif; pointer-events: auto; user-select: text;';
  overlay.append(box);
  return overlay;
}

const canvas = requireElement<HTMLCanvasElement>('#game-canvas');
const uiRoot = requireElement<HTMLElement>('#ui-root');
// The automation surface stays out of the shipped game: development builds, or `?debug`.
const debug = isDebugApiEnabled(import.meta.env.DEV, window.location.search) ? installDebugApi() : null;
let game: Game | null = null;

try {
  game = new Game(canvas, uiRoot);
  debug?.attach(game);
  game.prewarm();
  game.start();
} catch (error) {
  console.error(error);
  const reason = error instanceof Error ? error.message : String(error);
  debug?.reportError(`Start-up failed: ${reason}`);
  // Whatever part of the interface was built before the failure makes way for the message.
  uiRoot.replaceChildren(
    isWebGL2Available()
      ? createStartupMessage(
          'UPDRAFT could not start',
          'Something went wrong while the game was starting. Reloading the page may help.',
          reason,
        )
      : createStartupMessage(
          'UPDRAFT needs WebGL 2',
          'This browser or its graphics driver does not provide WebGL 2. Try a current version of ' +
            'Chrome, Edge or Firefox with hardware acceleration switched on.',
          reason,
        ),
  );
}

if (import.meta.hot) {
  // A running game cannot be patched in place, so this module does not accept hot updates:
  // every code edit reloads the page and there is never more than one game instance.
  // The game is torn down just before, which stops its loop and lifts the leave-page guard
  // (it would otherwise ask for confirmation on each edit made during a run).
  const tearDown = (): void => game?.dispose();
  import.meta.hot.on('vite:beforeFullReload', tearDown);
  // Should this module ever be swapped in place after all, the old game goes with it.
  import.meta.hot.dispose(tearDown);
}
