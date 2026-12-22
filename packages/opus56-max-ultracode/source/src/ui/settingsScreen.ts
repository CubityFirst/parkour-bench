import type { Settings } from '../game/Settings';
import { element } from './dom';
import { actionRow, choiceRow, sliderRow, switchRow, type Row } from './rows';
import { createScreen, rowList, screenHeading, type Screen } from './Screen';

/** Every preference, applied the moment it changes. */
export function createSettingsScreen(settings: Settings, click: () => void, back: () => void): Screen {
  const { data } = settings;
  const sensitivity = sliderRow({
    label: 'Mouse sensitivity', min: 0.2, max: 3, step: 0.05,
    help: 'How far the view turns when you move the mouse.',
    read: () => data.sensitivity,
    write: (value) => settings.set('sensitivity', value),
    show: (value) => value.toFixed(2),
    speak: (value) => `${value.toFixed(2)} times`,
  });
  const invert = switchRow({
    label: 'Invert vertical look',
    help: 'Pull the mouse back to look up.',
    read: () => data.invertY,
    write: (value) => { click(); settings.set('invertY', value); },
  });
  const fieldOfView = sliderRow({
    label: 'Field of view', min: 80, max: 115, step: 1,
    help: 'A wider view shows more of the roofs and feels faster.',
    read: () => data.fov,
    write: (value) => settings.set('fov', value),
    show: (value) => `${Math.round(value)}°`,
    speak: (value) => `${Math.round(value)} degrees`,
  });
  const motion = switchRow({
    label: 'Reduce camera motion',
    help: 'Turns head bob, tilt, landing dips and speed blur right down.',
    read: () => data.reduceMotion,
    write: (value) => { click(); settings.set('reduceMotion', value); },
  });
  const volume = sliderRow({
    label: 'Volume', min: 0, max: 1, step: 0.05,
    help: 'Footsteps, wind and everything else.',
    read: () => data.volume,
    write: (value) => settings.set('volume', value),
    show: (value) => `${Math.round(value * 100)}%`,
    speak: (value) => `${Math.round(value * 100)} percent`,
  });
  const quality = choiceRow({
    label: 'Graphics quality',
    help: 'Auto picks a level for this computer and steps down if frames stay slow.',
    choices: [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']],
    read: () => data.quality,
    write: (value) => { click(); settings.set('quality', value); },
  });
  const fullscreen = switchRow({
    label: 'Fullscreen',
    help: 'Fills the screen while you run. In Chrome and Edge it also keeps Ctrl+W from closing the tab.',
    read: () => data.fullscreen,
    write: (value) => { click(); settings.set('fullscreen', value); },
  });

  const editors: Row[] = [sensitivity, invert, fieldOfView, motion, volume, quality, fullscreen];
  settings.observe(() => {
    for (const row of editors) row.sync?.();
  });
  const done = actionRow('Back', back);
  return createScreen(
    'settings', screenHeading('Settings'), [...editors, done],
    rowList(...editors), element('div', 'helps', ...editors.map((row) => row.help!)), rowList(done),
  );
}
