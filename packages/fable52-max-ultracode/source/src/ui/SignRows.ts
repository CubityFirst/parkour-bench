/**
 * The rows a menu panel is made of. Each one is a strip of signage 56 px tall holding exactly one
 * real control: a button, a range input, a group of radio buttons or a checkbox. The style sheet
 * draws them in the vocabulary of "the strip" (a line with circles on it); the native control
 * underneath keeps pointer, keyboard and screen-reader behaviour honest.
 */
import { add, el, uniqueId } from './dom';

/** What the menu needs from a row to move between rows and operate them from the keyboard. */
export interface SignRow {
  readonly element: HTMLElement;
  /** The control that holds keyboard focus while this row is the selected one. */
  readonly focusTarget: HTMLElement;
  /** Enter / Space. Absent on rows that have nothing to press. */
  activate?(): void;
  /** Left / Right. Absent on rows without a value. */
  adjust?(direction: -1 | 1): void;
  /** Show the current value again after it changed somewhere else. Absent on plain actions. */
  sync?(): void;
}

// ---------------------------------------------------------------------------- action

export interface ActionRowOptions {
  label: string;
  /** Extra class names, e.g. `row-primary` for the main action of a screen. */
  variant?: string;
  /** Key name shown at the end of the row as a reminder of its shortcut. */
  keyHint?: string;
  onActivate(): void;
}

/** A row that does something when pressed. */
export function createActionRow(options: ActionRowOptions): SignRow {
  const button = el('button', options.variant ? `row row-action ${options.variant}` : 'row row-action');
  button.type = 'button';
  const glyph = el('span', 'row-glyph');
  glyph.setAttribute('aria-hidden', 'true');
  add(
    button,
    el('span', 'row-label', options.label),
    options.keyHint ? el('span', 'keycap', options.keyHint) : null,
    glyph,
  );
  // Pointer and keyboard both end up in `onActivate`, synchronously, so an action that needs the
  // user gesture (capturing the mouse) still has it.
  button.addEventListener('click', () => options.onActivate());
  return { element: button, focusTarget: button, activate: () => options.onActivate() };
}

// ---------------------------------------------------------------------------- slider

export interface SliderRowOptions {
  label: string;
  min: number;
  max: number;
  /** Granularity while dragging. */
  step: number;
  /** Distance covered by one press of Left or Right. */
  keyStep: number;
  read(): number;
  write(value: number): void;
  /** The readout beside the label, e.g. "1.00x". */
  format(value: number): string;
}

/** A value on a line: the strip with one stop that slides. */
export function createSliderRow(options: SliderRowOptions): SignRow {
  const { min, max, keyStep } = options;
  const id = uniqueId('slider');

  const caption = el('label', 'row-caption', options.label);
  caption.htmlFor = id;
  const readout = el('output', 'row-value');
  readout.setAttribute('for', id);

  const input = el('input', 'slider-input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(options.step);

  // The native input is invisible and covers the drawn line exactly, so dragging, clicking and
  // assistive technology all act on a real range control. It comes first so that the style sheet
  // can ring the drawn knob while the input holds keyboard focus.
  const slider = add(
    el('div', 'slider'),
    input,
    el('span', 'slider-line'),
    el('span', 'slider-fill'),
    el('span', 'slider-knob'),
  );
  const row = add(el('div', 'row row-setting row-slider'), add(el('div', 'row-head'), caption, readout), slider);

  const sync = (): void => {
    const value = options.read();
    const text = options.format(value);
    if (Number(input.value) !== value) input.value = String(value);
    if (readout.textContent !== text) {
      readout.textContent = text;
      input.setAttribute('aria-valuetext', text);
    }
    slider.style.setProperty('--t', ((value - min) / (max - min)).toFixed(4));
  };

  input.addEventListener('input', () => {
    options.write(Number(input.value));
    sync();
  });
  sync();

  return {
    element: row,
    focusTarget: input,
    adjust(direction) {
      // Step on the key grid, so a value left between two steps by the mouse lands on a round one.
      const stepped = Math.round((options.read() + direction * keyStep) / keyStep) * keyStep;
      options.write(Math.min(max, Math.max(min, Number(stepped.toFixed(4)))));
      sync();
    },
    sync,
  };
}

// ---------------------------------------------------------------------------- stepper

export interface StepperRowOptions<T extends string> {
  label: string;
  /** The stops on the line, in order. */
  stops: ReadonlyArray<{ value: T; label: string }>;
  read(): T;
  write(value: T): void;
}

/** A choice between a few named values: the strip with one stop per value. */
export function createStepperRow<T extends string>(options: StepperRowOptions<T>): SignRow {
  const captionId = uniqueId('stepper');
  const caption = el('span', 'row-caption', options.label);
  caption.id = captionId;

  const stepper = el('div', 'stepper');
  const inputs: HTMLInputElement[] = [];
  const row = add(el('div', 'row row-setting row-stepper'), add(el('div', 'row-head'), caption), stepper);
  row.setAttribute('role', 'radiogroup');
  row.setAttribute('aria-labelledby', captionId);

  const sync = (): void => {
    const value = options.read();
    for (const input of inputs) input.checked = input.value === value;
  };

  options.stops.forEach((stop, index) => {
    if (index > 0) stepper.appendChild(el('span', 'stepper-link'));
    const input = el('input', 'stepper-input');
    input.type = 'radio';
    input.name = captionId;
    input.value = stop.value;
    input.addEventListener('change', () => {
      if (input.checked) options.write(stop.value);
      sync();
    });
    inputs.push(input);
    stepper.appendChild(
      add(el('label', 'stepper-stop'), input, el('span', 'stepper-dot'), el('span', 'stepper-text', stop.label)),
    );
  });
  sync();

  const checkedInput = (): HTMLInputElement => inputs.find((input) => input.checked) ?? inputs[0]!;

  // A click on the line between two stops goes to the nearer one, as it would on a slider.
  stepper.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('.stepper-stop')) return;
    let nearest = 0;
    let nearestDistance = Infinity;
    inputs.forEach((input, index) => {
      const dot = input.nextElementSibling?.getBoundingClientRect();
      const distance = dot ? Math.abs(event.clientX - (dot.left + dot.right) / 2) : Infinity;
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    });
    options.write(options.stops[nearest]!.value);
    sync();
    checkedInput().focus({ preventScroll: true });
  });

  return {
    element: row,
    get focusTarget() {
      return checkedInput();
    },
    adjust(direction) {
      const hadFocus = row.contains(document.activeElement);
      const index = options.stops.findIndex((stop) => stop.value === options.read());
      // A stepper stops at its ends, like a lever, instead of wrapping around.
      const next = options.stops[Math.min(options.stops.length - 1, Math.max(0, index + direction))];
      if (next) options.write(next.value);
      sync();
      // Focus follows the selection, as it does when a radio group is driven natively.
      if (hadFocus) checkedInput().focus({ preventScroll: true });
    },
    sync,
  };
}

// ---------------------------------------------------------------------------- toggle

export interface ToggleRowOptions {
  label: string;
  read(): boolean;
  write(value: boolean): void;
}

/** An on / off value: the strip with two stops. */
export function createToggleRow(options: ToggleRowOptions): SignRow {
  const input = el('input', 'toggle-input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  const state = el('span', 'toggle-state');
  state.setAttribute('aria-hidden', 'true');
  const drawing = add(el('span', 'toggle'), el('span', 'toggle-line'), el('span', 'toggle-knob'));
  drawing.setAttribute('aria-hidden', 'true');
  // The whole row is the label, so a click anywhere on it flips the switch.
  const row = add(el('label', 'row row-toggle'), el('span', 'row-label', options.label), state, input, drawing);

  const sync = (): void => {
    const on = options.read();
    input.checked = on;
    const text = on ? 'On' : 'Off';
    if (state.textContent !== text) state.textContent = text;
  };

  const set = (on: boolean): void => {
    if (on !== options.read()) options.write(on);
    // Read back instead of assuming: a request such as fullscreen may be refused or arrive later.
    sync();
  };

  input.addEventListener('change', () => set(input.checked));
  sync();

  return {
    element: row,
    focusTarget: input,
    activate: () => set(!options.read()),
    adjust: (direction) => set(direction > 0),
    sync,
  };
}
