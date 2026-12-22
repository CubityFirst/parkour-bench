import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RunSession } from '../src/game/RunSession.ts';
import { GameState } from '../src/game/GameState.ts';
import { formatTime } from '../src/game/Settings.ts';
import { emptyInput } from '../src/input/InputFrame.ts';
import { createLevel } from '../src/world/Level.ts';
import { playRoute, ROUTE, DT } from './bot.ts';

test('the clock waits for the first movement', () => {
  const session = new RunSession(createLevel());
  for (let i = 0; i < 240; i++) session.step(emptyInput(), 0, DT);
  assert.equal(session.time, 0);
  session.step({ ...emptyInput(), moveForward: 1 }, 0, DT);
  assert.ok(session.time > 0);
});

test('finishing records splits for every section and a best time', () => {
  const session = new RunSession(createLevel());
  session.best = 1000;
  const result = playRoute(ROUTE, session);
  const finish = result.events.find((e) => e.type === 'finish');
  assert.ok(finish && finish.type === 'finish');
  assert.equal(finish.isNewBest, true);
  assert.equal(finish.best, 1000);
  assert.equal(session.best, finish.time);
  const splits = session.splits.filter((t) => t !== undefined);
  assert.equal(splits.length, 5);
  assert.deepEqual([...splits].sort((a, b) => a - b), splits);
  // Nothing moves once the run is over.
  const time = session.time;
  session.step({ ...emptyInput(), moveForward: 1 }, 0, DT);
  assert.equal(session.time, time);

  session.restart();
  assert.equal(session.time, 0);
  assert.equal(session.finished, false);
  assert.equal(session.checkpoints.index, 0);
});

test('screen transitions follow the flow of play', () => {
  const state = new GameState();
  assert.equal(state.to('paused'), false);
  assert.equal(state.to('playing'), true);
  assert.equal(state.to('paused'), true);
  assert.equal(state.to('finished'), false);
  assert.equal(state.to('playing'), true);
  assert.equal(state.to('finished'), true);
  assert.equal(state.to('menu'), true);
});

test('times are shown as minutes, seconds and hundredths', () => {
  assert.equal(formatTime(0), '00:00.00');
  assert.equal(formatTime(65.239), '01:05.23');
  assert.equal(formatTime(600), '10:00.00');
});
