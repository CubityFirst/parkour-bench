import './styles/main.css';
import { Game } from './game/Game';

function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from index.html`);
  return el;
}

/** Plain full-screen message (loading / fatal errors). Styled inline so it works before any CSS. */
function showMessage(title: string, body: string): HTMLElement {
  const box = document.createElement('div');
  box.setAttribute('role', 'status');
  Object.assign(box.style, {
    position: 'fixed',
    inset: '0',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    background: 'linear-gradient(#5ea9ef, #d3e4f1)',
    color: '#14181c',
    font: '600 16px/1.5 system-ui, sans-serif',
    textAlign: 'center',
    padding: '24px',
    zIndex: '100',
  } satisfies Partial<CSSStyleDeclaration>);
  const h = document.createElement('div');
  h.textContent = title;
  Object.assign(h.style, { font: '800 italic 40px/1 system-ui, sans-serif', letterSpacing: '0.04em' });
  const p = document.createElement('div');
  p.textContent = body;
  p.style.maxWidth = '520px';
  box.append(h, p);
  document.body.appendChild(box);
  return box;
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!canvas.getContext('webgl2');
  } catch {
    return false;
  }
}

async function boot(): Promise<void> {
  if (!webglAvailable()) {
    showMessage('ROOFTOP FLOW', 'This game needs WebGL 2. Please use a recent Chrome, Edge, Firefox or Safari with hardware acceleration enabled.');
    return;
  }
  const loading = showMessage('ROOFTOP FLOW', 'Building the city…');
  // Let the loading message paint before the (synchronous) world build.
  await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  try {
    const params = new URLSearchParams(location.search);
    const testMode = !!(window as unknown as { __HEADLESS_TEST__?: boolean }).__HEADLESS_TEST__;
    new Game(byId('game'), byId('hud'), byId('menu'), { testMode, debug: params.has('debug') });
    loading.remove();
  } catch (err) {
    console.error(err);
    loading.remove();
    showMessage('ROOFTOP FLOW', `The game could not start: ${err instanceof Error ? err.message : String(err)}`);
  }
}

void boot();
