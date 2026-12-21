import { type RunResult, formatTime } from '../game/GameState';
import type { Settings } from '../game/Settings';
import { createControlsContent } from './ControlsScreen';
import { el, formatDelta } from './dom';
import { createSettingsContent } from './SettingsScreen';
import { createTernMark } from './TernMark';

export interface MenuHandlers {
  start: () => void;
  resume: () => void;
  /** Back to the last checkpoint, clock still running. */
  restartCheckpoint: () => void;
  /** Whole run from the beginning, clock reset. */
  restartRun: () => void;
  quit: () => void;
  /** The menu writes into the shared settings object, then calls this. */
  settingsChanged: () => void;
  uiSound: (kind: 'hover' | 'click') => void;
}

type ScreenName = 'main' | 'pause' | 'finish' | 'settings' | 'controls';

const NOTICE_MS = 4500;
/** Keys still being mashed at the finish line must not press a button. */
const FINISH_GUARD_MS = 600;
const CONTROL_SELECTOR = 'button, .choice, label.setting';

/**
 * Main menu, controls, settings, pause and finish: one sheet of white paper at
 * the left of the live scene, with one screen on it at a time.
 */
export class Menu {
  private readonly screens: Record<ScreenName, HTMLElement>;
  private readonly bestTime = el('strong');
  private readonly bestRow = el('p', 'best', 'Best time ', this.bestTime);
  private readonly finishBody = el('div', 'finish');
  private readonly notice = el('p', 'notice');
  private readonly root: HTMLElement;

  private current: ScreenName | null = null;
  /** What to return to, and focus, when a sub screen closes. */
  private opener: { screen: ScreenName; button: HTMLElement } | null = null;
  private noticeTimer = 0;
  private guardUntil = 0;
  /** Space clicks on release, so a release only counts after a press in here. */
  private spaceArmed = false;

  constructor(private readonly parent: HTMLElement, settings: Settings, private readonly handlers: MenuHandlers) {
    const settingsContent = createSettingsContent(settings, () => {
      this.exposeMotion(settings);
      handlers.settingsChanged();
    });
    this.screens = {
      main: this.createMain(),
      pause: this.createPause(),
      finish: this.createFinish(),
      settings: this.createSubScreen('settings', 'Settings', settingsContent),
      controls: this.createSubScreen('controls', 'Controls', createControlsContent()),
    };
    this.notice.setAttribute('role', 'status');
    this.root = el('div', 'menu', el('div', 'sheet', ...Object.values(this.screens), this.notice), createTernMark('menu-tern'));
    this.root.hidden = true;
    parent.append(this.root);
    this.exposeMotion(settings);

    this.root.addEventListener('pointerover', this.onPointerOver);
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('change', this.onChange);
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
  }

  showMain(best: number | null): void {
    this.bestRow.hidden = best === null;
    if (best !== null) this.bestTime.textContent = formatTime(best);
    this.open('main');
  }

  showPause(): void {
    this.open('pause');
  }

  showFinish(result: RunResult): void {
    this.fillFinish(result);
    this.guardUntil = performance.now() + FINISH_GUARD_MS;
    this.open('finish');
  }

  /** A short message on the current screen, e.g. when the mouse was refused. */
  showNotice(text: string): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.textContent = text;
    this.noticeTimer = window.setTimeout(() => this.clearNotice(), NOTICE_MS);
  }

  hide(): void {
    this.clearNotice();
    this.root.hidden = true;
    this.current = null;
    this.opener = null;
    delete this.parent.dataset.screen;
    // A focused button would keep reacting to Space and Enter during the run.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.root.contains(focused)) focused.blur();
  }

  dispose(): void {
    window.clearTimeout(this.noticeTimer);
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    delete this.parent.dataset.screen;
    delete this.parent.dataset.motion;
    this.root.remove();
  }

  // ------------------------------------------------------------------ screens

  private createMain(): HTMLElement {
    const { handlers } = this;
    return screen(
      'main', 'TERN',
      el('p', 'pitch', 'One run across the rooftops. Follow the red.'),
      el(
        'nav', 'actions',
        button('Start game', handlers.start, 'primary'),
        this.subScreenButton('Controls', 'controls'),
        this.subScreenButton('Settings', 'settings'),
      ),
      this.bestRow,
    );
  }

  private createPause(): HTMLElement {
    const { handlers } = this;
    return screen(
      'pause', 'Paused',
      el(
        'nav', 'actions',
        button('Resume', handlers.resume, 'primary'),
        button('Restart from checkpoint', handlers.restartCheckpoint),
        button('Restart run', handlers.restartRun),
        this.subScreenButton('Settings', 'settings'),
        this.subScreenButton('Controls', 'controls'),
        button('Quit to menu', handlers.quit),
      ),
    );
  }

  private createFinish(): HTMLElement {
    const { handlers } = this;
    return screen(
      'finish', 'LEVEL COMPLETE',
      this.finishBody,
      el('nav', 'actions', button('Restart', handlers.restartRun, 'primary'), button('Main menu', handlers.quit)),
    );
  }

  private createSubScreen(name: ScreenName, title: string, content: HTMLElement): HTMLElement {
    const section = screen(name, title, content);
    section.prepend(button('Back', () => this.back(), 'back'));
    return section;
  }

  private subScreenButton(label: string, target: ScreenName): HTMLButtonElement {
    const opener = button(label, () => {
      if (!this.current) return;
      const from = this.current;
      this.open(target);
      this.opener = { screen: from, button: opener };
    });
    return opener;
  }

  private fillFinish({ time, best, previousBest, isRecord, falls, topSpeed }: RunResult): void {
    const verdict = el('p', isRecord ? 'verdict is-record' : 'verdict');
    if (isRecord) verdict.append(el('strong', '', 'New record'));
    if (previousBest === null) verdict.append('Your first finish');
    else verdict.append(el('span', 'number', formatDelta(time - previousBest)), ' s against your previous best');

    const stat = (label: string, value: string): HTMLElement => el('div', '', el('dt', '', label), el('dd', '', value));
    this.finishBody.replaceChildren(
      el('p', 'finish-time', formatTime(time)),
      verdict,
      el(
        'dl', 'stats',
        stat('Best time', formatTime(best)),
        stat('Falls', String(falls)),
        stat('Top speed', `${Math.round(topSpeed * 3.6)} km/h`),
      ),
    );
  }

  // --------------------------------------------------------------- navigation

  private open(name: ScreenName, focusTarget?: HTMLElement): void {
    this.clearNotice();
    this.opener = null;
    this.current = name;
    this.root.hidden = false;
    for (const [key, section] of Object.entries(this.screens)) section.hidden = key !== name;
    // Lets the stylesheet clear the middle of the HUD and size the sheet.
    this.parent.dataset.screen = name;
    (focusTarget ?? this.screens[name].querySelector('button'))?.focus({ preventScroll: true });
  }

  private back(): void {
    if (this.opener) this.open(this.opener.screen, this.opener.button);
  }

  /** The HUD's speed lines follow the camera motion setting through CSS. */
  private exposeMotion(settings: Settings): void {
    this.parent.dataset.motion = settings.cameraMotion;
  }

  private clearNotice(): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.textContent = '';
  }

  /** Moves focus through the open screen. A radio group counts as one stop. */
  private moveFocus(step: 1 | -1): void {
    if (!this.current) return;
    const stops = [...this.screens[this.current].querySelectorAll<HTMLElement>('button, input')]
      .filter((node) => !(node instanceof HTMLInputElement && node.type === 'radio' && !node.checked));
    const index = stops.findIndex((node) => node === document.activeElement);
    const next = index < 0 ? 0 : (index + step + stops.length) % stops.length;
    stops[next].focus();
    this.handlers.uiSound('hover');
  }

  // ------------------------------------------------------------------- events

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.current) return;
    switch (event.code) {
      case 'Escape':
        // Only leaves sub screens. Esc never resumes: it may be the very press
        // that paused, and browsers refuse to lock the mouse right after it.
        if (this.opener && !event.repeat) {
          event.preventDefault();
          this.back();
        }
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.moveFocus(event.code === 'ArrowDown' ? 1 : -1);
        break;
      case 'Space':
      case 'Enter':
      case 'NumpadEnter':
        this.onActivationKey(event);
        break;
    }
  };

  private onActivationKey(event: KeyboardEvent): void {
    // A repeat means the key was already down when this screen opened.
    if (event.repeat || performance.now() < this.guardUntil) {
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      this.spaceArmed = true;
    } else if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') {
      event.preventDefault();
      event.target.click();
    }
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.code !== 'Space') return;
    if (this.current && !this.spaceArmed) event.preventDefault();
    this.spaceArmed = false;
  };

  private readonly onPointerOver = (event: PointerEvent): void => {
    const control = (event.target as Element).closest(CONTROL_SELECTOR);
    if (control && !control.contains(event.relatedTarget as Node | null)) this.handlers.uiSound('hover');
  };

  private readonly onClick = (event: MouseEvent): void => {
    if ((event.target as Element).closest('button')) this.handlers.uiSound('click');
  };

  private readonly onChange = (): void => {
    this.handlers.uiSound('click');
  };
}

function screen(name: ScreenName, title: string, ...children: HTMLElement[]): HTMLElement {
  const heading = el(name === 'main' ? 'h1' : 'h2', 'title', title);
  heading.id = `screen-${name}`;
  const section = el('section', `screen screen-${name}`, heading, ...children);
  section.setAttribute('aria-labelledby', heading.id);
  section.hidden = true;
  return section;
}

function button(label: string, onPress: () => void, className = ''): HTMLButtonElement {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onPress);
  return node;
}
