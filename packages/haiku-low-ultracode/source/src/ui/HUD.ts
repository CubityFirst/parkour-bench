/** In-game HUD: timer, best time, checkpoint toast, contextual hints. */
export class HUD {
  private timer = el('timer');
  private best = el('best');
  private note = el('checkpoint-note');
  private hint = el('hint');
  private dist = el('checkpoint-dist');
  private root = el('hud');
  private noteTimeout = 0;
  private hintText = '';

  show(visible: boolean): void { this.root.classList.toggle('hidden', !visible); }

  setTime(ms: number): void { this.timer.textContent = formatTime(ms); }

  setBest(ms: number | null): void {
    this.best.textContent = ms === null ? '' : `BEST ${formatTime(ms)}`;
  }

  setProgress(metersLeft: number): void {
    this.dist.textContent = `FINISH ${Math.max(0, Math.round(metersLeft))} m`;
  }

  showCheckpoint(name: string): void {
    this.note.textContent = name;
    this.note.classList.remove('hidden');
    // Restart the CSS fade animation.
    this.note.style.animation = 'none';
    void this.note.offsetWidth;
    this.note.style.animation = '';
    window.clearTimeout(this.noteTimeout);
    this.noteTimeout = window.setTimeout(() => this.note.classList.add('hidden'), 2300);
  }

  setHint(text: string | null): void {
    const next = text ?? '';
    if (next === this.hintText) return;
    this.hintText = next;
    this.hint.textContent = next;
    this.hint.classList.toggle('show', next.length > 0);
  }
}

export function formatTime(ms: number): string {
  const total = Math.max(0, ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const cs = Math.floor((total % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function el(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node;
}
