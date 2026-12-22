/** The player settings block used by the main menu and the pause screen. */
import type { Settings } from '../game/Settings.ts';
import { el } from './dom.ts';

export interface SettingsHooks {
  /** `settings` has already been mutated. */
  onChange(): void;
  onUiSound(kind: 'hover' | 'click'): void;
}

let nextId = 0;

function slider(
  label: string,
  range: { min: number; max: number; step: number },
  value: number,
  format: (value: number) => string,
  apply: (value: number) => void,
  hooks: SettingsHooks,
): HTMLElement {
  const id = `setting-${++nextId}`;
  const input = el('input', 'slider');
  input.type = 'range';
  input.id = id;
  input.min = String(range.min);
  input.max = String(range.max);
  input.step = String(range.step);
  input.value = String(value);

  const name = el('label', 'setting-name', label);
  name.htmlFor = id;
  const readout = el('output', 'setting-value');
  readout.htmlFor.add(id);

  const paint = (): void => {
    const current = input.valueAsNumber;
    input.style.setProperty('--fill', String((current - range.min) / (range.max - range.min)));
    readout.textContent = format(current);
    input.setAttribute('aria-valuetext', readout.textContent);
  };
  paint();

  input.addEventListener('input', () => {
    paint();
    apply(Math.round(input.valueAsNumber * 100) / 100);
    hooks.onChange();
  });
  input.addEventListener('change', () => hooks.onUiSound('hover'));
  return el('div', 'setting', name, input, readout);
}

function segmented<T extends string>(
  label: string,
  options: readonly { value: T; label: string }[],
  value: T,
  apply: (value: T) => void,
  hooks: SettingsHooks,
): HTMLElement {
  const name = `segmented-${++nextId}`;
  const group = el('div', 'segmented');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', label);
  for (const option of options) {
    const radio = el('input');
    radio.type = 'radio';
    radio.name = name;
    radio.value = option.value;
    radio.checked = option.value === value;
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      hooks.onUiSound('click');
      apply(option.value);
      hooks.onChange();
    });
    const segment = el('label', 'segment', radio, el('span', '', option.label));
    segment.addEventListener('pointerenter', () => hooks.onUiSound('hover'));
    group.append(segment);
  }
  return el('div', 'setting setting--choice', el('span', 'setting-name', label), group);
}

export function buildSettings(settings: Settings, hooks: SettingsHooks): HTMLElement {
  const percent = (value: number): string => `${Math.round(value * 100)}%`;
  return el(
    'div',
    'settings',
    el('h3', 'subhead', 'Settings'),
    slider(
      'Mouse sensitivity',
      { min: 0.2, max: 3, step: 0.05 },
      settings.sensitivity,
      (value) => `${value.toFixed(2)}×`,
      (value) => (settings.sensitivity = value),
      hooks,
    ),
    segmented(
      'Camera motion',
      [
        { value: 'full', label: 'Full' },
        { value: 'reduced', label: 'Reduced' },
      ],
      settings.cameraMotion,
      (value) => (settings.cameraMotion = value),
      hooks,
    ),
    slider(
      'Master volume',
      { min: 0, max: 1, step: 0.05 },
      settings.masterVolume,
      percent,
      (value) => (settings.masterVolume = value),
      hooks,
    ),
    slider('Music volume', { min: 0, max: 1, step: 0.05 }, settings.musicVolume, percent, (value) => (settings.musicVolume = value), hooks),
    segmented(
      'Effects',
      [
        { value: 'high', label: 'High' },
        { value: 'low', label: 'Low' },
      ],
      settings.effects,
      (value) => (settings.effects = value),
      hooks,
    ),
  );
}
