import { element } from './dom';

let nextId = 0;
const uniqueId = (prefix: string): string => `${prefix}-${nextId++}`;

export interface SliderOptions {
  label: string;
  note?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (value: number) => string;
  /** While dragging. */
  onInput: (value: number) => void;
  /** When the value has settled. */
  onCommit: () => void;
}

/** Label, ruler-like range input and the current value. */
export function sliderRow(options: SliderOptions): HTMLElement {
  const input = element('input', 'slider');
  const output = element('output', 'row-value');
  input.type = 'range';
  input.id = uniqueId('slider');
  input.min = String(options.min);
  input.max = String(options.max);
  input.step = String(options.step);
  input.value = String(options.value);
  output.htmlFor.add(input.id);

  const refresh = (): void => {
    const value = input.valueAsNumber;
    const text = options.format(value);
    output.textContent = text;
    input.setAttribute('aria-valuetext', text);
    input.style.setProperty('--fill', String((value - options.min) / (options.max - options.min)));
  };
  refresh();
  input.addEventListener('input', () => {
    refresh();
    options.onInput(input.valueAsNumber);
  });
  input.addEventListener('change', () => options.onCommit());

  const label = element('label', 'row-label', options.label);
  label.htmlFor = input.id;
  return row(label, options.note, input, output);
}

export interface ChoiceOptions<T> {
  label: string;
  note?: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}

/** A setting with a few named values, all visible at once (native radio buttons underneath). */
export function choiceRow<T>(options: ChoiceOptions<T>): HTMLElement {
  const name = uniqueId('choice');
  const group = element('div', 'choice');
  group.setAttribute('role', 'radiogroup');
  for (const option of options.options) {
    const input = element('input', 'visually-hidden');
    input.type = 'radio';
    input.name = name;
    input.checked = option.value === options.value;
    input.addEventListener('change', () => options.onChange(option.value));
    group.append(element('label', 'choice-option', input, element('span', '', option.label)));
  }
  const label = element('span', 'row-label', options.label);
  label.id = `${name}-label`;
  group.setAttribute('aria-labelledby', label.id);
  return row(label, options.note, group);
}

function row(label: HTMLElement, note: string | undefined, control: HTMLElement, value?: HTMLElement): HTMLElement {
  const node = element('div', 'row', label, control);
  if (value) node.append(value);
  if (note) {
    const text = element('p', 'row-note', note);
    text.id = uniqueId('note');
    control.setAttribute('aria-describedby', text.id);
    node.append(text);
  }
  return node;
}
