/**
 * The page's entry point (src/main.ts) with a stand-in game: which builds and URLs get the
 * `window.__updraft` automation surface, and that the game starts the same either way.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFakeDom, type FakeDom } from './support/fakeDom';

interface StandInGame {
  canvas: unknown;
  uiRoot: unknown;
  calls: string[];
}

const games = vi.hoisted(() => [] as StandInGame[]);

vi.mock('../../src/game/Game', () => ({
  Game: class implements StandInGame {
    calls: string[] = [];
    hasRendered = false;
    constructor(
      public canvas: unknown,
      public uiRoot: unknown,
    ) {
      games.push(this);
    }
    prewarm() {
      this.calls.push('prewarm');
    }
    start() {
      this.calls.push('start');
    }
    dispose() {
      this.calls.push('dispose');
    }
  },
}));

vi.mock('../../src/styles/main.css', () => ({}));

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

/** Loads the entry module afresh, as a page of the given build opened with the given query string. */
async function openPage(developmentBuild: boolean, query: string): Promise<FakeDom> {
  const dom = installFakeDom();
  (dom.window.location as Any).search = query;
  (dom.document as Any).querySelector = (selector: string) => ({ selector });
  games.length = 0;
  vi.stubEnv('DEV', developmentBuild);
  vi.resetModules();
  await import('../../src/main');
  return dom;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('entry point', () => {
  it('a production page has no automation surface, and the game starts all the same', async () => {
    const dom = await openPage(false, '');
    expect('__updraft' in dom.window).toBe(false);
    expect(games.length).toBe(1);
    expect(games[0].canvas).toEqual({ selector: '#game-canvas' });
    expect(games[0].uiRoot).toEqual({ selector: '#ui-root' });
    expect(games[0].calls).toEqual(['prewarm', 'start']);
  });

  it('a production page opened with ?debug gets it, attached to the game', async () => {
    const dom = await openPage(false, '?debug');
    const api = (dom.window as Any).__updraft;
    expect(api).toBeDefined();
    expect(api.game).toBe(games[0]);
    expect(api.errors).toEqual([]);
    expect(games[0].calls).toEqual(['prewarm', 'start']);
  });

  it('an unrelated query string does not switch it on', async () => {
    const dom = await openPage(false, '?utm_source=debug&debugger=1');
    expect('__updraft' in dom.window).toBe(false);
  });

  it('a development page always has it', async () => {
    const dom = await openPage(true, '');
    expect((dom.window as Any).__updraft?.game).toBe(games[0]);
  });
});
