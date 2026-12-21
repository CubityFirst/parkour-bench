import type { CameraMotion, Settings } from '../game/Settings';
import { el } from './dom';

const MOTION_CHOICES: { value: CameraMotion; label: string }[] = [
  { value: 'full', label: 'Full' },
  { value: 'reduced', label: 'Reduced' },
  { value: 'off', label: 'Off' },
];

/** The settings form. Writes into the shared object, then calls `changed`. */
export function createSettingsContent(settings: Settings, changed: () => void): HTMLElement {
  return el(
    'div', 'settings',
    slider('Mouse sensitivity', { min: 0.2, max: 3, step: 0.05 }, settings.sensitivity, (v) => v.toFixed(2), (value) => {
      settings.sensitivity = value;
      changed();
    }),
    slider('Volume', { min: 0, max: 1, step: 0.05 }, settings.volume, (v) => `${Math.round(v * 100)}%`, (value) => {
      settings.volume = value;
      changed();
    }),
    motionChoice(settings.cameraMotion, (value) => {
      settings.cameraMotion = value;
      changed();
    }),
    toggle('Always sprint', 'Run at full speed without holding Shift.', settings.autoSprint, (on) => {
      settings.autoSprint = on;
      changed();
    }),
    toggle(
      'Fullscreen while running',
      'Keeps Ctrl safe for sliding: in Chrome and Edge, Ctrl + W then no longer closes the tab.',
      settings.fullscreen,
      (on) => {
        settings.fullscreen = on;
        changed();
      },
    ),
  );
}

function slider(
  label: string, range: { min: number; max: number; step: number }, initial: number,
  format: (value: number) => string, write: (value: number) => void,
): HTMLElement {
  const input = el('input', 'slider');
  input.type = 'range';
  input.min = String(range.min);
  input.max = String(range.max);
  input.step = String(range.step);
  input.value = String(initial);
  const output = el('output', 'setting-value');
  const show = (): void => {
    const value = input.valueAsNumber;
    output.textContent = format(value);
    input.setAttribute('aria-valuetext', format(value));
    // CSS paints the travelled part of the track from this.
    input.style.setProperty('--filled', String((value - range.min) / (range.max - range.min)));
  };
  input.addEventListener('input', () => {
    show();
    write(input.valueAsNumber);
  });
  show();
  return el('label', 'setting', el('span', 'setting-name', label), input, output);
}

function motionChoice(initial: CameraMotion, write: (value: CameraMotion) => void): HTMLElement {
  const choices = el('div', 'choices');
  for (const { value, label } of MOTION_CHOICES) {
    const input = el('input');
    input.type = 'radio';
    input.name = 'camera-motion';
    input.value = value;
    input.checked = value === initial;
    input.addEventListener('change', () => write(value));
    choices.append(el('label', 'choice', input, el('span', '', label)));
  }
  choices.setAttribute('role', 'radiogroup');
  choices.setAttribute('aria-label', 'Camera motion');
  const name = el('span', 'setting-name', 'Camera motion', el('small', '', 'Head bob, tilt and speed zoom.'));
  return el('div', 'setting', name, choices);
}

function toggle(label: string, detail: string, initial: boolean, write: (on: boolean) => void): HTMLElement {
  const input = el('input', 'switch');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = initial;
  input.addEventListener('change', () => write(input.checked));
  return el('label', 'setting', el('span', 'setting-name', label, el('small', '', detail)), input);
}
