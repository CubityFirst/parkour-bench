/**
 * The shell's small parts against a faked DOM: keyboard sampling, mouse look, pointer lock,
 * fullscreen and keyboard lock, the state machine, the run clock, settings and records.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { installFakeDom, type FakeDom } from './support/fakeDom';
import { Input } from '../../src/game/Input';
import { DEFAULT_SETTINGS, formatTime, Settings } from '../../src/game/Settings';
import { formatSplitDelta, GameStateMachine, loadBestSplits, RunStats, saveBestSplits } from '../../src/game/GameState';
import type { PlayerState } from '../../src/player/PlayerTypes';

const STATE = {} as PlayerState;
let dom: FakeDom;
let input: Input;
let settings: Settings;

function make(): void {
  dom = installFakeDom();
  settings = new Settings();
  input = new Input(dom.canvas as unknown as HTMLCanvasElement, settings);
}

describe('Input keyboard sampling', () => {
  beforeEach(() => {
    make();
    input.setGameplayActive(true);
  });

  it('edge flags last exactly one tick and repeats are ignored', () => {
    dom.key('keydown', 'Space');
    let frame = input.sample(STATE);
    expect(frame.jumpPressed).toBe(true);
    expect(frame.jumpHeld).toBe(true);
    frame = input.sample(STATE);
    expect(frame.jumpPressed).toBe(false);
    expect(frame.jumpHeld).toBe(true);
    dom.key('keydown', 'Space', { repeat: true });
    frame = input.sample(STATE);
    expect(frame.jumpPressed).toBe(false);
    dom.key('keyup', 'Space');
    frame = input.sample(STATE);
    expect(frame.jumpHeld).toBe(false);
  });

  it('a tap between two ticks is not lost', () => {
    dom.key('keydown', 'KeyE');
    dom.key('keyup', 'KeyE');
    dom.key('keydown', 'ControlLeft');
    dom.key('keyup', 'ControlLeft');
    dom.key('keydown', 'Space');
    dom.key('keyup', 'Space');
    const frame = input.sample(STATE);
    expect(frame.interactPressed).toBe(true);
    expect(frame.slidePressed).toBe(true);
    expect(frame.slideHeld).toBe(true);
    expect(frame.jumpPressed).toBe(true);
    expect(frame.jumpHeld).toBe(true);
    const next = input.sample(STATE);
    expect(next.interactPressed || next.slidePressed || next.jumpPressed || next.slideHeld || next.jumpHeld).toBe(false);
  });

  it('opposing keys cancel and shared bindings count keys', () => {
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'ArrowUp');
    expect(input.sample(STATE).moveZ).toBe(1);
    dom.key('keyup', 'KeyW');
    expect(input.sample(STATE).moveZ).toBe(1);
    dom.key('keydown', 'KeyS');
    expect(input.sample(STATE).moveZ).toBe(0);
    dom.key('keyup', 'ArrowUp');
    expect(input.sample(STATE).moveZ).toBe(-1);
    dom.key('keydown', 'KeyA');
    expect(input.sample(STATE).moveX).toBe(-1);
    dom.key('keydown', 'ArrowRight');
    expect(input.sample(STATE).moveX).toBe(0);
    dom.key('keydown', 'ShiftRight');
    expect(input.sample(STATE).sprint).toBe(true);
    dom.key('keydown', 'KeyC');
    const frame = input.sample(STATE);
    expect(frame.slideHeld).toBe(true);
    expect(frame.slidePressed).toBe(true);
  });

  it('releases every key when the window loses focus or the tab is hidden', () => {
    for (const trigger of ['blur', 'visibility'] as const) {
      dom.key('keydown', 'KeyW');
      dom.key('keydown', 'ShiftLeft');
      dom.key('keydown', 'Space');
      if (trigger === 'blur') dom.window.dispatchEvent(new Event('blur'));
      else dom.document.dispatchEvent(new Event('visibilitychange'));
      const frame = input.sample(STATE);
      expect(frame.moveZ, trigger).toBe(0);
      expect(frame.moveX, trigger).toBe(0);
      expect(frame.sprint, trigger).toBe(false);
      expect(frame.jumpHeld, trigger).toBe(false);
      expect(frame.jumpPressed, trigger).toBe(false);
      // The stale keyup of a released key must not drive a count negative.
      dom.key('keyup', 'KeyW');
      dom.key('keydown', 'KeyS');
      expect(input.sample(STATE).moveZ, trigger).toBe(-1);
      dom.key('keyup', 'KeyS');
    }
  });

  it('keys held through a pause keep working, and nothing pressed meanwhile becomes a press', async () => {
    input.requestLock();
    await dom.flush();
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'ShiftLeft');
    input.sample(STATE);
    // Pause: the game stops gameplay input and the browser takes the pointer lock away.
    input.setGameplayActive(false);
    dom.releaseLock();
    dom.key('keydown', 'Space');
    dom.key('keydown', 'KeyE');
    dom.key('keyup', 'KeyE');
    input.setGameplayActive(true);
    const frame = input.sample(STATE);
    expect(frame.moveZ).toBe(1);
    expect(frame.sprint).toBe(true);
    expect(frame.jumpHeld).toBe(true);
    expect(frame.jumpPressed).toBe(false);
    expect(frame.interactPressed).toBe(false);
    dom.key('keyup', 'KeyW');
    dom.key('keyup', 'ShiftLeft');
    dom.key('keyup', 'Space');
    const released = input.sample(STATE);
    expect(released.moveZ).toBe(0);
    expect(released.sprint).toBe(false);
    expect(released.jumpHeld).toBe(false);
  });

  it('a key that goes down again after a lost key-up is a new press and is counted once', () => {
    dom.key('keydown', 'Space');
    expect(input.sample(STATE).jumpPressed).toBe(true);
    expect(input.sample(STATE).jumpPressed).toBe(false);
    // The key-up never arrived. The player presses Space again.
    dom.key('keydown', 'Space');
    const again = input.sample(STATE);
    expect(again.jumpPressed).toBe(true);
    expect(again.jumpHeld).toBe(true);
    dom.key('keyup', 'Space');
    expect(input.sample(STATE).jumpHeld).toBe(false);
    // The same for a movement key: one key-up releases it.
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'KeyW');
    dom.key('keyup', 'KeyW');
    expect(input.sample(STATE).moveZ).toBe(0);
  });

  it('releases every key when Command comes up (macOS swallows key-ups while it is held)', () => {
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'MetaLeft');
    // W is released here, and no key-up is delivered for it.
    dom.key('keyup', 'MetaLeft');
    expect(input.sample(STATE).moveZ).toBe(0);
    dom.key('keydown', 'KeyW');
    dom.key('keyup', 'KeyW');
    expect(input.sample(STATE).moveZ).toBe(0);
  });

  it('auto-repeat restores a held key after its state was dropped, without a press edge', () => {
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'Space');
    input.sample(STATE);
    dom.window.dispatchEvent(new Event('blur'));
    expect(input.sample(STATE).moveZ).toBe(0);
    dom.key('keydown', 'KeyW', { repeat: true });
    dom.key('keydown', 'Space', { repeat: true });
    const frame = input.sample(STATE);
    expect(frame.moveZ).toBe(1);
    expect(frame.jumpHeld).toBe(true);
    expect(frame.jumpPressed).toBe(false);
    dom.key('keyup', 'KeyW');
    expect(input.sample(STATE).moveZ).toBe(0);
  });

  it('prevents defaults only while gameplay is active', () => {
    expect(dom.key('keydown', 'Space').defaultPrevented).toBe(true);
    expect(dom.key('keyup', 'Space').defaultPrevented).toBe(true);
    expect(dom.key('keydown', 'ArrowDown').defaultPrevented).toBe(true);
    expect(dom.key('keydown', 'Tab').defaultPrevented).toBe(true);
    expect(dom.key('keydown', 'KeyF', { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(dom.key('keydown', 'KeyF').defaultPrevented).toBe(false);
    expect(dom.key('keydown', 'F5').defaultPrevented).toBe(false);
    // Ctrl (slide) + wheel would zoom the page.
    const wheel = (): boolean => {
      const event = new Event('wheel', { cancelable: true });
      dom.canvas.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(wheel()).toBe(true);
    input.setGameplayActive(false);
    expect(wheel()).toBe(false);
    expect(dom.key('keydown', 'Tab').defaultPrevented).toBe(false);
    expect(dom.key('keydown', 'ArrowUp').defaultPrevented).toBe(false);
    expect(dom.key('keydown', 'KeyW', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('presses made outside gameplay are not queued but held keys carry over', () => {
    input.setGameplayActive(false);
    dom.key('keydown', 'Space');
    dom.key('keydown', 'KeyW');
    input.setGameplayActive(true);
    const frame = input.sample(STATE);
    expect(frame.jumpPressed).toBe(false);
    expect(frame.jumpHeld).toBe(true);
    expect(frame.moveZ).toBe(1);
  });

  it('emits commands once per press', () => {
    const commands: string[] = [];
    input.onCommand((command) => commands.push(command));
    dom.key('keydown', 'KeyR');
    dom.key('keydown', 'KeyR', { repeat: true });
    dom.key('keyup', 'KeyR');
    dom.key('keydown', 'Escape');
    dom.key('keydown', 'KeyP');
    expect(commands).toEqual(['respawn', 'pause', 'togglePause']);
  });
});

describe('Input mouse look', () => {
  beforeEach(async () => {
    make();
    input.setGameplayActive(true);
    input.requestLock();
    await dom.flush();
  });

  it('turns with the mouse while locked, scaled by sensitivity, pitch clamped', () => {
    dom.mouseMove(100, 50);
    expect(input.yaw).toBeCloseTo(-0.22, 10);
    expect(input.pitch).toBeCloseTo(-0.11, 10);
    settings.set({ sensitivity: 2 });
    dom.mouseMove(-100, -50);
    expect(input.yaw).toBeCloseTo(0.22, 10);
    expect(input.pitch).toBeCloseTo(0.11, 10);
    dom.mouseMove(0, -1400);
    dom.mouseMove(0, -1400);
    expect(input.pitch).toBeCloseTo((89 * Math.PI) / 180, 10);
    dom.mouseMove(0, 1400);
    dom.mouseMove(0, 1400);
    dom.mouseMove(0, 1400);
    expect(input.pitch).toBeCloseTo((-89 * Math.PI) / 180, 10);
    const frame = input.sample(STATE);
    expect(frame.yaw).toBe(input.yaw);
    expect(frame.pitch).toBe(input.pitch);
  });

  it('drops rogue deltas and ignores the mouse when unlocked, inactive or overridden', () => {
    dom.mouseMove(1600, 0);
    dom.mouseMove(0, -5000);
    expect(input.yaw).toBe(0);
    expect(input.pitch).toBe(0);
    dom.releaseLock();
    dom.mouseMove(100, 0);
    expect(input.yaw).toBe(0);
  });

  it('input source override supplies frames and look', () => {
    input.setSource(() => ({
      moveX: 0,
      moveZ: 1,
      sprint: true,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      interactPressed: false,
      yaw: 1.25,
      pitch: 5,
    }));
    expect(input.hasSource).toBe(true);
    const frame = input.sample(STATE);
    expect(frame.moveZ).toBe(1);
    expect(input.yaw).toBe(1.25);
    expect(input.pitch).toBeCloseTo((89 * Math.PI) / 180, 10);
    dom.mouseMove(100, 0);
    expect(input.yaw).toBe(1.25);
    input.setSource(null);
    expect(input.sample(STATE).moveZ).toBe(0);
  });
});

describe('Input pointer lock', () => {
  beforeEach(make);

  async function request(behaviour: FakeDom['lockBehaviour']) {
    const changes: boolean[] = [];
    let errors = 0;
    input.onLockChange((locked) => changes.push(locked));
    input.onLockError(() => errors++);
    dom.lockBehaviour = behaviour;
    input.requestLock();
    await dom.flush();
    return { changes, errors: () => errors };
  }

  it('granted with raw input', async () => {
    const result = await request('grant');
    expect(dom.lockRequests).toEqual([{ unadjustedMovement: true }]);
    expect(result.changes).toEqual([true]);
    expect(result.errors()).toBe(0);
    expect(input.isLocked).toBe(true);
  });

  it('falls back to the plain request when raw input is refused', async () => {
    const result = await request('rejectRawOnly');
    expect(dom.lockRequests).toEqual([{ unadjustedMovement: true }, undefined]);
    expect(result.changes).toEqual([true]);
    expect(result.errors()).toBe(0);
  });

  it('reports one failure when both attempts are rejected', async () => {
    const result = await request('reject');
    expect(dom.lockRequests.length).toBe(2);
    expect(result.changes).toEqual([]);
    expect(result.errors()).toBe(1);
    // A later click may try again.
    dom.lockBehaviour = 'grant';
    input.requestLock();
    await dom.flush();
    expect(result.changes).toEqual([true]);
  });

  it('handles browsers without a promise', async () => {
    const granted = await request('legacyGrant');
    expect(dom.lockRequests.length).toBe(1);
    expect(granted.changes).toEqual([true]);
    make();
    const refused = await request('legacyError');
    expect(dom.lockRequests.length).toBe(1);
    expect(refused.errors()).toBe(1);
    expect(refused.changes).toEqual([]);
  });

  it('reports a failure when the request throws', async () => {
    const result = await request('throw');
    expect(result.errors()).toBe(1);
    expect(dom.lockRequests.length).toBe(2);
  });

  it('never stacks requests while one is pending', async () => {
    await request('silent');
    input.requestLock();
    input.requestLock();
    expect(dom.lockRequests.length).toBe(1);
    dom.now += 1500;
    input.requestLock();
    expect(dom.lockRequests.length).toBe(2);
  });

  it('reports a lock that is released and requested again before the browser reported either', async () => {
    const result = await request('grantSync');
    expect(result.changes).toEqual([true]);
    // Pause and resume inside one task: the release and the new grant are both still unreported.
    input.exitLock();
    input.requestLock();
    await dom.flush();
    expect(input.isLocked).toBe(true);
    // The waiting game must hear about the new lock even though it never saw the loss.
    expect(result.changes).toEqual([true, true]);
    expect(result.errors()).toBe(0);
  });

  it('takes the promise as the answer when it settles before the event', async () => {
    const result = await request('grantQuietly');
    expect(input.isLocked).toBe(true);
    expect(result.changes).toEqual([true]);
    // The event that follows is old news.
    dom.document.dispatchEvent(new Event('pointerlockchange'));
    expect(result.changes).toEqual([true]);
  });

  it('a grant whose lock is already gone does not block the next request', async () => {
    const result = await request('grantAndDrop');
    expect(input.isLocked).toBe(false);
    expect(result.changes).toEqual([]);
    expect(result.errors()).toBe(0);
    // No waiting for the one-second timeout of a request that was, after all, answered.
    dom.lockBehaviour = 'grant';
    input.requestLock();
    await dom.flush();
    expect(result.changes).toEqual([true]);
    expect(dom.lockRequests.length).toBe(2);
  });

  it('exitLock releases and reports once', async () => {
    const result = await request('grant');
    input.exitLock();
    await dom.flush();
    expect(result.changes).toEqual([true, false]);
    expect(input.isLocked).toBe(false);
    input.exitLock();
    await dom.flush();
    expect(result.changes).toEqual([true, false]);
  });

  it('dispose removes every listener', async () => {
    const result = await request('grant');
    input.setGameplayActive(true);
    input.dispose();
    await dom.flush();
    dom.key('keydown', 'KeyW');
    expect(input.sample(STATE).moveZ).toBe(0);
    expect(result.changes).toEqual([true]);
  });
});

describe('Input fullscreen and keyboard lock', () => {
  beforeEach(make);

  it('does nothing when fullscreen is unavailable or switched off', () => {
    input.enterFullscreen();
    expect(dom.fullscreenRequests).toBe(0);
    dom.document.fullscreenEnabled = true;
    settings.set({ fullscreen: false });
    input.enterFullscreen();
    expect(dom.fullscreenRequests).toBe(0);
  });

  it('requests fullscreen when allowed and survives the rejection', async () => {
    dom.document.fullscreenEnabled = true;
    settings.set({ fullscreen: true });
    input.enterFullscreen();
    await dom.flush();
    expect(dom.fullscreenRequests).toBe(1);
  });

  it('knows a switch that waits for its answer from one that is settling, and when either is over', async () => {
    dom.document.fullscreenEnabled = true;
    dom.fullscreenMode = 'manual';
    expect(input.isAwaitingFullscreen || input.isSwitchingToFullscreen).toBe(false);
    expect(input.enterFullscreen()).toBe(true);
    expect([input.isAwaitingFullscreen, input.isSwitchingToFullscreen]).toEqual([true, true]);
    // A second click during the switch reports it as under way and does not ask again.
    expect(input.enterFullscreen()).toBe(true);
    expect(dom.fullscreenRequests).toBe(1);

    dom.completeFullscreen();
    await dom.flush();
    // Reported: no longer waiting, but the browser may still be rearranging things for a moment.
    expect([input.isAwaitingFullscreen, input.isSwitchingToFullscreen]).toEqual([false, true]);
    dom.now += 301;
    expect(input.isSwitchingToFullscreen).toBe(false);
    // Inside fullscreen there is nothing to ask for.
    expect(input.enterFullscreen()).toBe(false);
    expect(dom.fullscreenRequests).toBe(1);

    dom.leaveFullscreen();
    expect(input.isSwitchingToFullscreen).toBe(false);
  });

  it('a refused, failed or unanswered fullscreen request stops counting as a switch', async () => {
    dom.document.fullscreenEnabled = true;
    dom.fullscreenMode = 'manual';
    input.enterFullscreen();
    dom.refuseFullscreen();
    await dom.flush();
    expect(input.isSwitchingToFullscreen).toBe(false);

    // Old browsers return no promise: the error event alone ends the wait.
    dom.fullscreenMode = 'legacy';
    expect(input.enterFullscreen()).toBe(true);
    expect(input.isAwaitingFullscreen).toBe(true);
    dom.document.dispatchEvent(new Event('fullscreenerror'));
    expect(input.isAwaitingFullscreen).toBe(false);

    // Never answered at all: the wait ends by itself, and the next click may ask again.
    expect(input.enterFullscreen()).toBe(true);
    dom.now += 3001;
    expect(input.isSwitchingToFullscreen).toBe(false);
    expect(input.enterFullscreen()).toBe(true);
    expect(dom.fullscreenRequests).toBe(4);
  });

  it('locks the keyboard only while playing in fullscreen', async () => {
    input.setGameplayActive(true);
    expect(dom.keyboardLockCalls.length).toBe(0);
    dom.document.fullscreenElement = {};
    dom.document.dispatchEvent(new Event('fullscreenchange'));
    await dom.flush();
    expect(dom.keyboardLockCalls.length).toBe(1);
    expect(dom.keyboardLockCalls[0]).toContain('Escape');
    expect(dom.keyboardLockCalls[0]).toContain('KeyW');
    // Alt+Tab must keep working: Tab is never locked.
    expect(dom.keyboardLockCalls[0]).not.toContain('Tab');
    const unlocksBefore = dom.keyboardUnlockCalls;
    input.setGameplayActive(false);
    expect(dom.keyboardUnlockCalls).toBe(unlocksBefore + 1);
  });

  it('guards page unload only during a run outside fullscreen', () => {
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      dom.window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);
    input.setRunInProgress(true);
    expect(unload()).toBe(true);
    dom.document.fullscreenElement = {};
    expect(unload()).toBe(false);
    dom.document.fullscreenElement = null;
    // A page the user never interacted with cannot show the prompt: do not ask for it.
    const nav = globalThis.navigator as unknown as { userActivation?: { hasBeenActive: boolean } };
    nav.userActivation = { hasBeenActive: false };
    expect(unload()).toBe(false);
    nav.userActivation = { hasBeenActive: true };
    expect(unload()).toBe(true);
    input.setRunInProgress(false);
    expect(unload()).toBe(false);
  });
});

describe('GameState', () => {
  it('guards transitions and notifies listeners', () => {
    const machine = new GameStateMachine();
    const seen: string[] = [];
    const off = machine.onChange((next, previous) => seen.push(`${previous}>${next}`));
    expect(machine.transition('paused')).toBe(false);
    expect(machine.transition('finished')).toBe(false);
    expect(machine.transition('menu')).toBe(false);
    expect(machine.transition('playing')).toBe(true);
    expect(machine.transition('playing')).toBe(false);
    expect(machine.transition('menu')).toBe(false);
    expect(machine.transition('paused')).toBe(true);
    expect(machine.transition('finished')).toBe(false);
    expect(machine.transition('playing')).toBe(true);
    expect(machine.transition('finished')).toBe(true);
    expect(machine.transition('menu')).toBe(true);
    off();
    machine.transition('playing');
    expect(seen).toEqual(['menu>playing', 'playing>paused', 'paused>playing', 'playing>finished', 'finished>menu']);
    expect(machine.current).toBe('playing');
  });

  it('times a run in exact ticks from the first input', () => {
    const stats = new RunStats(1 / 120);
    stats.tick(true);
    expect(stats.time).toBe(0);
    stats.reset();
    for (let i = 0; i < 50; i++) stats.tick(false);
    expect(stats.time).toBe(0);
    expect(stats.timerRunning).toBe(false);
    stats.tick(true);
    expect(stats.timerRunning).toBe(true);
    for (let i = 0; i < 119; i++) stats.tick(false);
    expect(stats.time).toBe(1);
    const split = stats.addSplit('a', 'Alpha');
    expect(split.time).toBe(1);
    stats.addRespawn();
    stats.stop();
    stats.tick(true);
    expect(stats.time).toBe(1);
    expect(stats.respawns).toBe(1);
    stats.reset();
    expect(stats.splits.length).toBe(0);
    expect(stats.respawns).toBe(0);
    expect(stats.time).toBe(0);
  });

  it('stores best splits and formats deltas', () => {
    installFakeDom();
    expect(loadBestSplits().size).toBe(0);
    saveBestSplits(new Map([['a', 12.5], ['b', 30]]));
    expect([...loadBestSplits()]).toEqual([['a', 12.5], ['b', 30]]);
    (globalThis.localStorage as Storage).setItem('updraft.bestSplits.v1', '{"a":"x","b":-1,"c":4,"d":null}');
    expect([...loadBestSplits()]).toEqual([['c', 4]]);
    (globalThis.localStorage as Storage).setItem('updraft.bestSplits.v1', 'not json');
    expect(loadBestSplits().size).toBe(0);
    (globalThis.localStorage as Storage).setItem('updraft.bestSplits.v1', '[1,2]');
    expect(loadBestSplits().size).toBe(0);
    expect(formatSplitDelta(20.58, 21.4)).toBe('-0.82');
    expect(formatSplitDelta(22.77, 21.4)).toBe('+1.37');
    expect(formatSplitDelta(21.4, 21.4)).toBe('+0.00');
    // Differences are taken between the displayed (cut off) hundredths: 0:21.40 against 0:21.40.
    expect(formatSplitDelta(21.409, 21.4)).toBe('+0.00');
    expect(formatSplitDelta(21.4, 21.409)).toBe('+0.00');
    expect(formatSplitDelta(21.399, 21.4)).toBe('-0.01');
    expect(formatSplitDelta(95, 21.4)).toBe('+73.60');
    // Exact hundredths never print one low (83.47 * 100 is 8346.999...).
    expect(formatSplitDelta(83.47, 83.46)).toBe('+0.01');
  });
});

describe('Settings and records', () => {
  const store = (): Storage => globalThis.localStorage as Storage;

  beforeEach(() => {
    installFakeDom();
  });

  it('formats times in whole hundredths, cut off and never rounded up', () => {
    expect(formatTime(0)).toBe('0:00.00');
    expect(formatTime(7.2416)).toBe('0:07.24');
    expect(formatTime(59.999)).toBe('0:59.99');
    expect(formatTime(60)).toBe('1:00.00');
    expect(formatTime(83.47)).toBe('1:23.47');
    expect(formatTime(725.5)).toBe('12:05.50');
    expect(formatTime(-3)).toBe('0:00.00');
  });

  it('saves settings and restores them', () => {
    const first = new Settings();
    expect(first.values).toEqual(DEFAULT_SETTINGS);
    const seen: number[] = [];
    const off = first.onChange((values) => seen.push(values.sensitivity));
    first.set({ sensitivity: 1.75, reduceMotion: true, volume: 0.25, fullscreen: false });
    off();
    first.set({ volume: 0.3 });
    expect(seen).toEqual([1.75]);
    expect(new Settings().values).toEqual({ sensitivity: 1.75, reduceMotion: true, volume: 0.3, fullscreen: false });
  });

  it('clamps out-of-range values', () => {
    const settings = new Settings();
    settings.set({ sensitivity: 99, volume: -4 });
    expect(settings.values.sensitivity).toBe(3);
    expect(settings.values.volume).toBe(0);
    settings.set({ sensitivity: 0, volume: 7 });
    expect(settings.values.sensitivity).toBe(0.2);
    expect(settings.values.volume).toBe(1);
  });

  it('takes the default for every stored field that is missing or of the wrong type', () => {
    // A null volume must not mute the game, and the text "false" is not a switch that is on.
    store().setItem(
      'updraft.settings.v1',
      '{"sensitivity":"fast","volume":null,"reduceMotion":"false","fullscreen":0,"extra":[1,2]}',
    );
    expect(new Settings().values).toEqual(DEFAULT_SETTINGS);
    store().setItem('updraft.settings.v1', '{"sensitivity":2.5,"volume":"loud"}');
    expect(new Settings().values).toEqual({ ...DEFAULT_SETTINGS, sensitivity: 2.5 });
    for (const garbage of ['{{{', 'null', '7', '"text"', '[0.5, true]', '']) {
      store().setItem('updraft.settings.v1', garbage);
      expect(new Settings().values, garbage).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('keeps the best time and ignores stored garbage', () => {
    const settings = new Settings();
    expect(settings.getBestTime()).toBe(null);
    expect(settings.submitTime(60.5)).toBe(true);
    expect(settings.submitTime(60.5)).toBe(false);
    expect(settings.submitTime(72)).toBe(false);
    expect(settings.submitTime(58.25)).toBe(true);
    expect(new Settings().getBestTime()).toBe(58.25);
    for (const garbage of ['soon', '', '   ', '-12', '0', 'NaN', 'Infinity', '{"t":1}']) {
      store().setItem('updraft.bestTime.v1', garbage);
      expect(new Settings().getBestTime(), garbage).toBe(null);
    }
    // A faster time set elsewhere (another tab) is picked up.
    store().setItem('updraft.bestTime.v1', '41.5');
    expect(settings.getBestTime()).toBe(41.5);
  });

  it('still compares runs within a session when storage is unavailable', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('The operation is insecure.');
      },
    });
    const settings = new Settings();
    expect(settings.values).toEqual(DEFAULT_SETTINGS);
    settings.set({ volume: 0.4 });
    expect(settings.values.volume).toBe(0.4);
    expect(settings.getBestTime()).toBe(null);
    expect(settings.submitTime(57.2)).toBe(true);
    expect(settings.getBestTime()).toBe(57.2);
    // A slower run is not a "first completed run" a second time.
    expect(settings.submitTime(61)).toBe(false);
    expect(settings.submitTime(53.2)).toBe(true);
    expect(settings.getBestTime()).toBe(53.2);
    expect(loadBestSplits().size).toBe(0);
    expect(() => saveBestSplits(new Map([['a', 1]]))).not.toThrow();
  });
});
