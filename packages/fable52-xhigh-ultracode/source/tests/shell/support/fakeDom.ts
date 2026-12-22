/**
 * Test scaffolding for the game shell: the handful of browser globals that Input.ts and
 * Game.ts touch, faked on top of Node's EventTarget. Not part of the game.
 */

export class FakeKeyboardEvent extends Event {
  code: string;
  repeat: boolean;
  ctrlKey: boolean;
  constructor(type: string, init: { code: string; repeat?: boolean; ctrlKey?: boolean }) {
    super(type, { cancelable: true, bubbles: true });
    this.code = init.code;
    this.repeat = init.repeat ?? false;
    this.ctrlKey = init.ctrlKey ?? false;
  }
}

export class FakeMouseEvent extends Event {
  movementX: number;
  movementY: number;
  constructor(type: string, init: { movementX?: number; movementY?: number } = {}) {
    super(type, { cancelable: true, bubbles: true });
    this.movementX = init.movementX ?? 0;
    this.movementY = init.movementY ?? 0;
  }
}

export type LockBehaviour =
  | 'grant' // promise resolves, pointerlockchange fires
  | 'reject' // promise rejects, pointerlockerror fires (Chrome)
  | 'rejectRawOnly' // the unadjustedMovement attempt rejects, the plain one is granted
  | 'legacyGrant' // returns undefined, pointerlockchange fires (old browsers)
  | 'legacyError' // returns undefined, pointerlockerror fires
  | 'throw' // throws synchronously
  | 'silent' // returns a promise that never settles, no event
  | 'grantSync' // the element is locked at once, pointerlockchange follows in a microtask (headless harness)
  | 'grantQuietly' // the promise resolves with the lock in place, but no event is fired
  | 'grantAndDrop'; // the promise resolves, but the lock is already gone again and no event is fired

export interface FakeDom {
  window: EventTarget & Record<string, unknown>;
  document: EventTarget & Record<string, unknown>;
  canvas: EventTarget & Record<string, unknown>;
  lockBehaviour: LockBehaviour;
  lockRequests: (PointerLockOptions | undefined)[];
  fullscreenRequests: number;
  /**
   * 'deny' rejects every request at once; 'manual' leaves it pending until completeFullscreen()
   * or refuseFullscreen(); 'legacy' does the same but returns no promise (old browsers).
   */
  fullscreenMode: 'deny' | 'manual' | 'legacy';
  /** Completes the pending fullscreen request: fullscreenElement is set and fullscreenchange fires. */
  completeFullscreen(): void;
  /** The browser makes the page fullscreen but has not reported it yet (the event follows with completeFullscreen()). */
  applyFullscreenSilently(): void;
  /** Refuses the pending fullscreen request: its promise rejects and fullscreenerror fires. */
  refuseFullscreen(): void;
  leaveFullscreen(): void;
  keyboardLockCalls: (readonly string[] | undefined)[];
  keyboardUnlockCalls: number;
  reloads: number;
  now: number;
  /** Simulates the browser releasing the lock (the user pressed Esc). */
  releaseLock(): void;
  key(type: 'keydown' | 'keyup', code: string, init?: { repeat?: boolean; ctrlKey?: boolean }): FakeKeyboardEvent;
  mouseMove(dx: number, dy: number): void;
  /** Runs the pending animation frame callback(s) with the fake clock advanced by `ms`. */
  frame(ms?: number): void;
  pendingFrames(): number;
  flush(): Promise<void>;
}

export function installFakeDom(): FakeDom {
  const windowTarget = new EventTarget() as EventTarget & Record<string, unknown>;
  const documentTarget = new EventTarget() as EventTarget & Record<string, unknown>;
  const canvas = new EventTarget() as EventTarget & Record<string, unknown>;
  let frameCallbacks = new Map<number, FrameRequestCallback>();
  let nextFrameId = 1;
  const pendingFullscreen: { resolve(): void; reject(reason: Error): void }[] = [];

  const dom: FakeDom = {
    window: windowTarget,
    document: documentTarget,
    canvas,
    lockBehaviour: 'grant',
    lockRequests: [],
    fullscreenRequests: 0,
    fullscreenMode: 'deny',
    completeFullscreen() {
      documentTarget.fullscreenElement = documentTarget.documentElement;
      documentTarget.dispatchEvent(new Event('fullscreenchange'));
      for (const request of pendingFullscreen.splice(0)) request.resolve();
    },
    applyFullscreenSilently() {
      documentTarget.fullscreenElement = documentTarget.documentElement;
    },
    refuseFullscreen() {
      documentTarget.dispatchEvent(new Event('fullscreenerror'));
      for (const request of pendingFullscreen.splice(0)) request.reject(new Error('fullscreen refused'));
    },
    leaveFullscreen() {
      documentTarget.fullscreenElement = null;
      documentTarget.dispatchEvent(new Event('fullscreenchange'));
    },
    keyboardLockCalls: [],
    keyboardUnlockCalls: 0,
    reloads: 0,
    now: 1000,
    releaseLock() {
      if (documentTarget.pointerLockElement === null) return;
      documentTarget.pointerLockElement = null;
      documentTarget.dispatchEvent(new Event('pointerlockchange'));
    },
    key(type, code, init = {}) {
      const event = new FakeKeyboardEvent(type, { code, ...init });
      windowTarget.dispatchEvent(event);
      return event;
    },
    mouseMove(dx, dy) {
      documentTarget.dispatchEvent(new FakeMouseEvent('mousemove', { movementX: dx, movementY: dy }));
    },
    frame(ms = 1000 / 60) {
      dom.now += ms;
      const callbacks = frameCallbacks;
      frameCallbacks = new Map();
      for (const callback of callbacks.values()) callback(dom.now);
    },
    pendingFrames: () => frameCallbacks.size,
    flush: async () => {
      for (let i = 0; i < 5; i++) await Promise.resolve();
    },
  };

  const grant = (): void => {
    documentTarget.pointerLockElement = canvas;
    documentTarget.dispatchEvent(new Event('pointerlockchange'));
  };
  const fail = (): void => {
    documentTarget.dispatchEvent(new Event('pointerlockerror'));
  };

  Object.assign(canvas, {
    clientWidth: 1280,
    clientHeight: 720,
    requestPointerLock(options?: PointerLockOptions) {
      dom.lockRequests.push(options);
      switch (dom.lockBehaviour) {
        case 'grant':
          queueMicrotask(grant);
          return Promise.resolve();
        case 'reject':
          queueMicrotask(fail);
          return Promise.reject(new Error('lock refused'));
        case 'rejectRawOnly':
          if (options?.unadjustedMovement) {
            queueMicrotask(fail);
            return Promise.reject(new Error('raw input unsupported'));
          }
          queueMicrotask(grant);
          return Promise.resolve();
        case 'legacyGrant':
          queueMicrotask(grant);
          return undefined;
        case 'legacyError':
          queueMicrotask(fail);
          return undefined;
        case 'throw':
          throw new Error('requestPointerLock exploded');
        case 'silent':
          return new Promise(() => {});
        case 'grantSync':
          documentTarget.pointerLockElement = canvas;
          queueMicrotask(() => documentTarget.dispatchEvent(new Event('pointerlockchange')));
          return Promise.resolve();
        case 'grantQuietly':
          return Promise.resolve().then(() => {
            documentTarget.pointerLockElement = canvas;
          });
        case 'grantAndDrop':
          return Promise.resolve();
      }
    },
  });

  Object.assign(documentTarget, {
    pointerLockElement: null,
    hidden: false,
    fullscreenEnabled: false,
    fullscreenElement: null,
    activeElement: null,
    body: {},
    documentElement: {
      requestFullscreen() {
        dom.fullscreenRequests++;
        if (dom.fullscreenMode === 'legacy') return undefined;
        if (dom.fullscreenMode === 'manual') {
          return new Promise<void>((resolve, reject) => pendingFullscreen.push({ resolve, reject }));
        }
        return Promise.reject(new Error('fullscreen denied'));
      },
    },
    exitPointerLock() {
      if (documentTarget.pointerLockElement === null) return;
      documentTarget.pointerLockElement = null;
      queueMicrotask(() => documentTarget.dispatchEvent(new Event('pointerlockchange')));
    },
    exitFullscreen: () => Promise.resolve(),
  });

  Object.assign(windowTarget, {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    location: {
      reload() {
        dom.reloads++;
      },
    },
  });

  const storage = new Map<string, string>();
  const globals: Record<string, unknown> = {
    window: windowTarget,
    document: documentTarget,
    HTMLElement: class {},
    navigator: {
      keyboard: {
        lock(codes?: readonly string[]) {
          dom.keyboardLockCalls.push(codes);
          return Promise.reject(new Error('keyboard lock denied'));
        },
        unlock() {
          dom.keyboardUnlockCalls++;
        },
      },
    },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    },
    performance: { now: () => dom.now },
    requestAnimationFrame(callback: FrameRequestCallback) {
      const id = nextFrameId++;
      frameCallbacks.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id: number) {
      frameCallbacks.delete(id);
    },
    ResizeObserver: class {
      observe(): void {}
      disconnect(): void {}
    },
  };
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
  return dom;
}
