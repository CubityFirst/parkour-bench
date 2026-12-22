import { idleIntent, type PlayerIntent } from '../src/player/PlayerState';
import { check, test } from './harness';

/** Just enough of a browser for the keyboard: things that events can be sent to. */
const page = Object.assign(new EventTarget(), { pointerLockElement: null as unknown });
const view = new EventTarget();
Object.assign(globalThis, { window: view, document: page });
const { Input } = await import('../src/input/Input');

function key(type: 'keydown' | 'keyup', code: string, repeat = false): boolean {
  const event = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
  view.dispatchEvent(event);
  return event.defaultPrevented;
}

const canvas = {} as HTMLElement;
let latest: InstanceType<typeof Input> | null = null;
function createInput(enabled = true): InstanceType<typeof Input> {
  // The one from the test before is still listening.
  if (latest) latest.enabled = false;
  latest = new Input(canvas);
  latest.enabled = enabled;
  return latest;
}

function sample(input: InstanceType<typeof Input>): PlayerIntent {
  const intent = idleIntent();
  input.sample(intent);
  return intent;
}

test('a key counts as pressed once and as held until it is let go', () => {
  const input = createInput();
  check(key('keydown', 'Space'), 'Space still scrolls the page');
  const first = sample(input);
  check(first.jumpPressed && first.jumpHeld, 'Space was not noticed');
  key('keydown', 'Space', true);
  const second = sample(input);
  check(!second.jumpPressed && second.jumpHeld, 'the key repeat of a held Space counts as a new press');
  key('keyup', 'Space');
  check(!sample(input).jumpHeld, 'Space is still held after letting go');
});

test('keys held through a pause go on working, keys let go during it do not', () => {
  const input = createInput();
  for (const code of ['ShiftLeft', 'KeyW', 'KeyD']) key('keydown', code);
  sample(input);
  input.enabled = false;
  key('keyup', 'KeyD');
  input.forgetPresses();
  input.enabled = true;
  const intent = sample(input);
  check(intent.forward === 1 && intent.sprint, 'W and Shift have to be pressed again');
  check(intent.strafe === 0, 'D is still held');
});

test('keys pressed in a menu move the runner once the game goes on, but trigger nothing', () => {
  const input = createInput(false);
  for (const code of ['KeyW', 'Space', 'ControlLeft', 'KeyE', 'KeyR']) {
    check(!key('keydown', code), `${code} is taken away from the menu`);
  }
  input.forgetPresses();
  input.enabled = true;
  const intent = sample(input);
  check(intent.forward === 1, 'W has to be pressed again');
  check(!intent.jumpPressed && !intent.slidePressed && !intent.usePressed && !input.take('restart'), 'something went off by itself');
});

test('losing the window lets go of everything', () => {
  const input = createInput();
  for (const code of ['KeyW', 'ShiftLeft', 'Space']) key('keydown', code);
  view.dispatchEvent(new Event('blur'));
  const intent = sample(input);
  check(intent.forward === 0 && !intent.sprint && !intent.jumpHeld && !intent.jumpPressed, 'keys are stuck');
});
