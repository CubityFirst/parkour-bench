import { element, line, uniqueId } from './dom';

/** One line of a menu screen, as wide as the sheet, with a single control in it. */
export interface Row {
  readonly element: HTMLElement;
  /** Gives the row's control keyboard focus. */
  focus(options?: FocusOptions): void;
  /** Enter or Space. */
  press?(): void;
  /** Left (-1) and right (1) arrow keys, for controls that do not already know what to do with them. */
  nudge?(direction: -1 | 1): void;
  /** Brings the control in line with the setting behind it. */
  sync?(): void;
  /** A sentence about the row, shown while it is active. */
  readonly help?: HTMLElement;
}

/** A row that does something when pressed. */
export function actionRow(label: string, run: () => void): Row {
  const button = element('button', 'row', line(label));
  button.type = 'button';
  button.addEventListener('click', run);
  return { element: button, focus: (options) => button.focus(options), press: () => button.click() };
}

/** What a settings row needs to know about the value it edits. */
interface Binding<T> {
  label: string;
  help: string;
  read(): T;
  write(value: T): void;
}

export interface SliderOptions extends Binding<number> {
  min: number;
  max: number;
  step: number;
  /** Text next to the slider. */
  show(value: number): string;
  /** The same for screen readers, with units. */
  speak(value: number): string;
}

export function sliderRow(options: SliderOptions): Row {
  const { min, max, step } = options;
  const help = helpLine(options.help);
  const label = element('label', 'line', options.label);
  const slider = element('input', 'slider');
  slider.id = label.htmlFor = uniqueId('setting');
  slider.type = 'range';
  slider.min = String(min);
  slider.max = String(max);
  slider.step = String(step);
  slider.setAttribute('aria-describedby', help.id);
  const readout = element('span', 'line row-value');
  readout.setAttribute('aria-hidden', 'true');
  slider.addEventListener('input', () => options.write(slider.valueAsNumber));
  return {
    element: element('div', 'row row--setting', label, slider, readout),
    help,
    focus: (focusing) => slider.focus(focusing),
    sync: () => {
      const value = options.read();
      slider.valueAsNumber = value;
      slider.style.setProperty('--fill', String((value - min) / (max - min)));
      slider.setAttribute('aria-valuetext', options.speak(value));
      readout.textContent = options.show(value);
    },
  };
}

export function switchRow(options: Binding<boolean>): Row {
  const help = helpLine(options.help);
  const [off, on] = [element('span', 'line option', 'Off'), element('span', 'line option', 'On')];
  const choices = element('span', 'options', off, on);
  choices.setAttribute('aria-hidden', 'true');
  const button = element('button', 'row row--setting', line(options.label), choices);
  button.type = 'button';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-describedby', help.id);
  button.addEventListener('click', ({ target }) => {
    // A click on one of the two words means that one. Anywhere else, and from the keyboard, it flips the switch.
    const value = target === on || (target !== off && !options.read());
    if (value !== options.read()) options.write(value);
  });
  return {
    element: button,
    help,
    focus: (focusing) => button.focus(focusing),
    press: () => button.click(),
    nudge: (direction) => {
      if (options.read() !== direction > 0) button.click();
    },
    sync: () => {
      const value = options.read();
      button.setAttribute('aria-checked', String(value));
      off.classList.toggle('is-chosen', !value);
      on.classList.toggle('is-chosen', value);
    },
  };
}

export interface ChoiceOptions<T extends string> extends Binding<T> {
  choices: readonly (readonly [value: T, label: string])[];
}

export function choiceRow<T extends string>(options: ChoiceOptions<T>): Row {
  const help = helpLine(options.help);
  const label = line(options.label);
  label.id = uniqueId('setting');
  const radios = options.choices.map(([value, name]) => {
    const radio = element('input', 'option-input');
    radio.type = 'radio';
    radio.name = label.id;
    radio.value = value;
    radio.setAttribute('aria-describedby', help.id);
    radio.addEventListener('change', () => options.write(value));
    return { value, radio, option: element('label', 'line option', radio, name) };
  });
  const current = (): number => Math.max(0, radios.findIndex(({ value }) => value === options.read()));
  const choose = (index: number): void => {
    const { radio } = radios[index]!;
    radio.focus();
    radio.click();
  };
  const group = element('div', 'row row--setting', label, element('span', 'options', ...radios.map(({ option }) => option)));
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', label.id);
  return {
    element: group,
    help,
    focus: (focusing) => radios[current()]!.radio.focus(focusing),
    press: () => choose((current() + 1) % radios.length),
    nudge: (direction) => {
      const next = current() + direction;
      if (next >= 0 && next < radios.length) choose(next);
    },
    sync: () => {
      const index = current();
      radios.forEach(({ radio, option }, i) => {
        radio.checked = i === index;
        option.classList.toggle('is-chosen', i === index);
      });
    },
  };
}

function helpLine(text: string): HTMLElement {
  const help = element('p', 'help', text);
  help.id = uniqueId('help');
  help.hidden = true;
  return help;
}
