import type { FinishSummary } from '../game/GameState';
import { formatTime } from '../game/GameState';
import type { Settings } from '../game/Settings';
import { createControlsScreen } from './controlsScreen';
import { drawing, element } from './dom';
import { createFinishScreen, type FinishScreen } from './finishScreen';
import { isCityReady, loadingHoist, whenCityIsReady } from './loading';
import { Pennant } from './pennant';
import { actionRow } from './rows';
import { createScreen, rowList, screenHeading, type Screen, type ScreenName } from './Screen';
import { createSettingsScreen } from './settingsScreen';
import { watchStillness } from './stillness';

export interface MenuActions {
  /** Begin a new run from the start line. */
  start(): void;
  resume(): void;
  /** Back to the last checkpoint. */
  retry(): void;
  /** Back to the title screen. */
  quit(): void;
  /** Any button press, for the click sound. */
  click(): void;
}

/** How long the sheet takes to slide off screen, in milliseconds. Matches menu.css. */
const LEAVE_TIME = 240;
/** A key pressed this soon after the menu came up, in milliseconds, was still meant for the run. */
const SETTLE_TIME = 300;

/**
 * Title, pause, controls, settings and finish screens.
 *
 * The furniture stays while the words change: a white sheet whose right edge is
 * a mast, the pennant flying from it, and one red strip behind the active row.
 * `data-screen` on the root tells menu.css where the mast stands and how high
 * the pennant flies.
 */
export class Menu {
  private readonly root = element('div', 'menu');
  private readonly strip = element('div', 'strip-flag pointed');
  private readonly pennant = new Pennant('NEW BEST');
  private readonly screens: Readonly<Record<ScreenName, Screen>>;
  private readonly finish: FinishScreen;
  private readonly best = element('p', 'best line');
  private readonly notice = element('p', 'notice');

  /** The screen on show, or null while the menu is away. */
  private current: Screen | null = null;
  /** The row the strip is on. */
  private active = 0;
  /** Screens to go back through, each with the row that led on from it. */
  private readonly trail: { screen: Screen; row: number }[] = [];
  /** Keys that went down on this screen. Any other key still repeating is left over from before. */
  private readonly pressedHere = new Set<string>();
  private openedAt = 0;
  private leaving = 0;

  constructor(private readonly parent: HTMLElement, settings: Settings, private readonly actions: MenuActions) {
    this.finish = createFinishScreen(this.press(() => actions.start()), this.press(() => actions.quit()));
    this.screens = {
      title: this.createTitle(),
      pause: this.createPause(),
      controls: createControlsScreen(this.press(() => this.back())),
      settings: createSettingsScreen(settings, () => actions.click(), this.press(() => this.back())),
      finish: this.finish.screen,
    };
    this.notice.setAttribute('role', 'alert');
    this.root.append(
      element('div', 'menu-sheet'),
      element('div', 'menu-page', element(
        'div', 'menu-content',
        element('div', 'strip', this.strip),
        element('div', 'flag', this.pennant.element),
        ...Object.values(this.screens).map((screen) => screen.element),
      )),
      element('div', 'menu-mast'),
    );
    this.root.hidden = true;
    parent.append(this.root);

    watchStillness(settings, (still) => {
      parent.classList.toggle('is-still', still);
      this.pennant.setStill(still);
    });
    whenCityIsReady(() => this.takeOver());

    this.root.addEventListener('focusin', this.onFocusIn);
    this.root.addEventListener('pointermove', this.onPointerMove);
    this.root.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', () => this.placeStrip());
  }

  showTitle(best: number | null): void {
    this.best.hidden = best === null;
    if (best !== null) this.best.replaceChildren('Best ', element('strong', '', formatTime(best)));
    this.trail.length = 0;
    this.show(this.screens.title);
  }

  /** `notice` explains anything the player should know, such as a refused mouse lock. */
  showPause(notice = ''): void {
    this.notice.textContent = notice;
    this.notice.hidden = notice === '';
    this.trail.length = 0;
    this.show(this.screens.pause);
  }

  showFinish(summary: FinishSummary): void {
    this.root.style.setProperty('--time-aspect', String(this.finish.fill(summary)));
    this.root.classList.toggle('is-best', summary.isNewBest);
    this.trail.length = 0;
    this.show(this.screens.finish);
    if (summary.isNewBest) this.pennant.hoist('translateY(100vh)', 1100);
  }

  hide(): void {
    if (!this.current) return;
    this.current = null;
    this.root.classList.remove('is-open');
    this.root.inert = true;
    this.parent.classList.remove('has-menu');
    this.leaving = window.setTimeout(() => { this.root.hidden = true; }, LEAVE_TIME);
  }

  // --- Screens -----------------------------------------------------------------

  private createTitle(): Screen {
    const heading = element(
      'h1', 'word-heading',
      drawing('<svg class="word" aria-hidden="true"><use href="#halyard"/></svg>'), element('span', 'unseen', 'HALYARD'),
    );
    const rows = [
      actionRow('Start Game', this.press(() => this.actions.start())),
      actionRow('Controls', this.press(() => this.enter('controls'))),
      actionRow('Settings', this.press(() => this.enter('settings'))),
    ];
    return createScreen('title', heading, rows, element('p', 'tagline line', 'Red marks the way.'), rowList(...rows), this.best);
  }

  private createPause(): Screen {
    const rows = [
      actionRow('Resume', this.press(() => this.actions.resume())),
      actionRow('Last checkpoint', this.press(() => this.actions.retry())),
      actionRow('Restart run', this.press(() => this.actions.start())),
      actionRow('Controls', this.press(() => this.enter('controls'))),
      actionRow('Settings', this.press(() => this.enter('settings'))),
      actionRow('Quit to title', this.press(() => this.actions.quit())),
    ];
    return createScreen('pause', screenHeading('Paused'), rows, this.notice, rowList(...rows));
  }

  /** Wraps a button's job with the click sound. */
  private press(run: () => void): () => void {
    return () => {
      this.actions.click();
      run();
    };
  }

  /** Goes on to another screen, to come back from later. */
  private enter(name: ScreenName): void {
    if (this.current) this.trail.push({ screen: this.current, row: this.active });
    this.show(this.screens[name]);
  }

  private back(): void {
    const previous = this.trail.pop();
    if (previous) this.show(previous.screen, previous.row);
  }

  private show(screen: Screen, row = 0): void {
    const opening = !this.current;
    this.current = screen;
    this.pressedHere.clear();
    this.root.dataset.screen = screen.name;
    for (const { element: page } of Object.values(this.screens)) page.hidden = page !== screen.element;
    if (opening) {
      window.clearTimeout(this.leaving);
      this.openedAt = performance.now();
      this.root.hidden = false;
      this.root.inert = !isCityReady();
      this.parent.classList.add('has-menu');
      // Laying the sheet out off screen first makes it slide in. Behind the loading screen it is simply there.
      if (isCityReady()) void this.root.offsetWidth;
      this.root.classList.add('is-open');
    }
    this.activate(row);
    screen.rows[row]!.focus();
  }

  /** The loading screen clears. Until now nothing here could be seen, reached or pressed. */
  private takeOver(): void {
    // If the game could not start, its message has taken the place of the menu.
    if (!this.root.isConnected) return;
    this.pennant.hoist(loadingHoist(), 800);
    this.root.inert = false;
    this.current?.rows[this.active]!.focus();
  }

  // --- Rows ----------------------------------------------------------------------

  /** Moves the strip to a row. Focus is the caller's business. */
  private activate(index: number): void {
    if (!this.current) return;
    this.active = index;
    this.current.rows.forEach((row, i) => {
      row.element.classList.toggle('is-active', i === index);
      if (row.help) row.help.hidden = i !== index;
    });
    this.placeStrip();
  }

  private placeStrip(): void {
    const row = this.current?.rows[this.active];
    if (!row) return;
    this.strip.style.setProperty('--top', `${row.element.offsetTop}px`);
    this.strip.style.setProperty('--height', `${row.element.offsetHeight}px`);
  }

  private rowAt(target: EventTarget | null): number {
    return this.current?.rows.findIndex(({ element: row }) => target instanceof Node && row.contains(target)) ?? -1;
  }

  /** Tab, or a click on a control. */
  private readonly onFocusIn = (event: FocusEvent): void => {
    const index = this.rowAt(event.target);
    if (index >= 0 && index !== this.active) this.activate(index);
  };

  /** Pointing at a row makes it the active one, but only if the mouse really moved. */
  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.buttons !== 0 || (event.movementX === 0 && event.movementY === 0)) return;
    const index = this.rowAt(event.target);
    if (index < 0 || index === this.active) return;
    this.activate(index);
    // Scrolling a half-hidden row into view would slide a different one under the mouse.
    this.current?.rows[index]?.focus({ preventScroll: true });
  };

  /** Clicking next to a control must not take focus away from the menu. */
  private readonly onMouseDown = (event: MouseEvent): void => {
    if (!(event.target as Element).closest('button, input, label')) event.preventDefault();
  };

  // --- Keyboard ------------------------------------------------------------------

  /** Listens on the window, so that the keys work even when nothing in the menu has focus. */
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const { current } = this;
    if (!current || this.root.inert || event.ctrlKey || event.metaKey || event.altKey) return;
    const { code, key, repeat } = event;
    if (!repeat) {
      this.pressedHere.add(code);
    } else if (!this.pressedHere.has(code)) {
      event.preventDefault();
      return;
    }
    const row = current.rows[this.active]!;

    if (key === 'Enter' || key === ' ') {
      // Pressed here instead of by the browser, so that holding the key counts once.
      event.preventDefault();
      if (!repeat && performance.now() - this.openedAt > SETTLE_TIME) row.press?.();
    } else if (key === 'Escape') {
      // Left alone otherwise: the browser needs it to leave fullscreen.
      if (!repeat && this.trail.length > 0) this.press(() => this.back())();
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      const count = current.rows.length;
      const next = this.active + (key === 'ArrowDown' ? 1 : -1);
      // A single press wraps around; holding the key stops at the ends.
      if (repeat && (next < 0 || next >= count)) return;
      this.activate((next + count) % count);
      current.rows[this.active]!.focus();
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && row.nudge) {
      event.preventDefault();
      row.nudge(key === 'ArrowRight' ? 1 : -1);
    }
  };

  /** Some browsers press a focused button when Space comes up, even if it went down during the run. */
  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.current && event.key === ' ') event.preventDefault();
  };
}
