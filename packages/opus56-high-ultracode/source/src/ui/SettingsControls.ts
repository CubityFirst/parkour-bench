import type { Settings } from '../game/Settings.ts';
import { el } from './dom.ts';

interface SettingControl {
  element: HTMLElement;
  /** Copies the current value into the inputs. */
  sync(): void;
}

type SliderKey = 'sensitivity' | 'fov' | 'volume';

interface SliderSpec {
  kind: 'slider';
  key: SliderKey;
  label: string;
  note?: string;
  min: number;
  max: number;
  step: number;
  format(value: number): string;
}

interface ChoiceSpec {
  kind: 'choice';
  key: Exclude<keyof Settings, SliderKey>;
  label: string;
  note?: string;
  options: readonly { value: string | boolean; label: string }[];
}

const OFF_ON = [{ value: false, label: 'Off' }, { value: true, label: 'On' }] as const;

const SPECS = {
  sensitivity: { kind: 'slider', key: 'sensitivity', label: 'Mouse sensitivity', min: 0.2, max: 3, step: 0.05, format: (v) => v.toFixed(2) },
  cameraMotion: {
    kind: 'choice', key: 'cameraMotion', label: 'Camera motion', note: 'Reduced turns off head bob, tilt and speed effects',
    options: [{ value: 'full', label: 'Full' }, { value: 'reduced', label: 'Reduced' }],
  },
  invertY: { kind: 'choice', key: 'invertY', label: 'Invert vertical look', options: OFF_ON },
  fov: { kind: 'slider', key: 'fov', label: 'Field of view', min: 55, max: 90, step: 1, format: (v) => `${Math.round(v)}\u00b0` },
  autoSprint: { kind: 'choice', key: 'autoSprint', label: 'Always sprint', note: 'Shift slows you to a jog instead', options: OFF_ON },
  volume: { kind: 'slider', key: 'volume', label: 'Volume', min: 0, max: 1, step: 0.05, format: (v) => `${Math.round(v * 100)}%` },
  fullscreen: { kind: 'choice', key: 'fullscreen', label: 'Full screen', note: 'keyboard' in navigator ? 'Makes Ctrl safe to use for sliding' : 'Hides the browser while you play', options: OFF_ON },
  quality: {
    kind: 'choice', key: 'quality', label: 'Picture quality',
    options: [{ value: 'auto', label: 'Auto' }, { value: 'high', label: 'High' }, { value: 'low', label: 'Low' }],
  },
} satisfies Record<keyof Settings, SliderSpec | ChoiceSpec>;

export const ALL_SETTINGS = Object.keys(SPECS) as (keyof Settings)[];

/**
 * Builds rows of inputs bound to one settings object. The same setting can appear on
 * several screens; a change in one place updates the others.
 */
export class SettingsControls {
  private readonly settings: Settings;
  private readonly onChange: (settings: Settings) => void;
  private readonly controls: SettingControl[] = [];

  constructor(settings: Settings, onChange: (settings: Settings) => void) {
    this.settings = { ...settings };
    this.onChange = onChange;
  }

  createRows(keys: readonly (keyof Settings)[], options: { notes: boolean }): HTMLElement {
    const rows = keys.map((key) => {
      const spec: SliderSpec | ChoiceSpec = SPECS[key];
      const control = spec.kind === 'slider' ? this.createSlider(spec, options.notes) : this.createChoice(spec, options.notes);
      control.sync();
      this.controls.push(control);
      return control.element;
    });
    return el('div', 'settings', ...rows);
  }

  private commit(change: Partial<Settings>): void {
    Object.assign(this.settings, change);
    for (const control of this.controls) control.sync();
    this.onChange({ ...this.settings });
  }

  private createSlider(spec: SliderSpec, showNote: boolean): SettingControl {
    const input = el('input', 'slider');
    input.type = 'range';
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    const output = el('span', 'setting__value');
    input.addEventListener('input', () => this.commit({ [spec.key]: input.valueAsNumber }));

    const row = el('label', 'setting', settingLabel(spec, showNote), el('span', 'setting__slider', input, output));
    return {
      element: row,
      sync: () => {
        const value = this.settings[spec.key];
        const text = spec.format(value);
        input.value = String(value);
        input.setAttribute('aria-valuetext', text);
        input.style.setProperty('--filled', String((value - spec.min) / (spec.max - spec.min)));
        output.textContent = text;
      },
    };
  }

  private createChoice(spec: ChoiceSpec, showNote: boolean): SettingControl {
    const groupName = `setting-${spec.key}-${this.controls.length}`;
    const inputs = spec.options.map((option) => {
      const input = el('input');
      input.type = 'radio';
      input.name = groupName;
      input.addEventListener('change', () => this.commit({ [spec.key]: option.value }));
      return input;
    });
    const choices = el('span', 'choices', ...spec.options.map((option, i) => el('label', 'choice', inputs[i], el('span', '', option.label))));
    const row = el('div', 'setting', settingLabel(spec, showNote), choices);
    row.role = 'radiogroup';
    row.ariaLabel = spec.label;
    return {
      element: row,
      sync: () => spec.options.forEach((option, i) => { inputs[i].checked = this.settings[spec.key] === option.value; }),
    };
  }
}

function settingLabel(spec: SliderSpec | ChoiceSpec, showNote: boolean): HTMLElement {
  const label = el('span', 'setting__label', spec.label);
  if (showNote && spec.note) label.append(el('small', '', spec.note));
  return label;
}
