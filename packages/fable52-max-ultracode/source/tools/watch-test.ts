/**
 * Tests of the frame-rate watch (src/game/FrameRateWatch.ts), which decides when the graphics
 * quality steps down by itself.
 *
 *   npm test        runs these first, then the mechanics tests
 *
 * The watch is arithmetic on frame times, so a "machine" here is a function from the quality in
 * use to the length of the next frame. Each test feeds frames the way the game does (only while
 * the automatic quality is on, with every step applied and reported back) and looks at the
 * changes of quality that come out. The process exits with code 1 if anything fails.
 */
import type { QualityLevel } from '../src/core/Settings';
import { FrameRateWatch } from '../src/game/FrameRateWatch';

/** Node process handle, typed locally so the project needs no Node type package. */
const nodeProcess = (globalThis as unknown as { process: { exit(code: number): never } }).process;

interface Change {
  /** Seconds since the machine was switched on. */
  at: number;
  quality: QualityLevel;
  over: boolean;
}

/** The game's side of the watch: Game.watchFrameRate and its settings listener. */
class Machine {
  readonly watch = new FrameRateWatch();
  quality: QualityLevel = 'high';
  auto = true;
  time = 0;
  frames = 0;
  readonly changes: Change[] = [];

  frame(seconds: number): void {
    this.time += seconds;
    this.frames++;
    if (!this.auto) return;
    const step = this.watch.frame(seconds, this.quality);
    if (!step) return;
    this.quality = step.quality;
    this.watch.qualityChanged(true);
    if (step.over) this.auto = false;
    this.changes.push({ at: this.time, quality: step.quality, over: step.over });
  }

  /** Frames whose length `frameTime` gives, until `seconds` more have gone by. */
  run(seconds: number, frameTime: number | ((machine: Machine) => number)): this {
    const until = this.time + seconds;
    while (this.time < until) this.frame(typeof frameTime === 'number' ? frameTime : frameTime(this));
    return this;
  }

  /** The player picks a quality in the menu: the game switches the automatic quality off. */
  pick(quality: QualityLevel): void {
    this.quality = quality;
    this.watch.qualityChanged(false);
    this.auto = false;
  }

  get summary(): string {
    return this.changes.map((change) => `${change.quality}${change.over ? ' (over)' : ''} at ${change.at.toFixed(1)} s`).join(', ') || 'no change';
  }
}

const HZ60 = 1 / 60;
const HZ30 = 1 / 30;

let passed = 0;
let failed = 0;

function test(name: string, body: (expect: (condition: boolean, failure: string) => void, note: (text: string) => void) => void): void {
  const failures: string[] = [];
  const notes: string[] = [];
  try {
    body(
      (condition, failure) => {
        if (!condition && failures.length < 6) failures.push(failure);
      },
      (text) => notes.push(text),
    );
  } catch (error) {
    failures.push(`threw ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
  }
  if (failures.length === 0) passed++;
  else failed++;
  console.log(`${failures.length === 0 ? 'PASS' : 'FAIL'}  ${name}${notes.length ? `: ${notes.join('; ')}` : ''}`);
  for (const failure of failures) console.log(`        - ${failure}`);
}

/** The qualities a machine went through, in order. */
function path(machine: Machine): string {
  return machine.changes.map((change) => change.quality + (change.over ? '!' : '')).join(' ');
}

test('W1 a machine that holds the frame rate keeps the highest quality', (expect, note) => {
  // 40 frames a second exactly is the bar itself: a frame has to be longer than that to be slow.
  const rates = [240, 144, 120, 75, 60, 48, 41, 40];
  for (const rate of rates) {
    const machine = new Machine().run(180, 1 / rate);
    expect(machine.changes.length === 0, `${rate} frames a second: ${machine.summary}`);
  }
  const justUnder = new Machine().run(60, 1 / 39.9);
  expect(path(justUnder).startsWith('medium'), `39.9 frames a second: ${justUnder.summary}`);
  note(`${rates.join(', ')} frames a second for three minutes each: no change; 39.9: ${justUnder.summary.split(',')[0]}`);
});

test('W2 a machine that is too slow steps down, and where the lowest quality is fast it stays there', (expect, note) => {
  const slowAbove = (floor: QualityLevel) => (machine: Machine) => {
    if (floor === 'medium') return machine.quality === 'high' ? HZ30 : HZ60;
    return machine.quality === 'low' ? HZ60 : HZ30;
  };
  const toMedium = new Machine().run(120, slowAbove('medium'));
  expect(path(toMedium) === 'medium' && toMedium.auto, `slow at high only: ${toMedium.summary}`);
  const toLow = new Machine().run(120, slowAbove('low'));
  expect(path(toLow) === 'medium low' && toLow.auto, `slow at high and medium: ${toLow.summary}`);
  for (const change of [...toMedium.changes, ...toLow.changes]) {
    expect(change.at > 7.5 && change.at < 17.5, `a step at ${change.at.toFixed(2)} s`);
  }
  // Slow again later at the quality that stood: the watch goes on from there.
  const later = new Machine().run(60, slowAbove('medium')).run(60, slowAbove('low'));
  expect(path(later) === 'medium low' && later.auto && later.changes[1]!.at > 67.5, `slow at high, fast at medium for a minute, then slow there too: ${later.summary}`);
  note(`slow at high only: ${toMedium.summary}; slow at high and medium: ${toLow.summary}`);
});

test('W3 frames that are slow whatever the quality: down twice, then the quality is given back and the watch is over', (expect, note) => {
  const notes: string[] = [];
  for (const [label, frame] of [
    ['a 30 Hz screen', () => HZ30],
    ['every other frame slow (5 and 40 ms)', (machine: Machine) => (machine.frames % 2 ? 0.04 : 0.005)],
    ['12 frames a second', () => 1 / 12],
    ['3 frames a second', () => 1 / 3],
  ] as Array<[string, (machine: Machine) => number]>) {
    const machine = new Machine().run(240, frame);
    expect(path(machine) === 'medium low high!' && !machine.auto && machine.quality === 'high', `${label}: ${machine.summary}`);
    notes.push(`${label}: ${machine.summary}`);
  }
  note(notes.join('; '));
});

test('W4 the lowest quality is kept where it made the frames shorter, although they are still slow', (expect, note) => {
  // 30 frames a second down to medium; at low a frame is 20 % shorter (still under 40 a second) or only 10 %.
  const helped = new Machine().run(240, (machine) => (machine.quality === 'low' ? HZ30 * 0.8 : HZ30));
  expect(path(helped) === 'medium low' && helped.auto && helped.quality === 'low', `20 % shorter at low: ${helped.summary}`);
  const hardly = new Machine().run(240, (machine) => (machine.quality === 'low' ? HZ30 * 0.9 : HZ30));
  expect(path(hardly) === 'medium low high!' && !hardly.auto, `10 % shorter at low: ${hardly.summary}`);
  // The step it is judged against is the first one, also when medium was a little faster than high.
  // (Against medium, 42 ms after 45 would be no help: 7 % shorter. Against high it is 16 %.)
  const stairs = new Machine().run(240, (machine) => (machine.quality === 'high' ? 0.05 : machine.quality === 'medium' ? 0.045 : 0.042));
  expect(path(stairs) === 'medium low' && stairs.auto, `50, 45 and 42 ms: ${stairs.summary}`);
  note(`20 % shorter at low: kept; 10 % shorter: ${hardly.summary}`);
});

test('W5 one slow spell, wherever it begins: none shorter than 6.5 s costs a level, every one of 9.5 s does', (expect, note) => {
  let shortestStep = Infinity;
  let longestKept = 0;
  let cases = 0;
  for (const fast of [1 / 240, 1 / 144, HZ60, 1 / 41]) {
    for (const slow of [1 / 39.5, HZ30, 1 / 20, 0.1, 0.2]) {
      const fewest = Math.floor(4.5 / slow);
      const most = Math.ceil(10.5 / slow);
      // The samples are 30 frames long, so 30 starting points cover every way a spell can fall across them.
      for (let offset = 0; offset < 30; offset++) {
        for (let frames = fewest; frames <= most; frames++) {
          const machine = new Machine();
          for (let i = 0; i < 12 + 60 + offset; i++) machine.frame(fast);
          for (let i = 0; i < frames; i++) machine.frame(slow);
          machine.run(3, fast);
          const spell = frames * slow;
          cases++;
          if (machine.changes.length > 0) shortestStep = Math.min(shortestStep, spell);
          else longestKept = Math.max(longestKept, spell);
          if (machine.changes.length > 1) expect(false, `a spell of ${spell.toFixed(2)} s gave ${machine.summary}`);
        }
      }
    }
  }
  expect(shortestStep >= 6.5, `a spell of ${shortestStep.toFixed(2)} s cost a level`);
  expect(longestKept < 9.5, `a spell of ${longestKept.toFixed(2)} s cost nothing`);
  note(`${cases} spells of 4.5 to 10.5 s (frames of 25 to 200 ms among frames of 4 to 24 ms): the shortest that cost a level lasted ${shortestStep.toFixed(2)} s, the longest that cost nothing ${longestKept.toFixed(2)} s`);
});

test('W6 hitches are left out: they neither cost a level nor hide a slow machine', (expect, note) => {
  const hitchEvery = (frames: number, hitch: number, otherwise: number) => (machine: Machine) => (machine.frames % frames === frames - 1 ? hitch : otherwise);
  for (const hitch of [0.25, 0.3, 0.6, 0.99]) {
    for (const every of [20, 45, 90, 200]) {
      const healthy = new Machine().run(180, hitchEvery(every, hitch, HZ60));
      expect(healthy.changes.length === 0, `60 frames a second with a hitch of ${hitch} s every ${every} frames: ${healthy.summary}`);
      // The hitches are not counted, but they take their time: so many seconds of them to a second of frames.
      const stretch = 1 + hitch / (every * HZ30);
      const slow = new Machine().run(12 * stretch, hitchEvery(every, hitch, HZ30));
      expect(slow.changes.length > 0 && slow.changes[0]!.quality === 'medium' && slow.changes[0]!.at < 10 * stretch, `30 frames a second with a hitch of ${hitch} s every ${every} frames: ${slow.summary}`);
    }
  }
  const lone = new Machine().run(30, HZ60);
  lone.frame(0.8);
  lone.run(30, HZ60);
  expect(lone.changes.length === 0, `one hitch of 0.8 s: ${lone.summary}`);
  const sample = new Machine().run(40, hitchEvery(90, 0.3, HZ30));
  note(`30 frames a second with a hitch of 0.3 s every 90 frames: ${sample.summary}`);
});

test('W7 a gap in the drawing drops what was counted before it, but not what the lowest quality is judged against', (expect, note) => {
  const around = (before: number, gap: number, after: number): Machine => {
    const machine = new Machine().run(5, HZ60).run(before, HZ30);
    machine.frame(gap);
    return machine.run(after, HZ30).run(20, HZ60);
  };
  for (const gap of [1, 2, 30, 3600]) {
    const split = around(6, gap, 6);
    expect(split.changes.length === 0, `6 slow seconds either side of a gap of ${gap} s: ${split.summary}`);
  }
  const hidden = around(4, 2, 1.5);
  expect(hidden.changes.length === 0, `4 slow seconds, a gap of 2 s, 1.5 slow seconds: ${hidden.summary}`);
  const whole = around(1, 2, 9);
  // 5 s fast, 1 s slow, the gap: the step is 12 frames of settling and eight samples after it.
  expect(path(whole) === 'medium' && Math.abs(whole.changes[0]!.at - (8 + 252 * HZ30)) < 0.05, `9 slow seconds after a gap: ${whole.summary}`);
  // Away in the middle of the judging at the lowest quality: the judgement is still made afterwards.
  const judged = new Machine();
  while (judged.quality !== 'low' && judged.time < 60) judged.frame(HZ30);
  judged.run(4, HZ30);
  judged.frame(120);
  judged.run(60, HZ30);
  expect(path(judged) === 'medium low high!' && !judged.auto, `a 30 Hz screen with two minutes away at low: ${judged.summary}`);
  // A row of gaps (a page drawn once a second or less) is not a machine the watch can judge.
  const crawl = new Machine().run(600, 1.2);
  expect(crawl.changes.length === 0, `a frame every 1.2 s: ${crawl.summary}`);
  note('6 slow seconds either side of a gap: no change; 9 slow seconds after it: one step');
});

test('W8 frames that are slow most of the time get there; slow spells with longer fast ones between them never do', (expect, note) => {
  const cycle = (slowSeconds: number, fastSeconds: number, seconds: number): Machine => {
    const machine = new Machine();
    while (machine.time < seconds) machine.run(slowSeconds, HZ30).run(fastSeconds, HZ60);
    return machine;
  };
  const mostly = cycle(5, 1, 60);
  // Fast time counts once against slow time: counted twice, this step would come a cycle later.
  expect(mostly.changes.length > 0 && Math.abs(mostly.changes[0]!.at - 10.4) < 0.3, `5 s slow, 1 s fast: ${mostly.summary}`);
  const twoThirds = cycle(2, 1, 120);
  expect(twoThirds.changes.length > 0, `2 s slow, 1 s fast: ${twoThirds.summary}`);
  for (const [slow, fast] of [[1, 2.5], [3, 5], [5, 10], [6, 7.5]] as Array<[number, number]>) {
    const spells = cycle(slow, fast, 1200);
    expect(spells.changes.length === 0, `${slow} s slow, ${fast} s fast for twenty minutes: ${spells.summary}`);
  }
  // A third of the frames slow is where a sample turns slow; a quarter of them never is.
  const quarter = new Machine().run(600, (machine) => (machine.frames % 4 === 0 ? 0.03 : 0.008));
  expect(quarter.changes.length === 0, `one frame in four at 30 ms: ${quarter.summary}`);
  note(`5 s slow and 1 s fast in turn: ${mostly.summary.split(',')[0]}; 2 s and 1 s: ${twoThirds.summary.split(',')[0]}; 6 s slow and 7.5 s fast: never`);
});

test('W9 a quality picked by hand is nobody\'s to judge', (expect, note) => {
  // Down to low by itself on a 30 Hz screen, then the player picks low: no giving back.
  const machine = new Machine();
  while (machine.quality !== 'low' && machine.time < 60) machine.frame(HZ30);
  machine.run(3, HZ30);
  machine.pick('low');
  machine.auto = true; // even if the automatic quality were switched on again
  machine.run(120, HZ30);
  expect(path(machine) === 'medium low' && machine.quality === 'low', `picked low in the middle of the judging: ${machine.summary}`);
  // Picked medium after one step: a later slow spell is judged against medium, not against high.
  const picked = new Machine();
  while (picked.quality !== 'medium' && picked.time < 60) picked.frame(HZ30);
  picked.pick('medium');
  picked.auto = true;
  picked.run(240, HZ30);
  expect(path(picked) === 'medium low medium!', `picked medium, then slow whatever the quality: ${picked.summary}`);
  note('after a pick the watch judges nothing it did before');
});

test('W10 the numbers of the rules: 12 frames of settling, samples of 30 frames, 7.5 s of slow time', (expect, note) => {
  // 30 frames a second: 12 frames, then eight samples of a second each; the same again after each change.
  const steady = new Machine().run(60, HZ30);
  const frames = steady.changes.map((change) => Math.round(change.at / HZ30));
  expect(frames.join() === '252,504,756', `30 frames a second: changes after ${frames.join(', ')} frames`);
  // Samples of 0.92 s: eight make 7.36 s, which is not enough, so the ninth is the step.
  const shorter = new Machine().run(20, 0.92 / 30);
  const at = Math.round(shorter.changes[0]!.at / (0.92 / 30));
  expect(at === 12 + 9 * 30, `frames of 30.7 ms: first change after ${at} frames`);
  // Slow frames only: a sample is over after a second, whatever the number of frames.
  const few = new Machine().run(20, 0.2);
  const atFew = Math.round(few.changes[0]!.at / 0.2);
  expect(atFew === 12 + 8 * 5, `frames of 200 ms: first change after ${atFew} frames`);
  note(`30 frames a second: changes after ${frames.join(', ')} frames; 30.7 ms: after ${at}; 200 ms: after ${atFew}`);
});

test('W11 a third of the frames slow is not yet a slow sample, and a hitch is not a frame', (expect, note) => {
  // Frames in step with the samples: the first `slow` frames of every 30 are 30 ms long, the rest 10 ms.
  // `extra` is one more frame put into the middle of every sample.
  const rhythm = (slow: number, extra = 0): Machine => {
    const machine = new Machine();
    for (let i = 0; i < 12; i++) machine.frame(0.01);
    for (let sample = 0; sample < 400; sample++) {
      for (let i = 0; i < 30; i++) {
        if (extra > 0 && i === 15) machine.frame(extra);
        machine.frame(i < slow ? 0.03 : 0.01);
      }
    }
    return machine;
  };
  const third = rhythm(10);
  expect(third.changes.length === 0, `10 slow frames in every 30: ${third.summary}`);
  const more = rhythm(11);
  expect(path(more).startsWith('medium'), `11 slow frames in every 30: ${more.summary}`);
  // One hitch in every sample besides: left out, so still a third. A frame just short of a hitch counts as slow.
  for (const hitch of [0.25, 0.5, 0.99]) {
    const hitched = rhythm(10, hitch);
    expect(hitched.changes.length === 0, `10 slow frames in every 30 and a hitch of ${hitch} s: ${hitched.summary}`);
  }
  const long = rhythm(10, 0.24);
  expect(path(long).startsWith('medium'), `10 slow frames in every 30 and a frame of 0.24 s: ${long.summary}`);
  note(`10 in 30: never; 11 in 30: ${more.summary.split(',')[0]}; 10 in 30 with a hitch: never; with a frame of 0.24 s: ${long.summary.split(',')[0]}`);
});

test('W12 what the lowest quality is judged against', (expect, note) => {
  // Fast for a while at medium: the stepping begins again there, and a give-back goes to medium.
  const again = new Machine().run(60, (machine) => (machine.quality === 'high' ? HZ30 : HZ60)).run(120, HZ30);
  expect(path(again) === 'medium low medium!' && again.changes[1]!.at > 67.5, `slow at high, a minute fast at medium, then slow whatever the quality: ${again.summary}`);
  // The frame time is that of all the slow time counted, not of its last second: 50 ms for seven
  // samples at low and 30 ms for the eighth is 46 ms, which is no help against 50 ms.
  const tail = new Machine();
  tail.run(120, (machine) => {
    if (machine.quality !== 'low') return 0.05;
    return machine.time < machine.changes[1]!.at + 7.6 ? 0.05 : 0.03;
  });
  expect(path(tail) === 'medium low high!', `50 ms, at low 30 ms in the last second only: ${tail.summary}`);
  note(`a minute fast at medium, then slow: ${again.summary}`);
});

test('W13 a frame time that is no time is ignored', (expect, note) => {
  for (const odd of [Number.NaN, -1, -1e-9, Number.NEGATIVE_INFINITY]) {
    // In the middle of slow frames it changes nothing: the step comes when it would have come.
    const slow = new Machine();
    for (let i = 0; i < 100; i++) slow.frame(HZ30);
    const before = slow.time;
    slow.frame(odd);
    slow.time = before;
    slow.run(30, HZ30);
    expect(path(slow).startsWith('medium low') && Math.abs(slow.changes[0]!.at - 252 * HZ30) < 0.05, `${odd} among slow frames: ${slow.summary}`);
    // Among fast frames it costs nothing, however many there are.
    const fast = new Machine();
    for (let i = 0; i < 6000; i++) {
      fast.frame(HZ60);
      if (i % 7 === 0) {
        const time = fast.time;
        fast.frame(odd);
        fast.time = time;
      }
    }
    expect(fast.changes.length === 0, `${odd} among fast frames: ${fast.summary}`);
  }
  // No frame at all between two frames (0 s) is a fast frame; an endless one is a gap.
  const zeros = new Machine().run(30, (machine) => (machine.frames % 2 ? 0 : HZ60));
  expect(zeros.changes.length === 0, `every other frame 0 s long: ${zeros.summary}`);
  const endless = new Machine().run(6, HZ30);
  endless.frame(Number.POSITIVE_INFINITY);
  endless.time = 6;
  endless.run(6, HZ30).run(20, HZ60);
  expect(endless.changes.length === 0, `an endless frame between two slow spells of 6 s: ${endless.summary}`);
  note('NaN, negative and endless frame times: nothing is counted wrongly');
});

console.log(`\n${passed} passed, ${failed} failed`);
nodeProcess.exit(failed > 0 ? 1 : 0);
