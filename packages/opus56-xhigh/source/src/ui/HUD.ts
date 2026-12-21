import { formatDelta, formatTime } from '../game/GameState.ts';
import { el, keyCap } from './dom.ts';

export interface HintContent {
  id: string;
  keys: string[];
  text: string;
}

/** The in-game overlay: clock, momentum, crosshair, hints and checkpoint notes. */
export class HUD {
  readonly root = el('div', { class: 'hud', attrs: { 'aria-hidden': 'true' } });
  private readonly clock = el('span', { class: 'clock', text: '0:00.00' });
  private readonly bar = el('span', { class: 'momentum-fill' });
  private readonly cross = el('span', { class: 'cross' });
  private readonly hint = el('div', { class: 'hint' });
  private readonly note = el('div', { class: 'note' });
  private hintId = '';
  private noteTimer = 0;
  private clockText = '';
  private momentumShown = -1;

  constructor() {
    this.root.append(
      el('div', { class: 'clock-plate' }, this.clock, el('span', { class: 'momentum' }, this.bar)),
      this.cross,
      this.note,
      this.hint,
    );
  }

  show(visible: boolean): void {
    this.root.classList.toggle('is-visible', visible);
  }

  /** Called every frame, so it only touches the page when something changed. */
  update(time: number, momentum: number, canVault: boolean): void {
    const text = formatTime(time);
    if (text !== this.clockText) {
      this.clockText = text;
      this.clock.textContent = text;
    }
    const m = Math.round(momentum * 100) / 100;
    if (m !== this.momentumShown) {
      this.momentumShown = m;
      this.bar.style.transform = `scaleX(${m})`;
      this.bar.classList.toggle('is-full', m >= 0.99);
    }
    this.cross.classList.toggle('is-ready', canVault);
  }

  setHint(hint: HintContent | null): void {
    const id = hint?.id ?? '';
    if (id === this.hintId) return;
    this.hintId = id;
    if (!hint) {
      this.hint.classList.remove('is-visible');
      return;
    }
    this.hint.replaceChildren(
      el('span', { class: 'hint-keys' }, ...hint.keys.map(keyCap)),
      el('span', { class: 'hint-text', text: hint.text }),
    );
    this.hint.classList.add('is-visible');
  }

  checkpoint(index: number, total: number, name: string, time: number, delta: number | null): void {
    const parts: Node[] = [
      el('span', { class: 'note-count', text: `${index}/${total}` }),
      el('span', { class: 'note-name' }, el('small', { text: 'Checkpoint' }), name),
      el('span', { class: 'note-time', text: formatTime(time) }),
    ];
    if (delta !== null) {
      parts.push(el('span', { class: delta <= 0 ? 'note-delta is-ahead' : 'note-delta', text: formatDelta(delta) }));
    }
    this.note.replaceChildren(...parts);
    this.note.classList.remove('is-visible');
    // Reading a layout value restarts the entrance if two notes overlap.
    void this.note.offsetWidth;
    this.note.classList.add('is-visible');
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => this.note.classList.remove('is-visible'), 2600);
  }

  reset(): void {
    window.clearTimeout(this.noteTimer);
    this.note.classList.remove('is-visible');
    this.setHint(null);
  }
}
