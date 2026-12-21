import { Game } from './game/Game.ts';
import { loadSettings } from './game/Settings.ts';
import { HUD } from './ui/HUD.ts';
import { Menu } from './ui/Menu.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view');
const uiRoot = document.querySelector<HTMLElement>('#ui');
if (!canvas || !uiRoot) throw new Error('index.html is missing #view or #ui');

let game: Game | undefined;
const settings = loadSettings();
const hud = new HUD(uiRoot);
hud.setVisible(false);
const menu = new Menu(uiRoot, settings, {
  start: () => game?.start(),
  resume: () => game?.resume(),
  restartRun: () => game?.restartRun(),
  restartCheckpoint: () => game?.restartCheckpoint(),
  quit: () => game?.quit(),
  settingsChanged: (changed) => game?.settingsChanged(changed),
  uiSound: (kind) => game?.uiSound(kind),
});
menu.show('loading');

// Building the city blocks for a moment, so let the loading screen paint first.
setTimeout(() => {
  try {
    game = new Game(canvas, hud, menu, settings);
    if (import.meta.env.DEV) Object.assign(window, { __game: game });
  } catch (error) {
    console.error(error);
    menu.setMessage('PARAPET needs WebGL 2. Turn on hardware acceleration or try another browser.');
  }
}, 60);
