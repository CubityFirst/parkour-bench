import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDelta, formatTime, GameState, timeDelta } from '../src/game/GameState';
import { Input } from '../src/input/Input';

/** Just enough of a browser for Input and GameState. */
class FakeDocument extends EventTarget {
  pointerLockElement: unknown = null;
}

let page: FakeDocument;
let view: EventTarget & { localStorage?: unknown };

beforeEach(() => {
  page = new FakeDocument();
  view = new EventTarget();
  const store = new Map<string, string>();
  view.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  vi.stubGlobal('document', page);
  vi.stubGlobal('window', view);
});
afterEach(() => vi.unstubAllGlobals());

describe('keyboard and mouse', () => {
  const element = { requestPointerLock: (): unknown => undefined };

  function createInput(): Input {
    const input = new Input(element as unknown as HTMLElement);
    input.active = true;
    page.pointerLockElement = element;
    return input;
  }
  /** Sends an event and returns true if the browser's own reaction was prevented. */
  function send(target: EventTarget, type: string, fields: object): boolean {
    const event = Object.assign(new Event(type, { cancelable: true }), fields);
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  const key = (type: 'keydown' | 'keyup', code: string, fields: object = {}): boolean =>
    send(view, type, { code, repeat: false, shiftKey: false, ctrlKey: false, metaKey: false, ...fields });
  const mouse = (movementX: number, movementY = 0): boolean => send(page, 'mousemove', { movementX, movementY });

  it('reports a key that went down and up between two steps exactly once', () => {
    const input = createInput();
    key('keydown', 'Space');
    key('keyup', 'Space');
    expect(input.sample()).toMatchObject({ jumpPressed: true, jumpHeld: false });
    expect(input.sample()).toMatchObject({ jumpPressed: false, jumpHeld: false });
  });

  it('treats key repeat as holding, not as pressing again', () => {
    const input = createInput();
    key('keydown', 'Space');
    input.sample();
    key('keydown', 'Space', { repeat: true });
    expect(input.sample()).toMatchObject({ jumpPressed: false, jumpHeld: true });
  });

  it('picks up a key that was held through a pause', () => {
    const input = createInput();
    key('keydown', 'KeyW');
    input.clear();
    expect(input.sample().forward).toBe(0);
    key('keydown', 'KeyW', { repeat: true });
    expect(input.sample().forward).toBe(1);
  });

  it('forgets everything on focus loss and when the pointer is released', () => {
    const input = createInput();
    key('keydown', 'KeyW');
    view.dispatchEvent(new Event('blur'));
    expect(input.sample().forward).toBe(0);
    key('keydown', 'KeyW');
    page.pointerLockElement = null;
    page.dispatchEvent(new Event('pointerlockchange'));
    expect(input.sample().forward).toBe(0);
  });

  it('does not leave Shift stuck when both Shift keys were down', () => {
    const input = createInput();
    key('keydown', 'ShiftLeft', { shiftKey: true });
    key('keydown', 'ShiftRight', { shiftKey: true });
    // Windows only reports one release.
    key('keyup', 'ShiftRight');
    expect(input.sample().sprint).toBe(false);
  });

  it('does not leave keys stuck that were released while Cmd was down', () => {
    const input = createInput();
    key('keydown', 'KeyW');
    key('keydown', 'MetaLeft', { metaKey: true });
    key('keyup', 'MetaLeft');
    expect(input.sample().forward).toBe(0);
  });

  it('keeps browser shortcuts away while playing, and leaves them alone in menus', () => {
    const input = createInput();
    for (const code of ['Space', 'KeyS', 'KeyD', 'Tab', 'AltLeft', 'Slash']) {
      expect(key('keydown', code, { ctrlKey: true }), code).toBe(true);
    }
    expect(send(view, 'wheel', { ctrlKey: true })).toBe(true);
    expect(send(view, 'contextmenu', {})).toBe(true);
    expect(key('keydown', 'F11')).toBe(false);
    expect(key('keydown', 'Escape')).toBe(false);
    input.active = false;
    expect(key('keydown', 'Tab')).toBe(false);
    expect(send(view, 'wheel', {})).toBe(false);
  });

  it('follows fast flicks but drops a single absurd jump', () => {
    const input = createInput();
    for (const x of [40, 400, 1500, 2600, 1200]) mouse(x);
    const turned = input.yaw;
    expect(turned).toBeCloseTo(-5740 * 0.0021);
    mouse(3);
    mouse(1900);
    expect(input.yaw).toBeCloseTo(turned - 3 * 0.0021);
  });

  it('waits for the lock in browsers whose requestPointerLock returns nothing', async () => {
    const input = createInput();
    page.pointerLockElement = null;
    element.requestPointerLock = () => {
      setTimeout(() => {
        page.pointerLockElement = element;
        page.dispatchEvent(new Event('pointerlockchange'));
      }, 1);
    };
    expect(await input.lock()).toBe(true);
    page.pointerLockElement = null;
    element.requestPointerLock = () => void setTimeout(() => page.dispatchEvent(new Event('pointerlockerror')), 1);
    expect(await input.lock()).toBe(false);
  });

  it('falls back to normal mouse input where raw input is not supported', async () => {
    const input = createInput();
    page.pointerLockElement = null;
    element.requestPointerLock = ((options?: object) => {
      if (options) return Promise.reject(new Error('not supported'));
      page.pointerLockElement = element;
      return Promise.resolve();
    }) as () => unknown;
    expect(await input.lock()).toBe(true);
  });
});

describe('run state', () => {
  const sections = ['a', 'b', 'c', 'd'].map((name, index) => ({ name, index }));

  it('keeps splits aligned with the checkpoints, also when one was skipped', () => {
    const state = new GameState();
    state.phase = 'running';
    state.clockRunning = true;
    state.tick(10);
    state.reach(2);
    state.tick(5);
    state.reach(3);
    state.tick(1);
    expect(state.finish(sections).splits.map((s) => s.time)).toEqual([0, 10, 10, 15]);
    expect(new GameState().best).toEqual({ time: 16, splits: [0, 10, 10, 15] });
  });

  it('reports differences to the best run and only stores improvements', () => {
    const run = (time: number): ReturnType<GameState['finish']> => {
      const state = new GameState();
      state.phase = 'running';
      state.clockRunning = true;
      state.tick(time);
      return state.finish(sections);
    };
    expect(run(70)).toMatchObject({ isNewBest: true, delta: null, best: 70 });
    expect(run(75)).toMatchObject({ isNewBest: false, delta: 5, best: 70 });
    expect(run(65)).toMatchObject({ isNewBest: true, delta: -5, best: 65 });
  });

  it('leaves respawn points without a name out of the splits', () => {
    const state = new GameState();
    state.phase = 'running';
    state.clockRunning = true;
    for (const index of [1, 2, 3]) {
      state.tick(10);
      state.reach(index);
    }
    const result = state.finish([sections[0], sections[1], sections[3]]);
    expect(result.splits).toEqual([{ name: 'a', time: 0 }, { name: 'b', time: 10 }, { name: 'd', time: 30 }]);
  });

  it('does not overwrite a better time from another tab', () => {
    const [here, there] = [new GameState(), new GameState()];
    for (const [state, time] of [[there, 62], [here, 95]] as const) {
      state.phase = 'running';
      state.clockRunning = true;
      state.tick(time);
      state.finish(sections);
    }
    expect(new GameState().best?.time).toBe(62);
    expect(here.best?.time).toBe(62);
  });

  it('shows the difference between two times as the clock shows them', () => {
    // 1:20.85 and 1:24.80 on the clock, although the exact difference rounds to 3.96.
    expect(formatDelta(timeDelta(84.809, 80.8509))).toBe('+3.95');
    expect(formatDelta(timeDelta(70.001, 70.004))).toBe('\u00b10.00');
  });

  it('formats times without rounding up', () => {
    expect(formatTime(83.456)).toBe('1:23.45');
    expect(formatTime(59.999)).toBe('0:59.99');
    expect(formatDelta(1.5)).toBe('+1.50');
  });
});
