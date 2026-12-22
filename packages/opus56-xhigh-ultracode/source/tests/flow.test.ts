import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutoQuality } from '../src/game/AutoQuality';
import { HintGuide } from '../src/game/HintGuide';
import { MouseCapture } from '../src/game/MouseCapture';
import type { Obstacle } from '../src/player/ParkourSystem';
import type { PlayerController, PlayerStateName } from '../src/player/PlayerController';
import type { Quality } from '../src/render/Stage';

describe('capturing the mouse', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** A browser that refuses the lock for the given time, like Chrome does after Esc. */
  function browser(refusesFor: number) {
    const start = Date.now();
    const events = { onWaiting: vi.fn(), onFailed: vi.fn() };
    const pointer = {
      lock: vi.fn(async () => {
        // Even a granted lock takes a moment.
        await new Promise((resolve) => setTimeout(resolve, 10));
        return Date.now() - start >= refusesFor;
      }),
      unlock: vi.fn(),
    };
    return { events, pointer, mouse: new MouseCapture(pointer, events) };
  }

  it('waits until the browser allows it', async () => {
    const { mouse, events } = browser(1200);
    const resume = vi.fn();
    void mouse.request(resume);
    await vi.advanceTimersByTimeAsync(1000);
    expect(resume).not.toHaveBeenCalled();
    expect(events.onWaiting).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('gives up after a while and can be asked again', async () => {
    const { mouse, events } = browser(3000);
    const resume = vi.fn();
    void mouse.request(resume);
    await vi.advanceTimersByTimeAsync(3000);
    expect(events.onFailed).toHaveBeenCalledOnce();
    expect(resume).not.toHaveBeenCalled();
    void mouse.request(resume);
    await vi.advanceTimersByTimeAsync(100);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('only does what was asked for last', async () => {
    const { mouse } = browser(800);
    const [resume, restart] = [vi.fn(), vi.fn()];
    void mouse.request(resume);
    await vi.advanceTimersByTimeAsync(300);
    void mouse.request(restart);
    await vi.advanceTimersByTimeAsync(2000);
    expect(resume).not.toHaveBeenCalled();
    expect(restart).toHaveBeenCalledOnce();
  });

  it('does nothing after being cancelled, and gives a late lock back', async () => {
    const { mouse, pointer } = browser(0);
    const resume = vi.fn();
    void mouse.request(resume);
    mouse.cancel();
    await vi.advanceTimersByTimeAsync(2000);
    expect(resume).not.toHaveBeenCalled();
    expect(pointer.unlock).toHaveBeenCalledOnce();
  });
});

describe('automatic quality', () => {
  /** Feeds frames whose length depends on the quality; returns every quality that was used. */
  function play(frameTime: (quality: Quality) => number, seconds = 30): Quality[] {
    const auto = new AutoQuality();
    const used: Quality[] = ['high'];
    for (let t = 0; t < seconds; ) {
      const dt = frameTime(used[used.length - 1]);
      t += dt;
      const next = auto.update(dt, used[used.length - 1]);
      if (next) used.push(next);
    }
    return used;
  }

  it('leaves a fast machine alone, also with a few long frames', () => {
    expect(play(() => 1 / 60)).toEqual(['high']);
    let n = 0;
    expect(play(() => (n++ % 60 === 0 ? 0.12 : 1 / 60))).toEqual(['high']);
  });

  it('steps down until the frame rate is right', () => {
    expect(play((q) => ({ high: 0.032, medium: 0.018, low: 0.012 })[q])).toEqual(['high', 'medium']);
    expect(play((q) => ({ high: 0.05, medium: 0.033, low: 0.018 })[q])).toEqual(['high', 'medium', 'low']);
    expect(play((q) => ({ high: 0.6, medium: 0.4, low: 0.1 })[q])).toEqual(['high', 'medium', 'low']);
  });

  it('returns to the good picture if the frame rate is capped by something else', () => {
    expect(play(() => 1 / 30, 120)).toEqual(['high', 'medium', 'low', 'high']);
  });

  it('stays low once that has helped, also when a later part of the course is slow again', () => {
    let time = 0;
    const slowLater = (q: Quality): number => {
      const dt = q === 'high' ? 0.024 : q === 'medium' ? 0.023 : time < 60 ? 0.017 : 0.022;
      time += dt;
      return dt;
    };
    expect(play(slowLater, 200)).toEqual(['high', 'medium', 'low']);
  });
});

describe('key hints', () => {
  const runner = (state: PlayerStateName, speed: number, obstacle: Obstacle | null = null): PlayerController =>
    ({ state, speed, obstacleAhead: () => obstacle }) as unknown as PlayerController;
  const jump = { keys: ['Space'], text: 'Jump' };
  const slide = { keys: ['C'], text: 'Slide' };

  function after(guide: HintGuide, seconds: number, player: PlayerController, place: typeof jump | null): string | null {
    let text: string | null = null;
    for (let t = 0; t < seconds; t += 0.05) text = guide.update(0.05, player, true, place)?.text ?? null;
    return text;
  }

  it('keeps a hint long enough to read it, unless the next one is due', () => {
    const guide = new HintGuide();
    const running = runner('ground', 9);
    expect(after(guide, 0.3, running, jump)).toBe('Jump');
    expect(after(guide, 1.5, running, null)).toBe('Jump');
    expect(after(guide, 1, running, null)).toBe(null);
    after(guide, 0.3, running, jump);
    expect(after(guide, 0.1, running, slide)).toBe('Slide');
  });

  it('keeps a hint for as long as the runner stays in its place', () => {
    expect(after(new HintGuide(), 10, runner('ground', 0), jump)).toBe('Jump');
  });

  it('helps a runner who is stuck, until he moves on', () => {
    const guide = new HintGuide();
    expect(after(guide, 0.3, runner('ground', 0, 'slide'), jump)).toBe('Jump');
    expect(after(guide, 0.5, runner('ground', 0, 'slide'), jump)).toBe('Slide under it');
    expect(after(guide, 0.3, runner('slide', 6), null)).not.toBe('Slide under it');
  });

  it('explains the wall jump during a wall run until it has been learned', () => {
    const guide = new HintGuide();
    expect(after(guide, 0.2, runner('wallRun', 9), null)).toBe('Jump off the wall');
    guide.handleEvent({ type: 'wallJump', side: 1 });
    guide.handleEvent({ type: 'wallJump', side: -1 });
    expect(after(guide, 0.2, runner('wallRun', 9), null)).toBe(null);
  });
});
