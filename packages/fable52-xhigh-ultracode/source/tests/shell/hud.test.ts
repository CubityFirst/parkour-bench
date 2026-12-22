/**
 * The real HUD on fake elements: what the tutorial hint plate shows while hints come and go.
 *
 * There is no CSS engine here, so the test models the one thing the stylesheet adds, the
 * fades: a plate is on screen from the moment it gets `is-shown` until its fade-out has run
 * its time after losing it. The fade-out time is read from src/styles/main.css itself.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { installFakeDom, type FakeDom } from './support/fakeDom';
import { installFakeElements, type FakeElement, type FakeElements } from './support/fakeElements';
import { cssRule, readStylesheet } from './support/stylesheet';
import { HUD, type HintContent } from '../../src/ui/HUD';

const CSS = readStylesheet();
const FRAME_MS = 1000 / 60;

const MOVE: HintContent = { keys: ['W', 'A', 'S', 'D'], text: 'Move - look around with the mouse' };
const SPRINT: HintContent = { keys: ['Shift'], text: 'Hold to sprint' };
const VAULT: HintContent = { keys: ['E'], text: 'Vault over low obstacles' };

/** Milliseconds the rule gives the opacity transition. */
function opacityTransitionMs(rule: string): number {
  const match = /transition:[^;]*?opacity\s+(\d+)ms/.exec(rule);
  if (!match) throw new Error('the rule has no opacity transition in milliseconds');
  return Number(match[1]);
}

/** The base rule's transition is the one that plays when `is-shown` is taken away. */
const FADE_OUT_MS = opacityTransitionMs(cssRule(CSS, '.hud__hint'));

function label(hint: HintContent | null): string | null {
  return hint === null ? null : `${hint.keys.join('')}${hint.text}`;
}

/** Follows the hint plates the way the stylesheet would show them. */
class PlateWatch {
  private readonly fadeEndsAt = new Map<FakeElement, number>();
  private readonly wasShown = new Map<FakeElement, boolean>();
  private readonly lastText = new Map<FakeElement, string>();
  /** A plate's content changed while it was on screen. */
  swapsOnScreen = 0;
  /** Most different hint texts on screen at one moment. */
  mostTextsAtOnce = 0;

  constructor(
    private readonly root: FakeElement,
    private readonly dom: FakeDom,
  ) {}

  /** Call after every `setHint`. */
  observe(): void {
    const now = this.dom.now;
    const onScreen = new Set<string>();
    for (const plate of this.root.findAll('hud__hint')) {
      const shown = plate.classList.contains('is-shown');
      const text = plate.textContent;
      const wasOnScreen = (this.wasShown.get(plate) ?? false) || now < (this.fadeEndsAt.get(plate) ?? -Infinity);
      if (this.lastText.has(plate) && this.lastText.get(plate) !== text && wasOnScreen) this.swapsOnScreen++;
      if (this.wasShown.get(plate) && !shown) this.fadeEndsAt.set(plate, now + FADE_OUT_MS);
      if (shown) this.fadeEndsAt.delete(plate);
      this.wasShown.set(plate, shown);
      this.lastText.set(plate, text);
      if ((shown || now < (this.fadeEndsAt.get(plate) ?? -Infinity)) && text !== '') onScreen.add(text);
    }
    this.mostTextsAtOnce = Math.max(this.mostTextsAtOnce, onScreen.size);
  }

  /** Texts of the plates that are fully shown (not fading out). */
  shownTexts(): string[] {
    return this.root
      .findAll('hud__hint')
      .filter((plate) => plate.classList.contains('is-shown'))
      .map((plate) => plate.textContent);
  }
}

let dom: FakeDom;
let elements: FakeElements;
let hud: HUD;
let watch: PlateWatch;

/** Asks for `hint` on every frame for `seconds`, as the game does while a run is played. */
function hold(hint: HintContent | null, seconds: number): void {
  const frames = Math.max(1, Math.round((seconds * 1000) / FRAME_MS));
  for (let i = 0; i < frames; i++) {
    dom.frame(FRAME_MS);
    hud.setHint(hint);
    watch.observe();
  }
}

beforeEach(() => {
  dom = installFakeDom();
  elements = installFakeElements(dom);
  hud = new HUD(elements.root as unknown as HTMLElement);
  hud.setVisible(true);
  watch = new PlateWatch(elements.root, dom);
});

describe('HUD tutorial hint', () => {
  it('reads the fade-out time from the stylesheet', () => {
    expect(FADE_OUT_MS).toBeGreaterThanOrEqual(60);
    expect(FADE_OUT_MS).toBeLessThanOrEqual(200);
    // Arriving may take its time; leaving has the next hint waiting behind it.
    expect(opacityTransitionMs(cssRule(CSS, '.hud__hint.is-shown'))).toBeGreaterThanOrEqual(FADE_OUT_MS);
  });

  it('shows the first hint at once, with its key caps', () => {
    hold(MOVE, 0.05);
    expect(watch.shownTexts()).toEqual([label(MOVE)]);
    const plate = elements.root.findAll('hud__hint').find((candidate) => candidate.classList.contains('is-shown'));
    expect(plate?.findAll('keycap').map((cap) => cap.textContent)).toEqual(['W', 'A', 'S', 'D']);
    expect(plate?.findAll('hud__hint-text').map((node) => node.textContent)).toEqual([MOVE.text]);
  });

  it('never has two hint texts on screen at once while one replaces another', () => {
    hold(MOVE, 1.2);
    hold(SPRINT, 1.2);
    hold(VAULT, 1.6);
    expect(watch.mostTextsAtOnce).toBe(1);
    expect(watch.swapsOnScreen).toBe(0);
    expect(watch.shownTexts()).toEqual([label(VAULT)]);
  });

  it('brings the new hint up as soon as the old one has faded, and not before', () => {
    hold(MOVE, 1);
    let takenDownAt = -1;
    let shownAt = -1;
    for (let i = 0; i < 60 && shownAt < 0; i++) {
      hold(SPRINT, FRAME_MS / 1000);
      const shown = watch.shownTexts();
      if (takenDownAt < 0 && shown.length === 0) takenDownAt = dom.now;
      if (shown.includes(label(SPRINT) as string)) shownAt = dom.now;
    }
    // The old hint goes on the very frame the new one is asked for.
    expect(takenDownAt).toBeGreaterThan(0);
    expect(shownAt).toBeGreaterThan(takenDownAt);
    // The fade and the frame it starts on have to fit in before the plate takes the new text...
    expect(shownAt - takenDownAt).toBeGreaterThanOrEqual(FADE_OUT_MS + FRAME_MS);
    // ...and the new text is not kept waiting much longer than that.
    expect(shownAt - takenDownAt).toBeLessThanOrEqual(FADE_OUT_MS + 3 * FRAME_MS);
    expect(watch.mostTextsAtOnce).toBe(1);
  });

  it('survives hints that change faster than a fade', () => {
    hold(MOVE, 0.5);
    for (let i = 0; i < 12; i++) {
      hold(i % 2 === 0 ? SPRINT : VAULT, 0.05);
      if (i % 5 === 4) hold(null, 0.034);
    }
    expect(watch.mostTextsAtOnce).toBe(1);
    expect(watch.swapsOnScreen).toBe(0);
    // Whatever was asked for last ends up on screen.
    hold(MOVE, 0.5);
    expect(watch.shownTexts()).toEqual([label(MOVE)]);
  });

  it('takes a hint down at once when none is wanted, and brings the same one back without a gap', () => {
    hold(MOVE, 0.5);
    hold(null, FRAME_MS / 1000);
    expect(watch.shownTexts()).toEqual([]);
    // Back inside the zone while the plate is still fading: it simply comes back.
    hold(MOVE, FRAME_MS / 1000);
    expect(watch.shownTexts()).toEqual([label(MOVE)]);
    expect(watch.swapsOnScreen).toBe(0);
    hold(null, 0.5);
    expect(watch.shownTexts()).toEqual([]);
  });

  it('does not carry a hint over to the next run', () => {
    hold(MOVE, 0.5);
    hud.setVisible(false);
    watch.observe();
    expect(watch.shownTexts()).toEqual([]);
    // The HUD itself is off screen now: the next run's hint needs no fade to wait for.
    dom.frame(400);
    hud.setHint(SPRINT);
    hud.setVisible(true);
    watch.observe();
    expect(watch.shownTexts()).toEqual([label(SPRINT)]);
    expect(watch.mostTextsAtOnce).toBe(1);
  });
});
