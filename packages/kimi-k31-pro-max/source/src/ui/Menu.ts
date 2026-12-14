import { RunStats } from '../game/GameState';
import { formatTime } from '../player/PlayerPhysics';

interface MenuHandlers {
  start: () => void;
  resume: () => void;
  restart: () => void;
  checkpoint: () => void;
  menu: () => void;
  sensitivity: (value: number) => void;
  motion: (reduced: boolean) => void;
}

export class Menu {
  sensitivity = Number(localStorage.getItem('rf-sensitivity') ?? 1);
  reducedMotion = localStorage.getItem('rf-reduced-motion') === 'true';
  private readonly main = this.get('menu-overlay');
  private readonly pause = this.get('pause-overlay');
  private readonly finish = this.get('finish-overlay');
  private readonly controls = this.get('controls-modal');

  constructor(handlers: MenuHandlers) {
    this.bind('start-button', handlers.start);
    this.bind('resume-button', handlers.resume);
    this.bind('restart-button', handlers.restart);
    this.bind('finish-restart', handlers.restart);
    this.bind('checkpoint-button', handlers.checkpoint);
    this.bind('pause-menu-button', handlers.menu);
    this.bind('finish-menu-button', handlers.menu);
    this.bind('controls-button', () => this.controls.classList.remove('hidden'));
    this.bind('pause-controls-button', () => this.controls.classList.remove('hidden'));
    this.bind('close-controls', () => this.controls.classList.add('hidden'));
    this.controls.addEventListener('click', (event) => {
      if (event.target === this.controls) this.controls.classList.add('hidden');
    });

    const sensitivity = this.getInput('sensitivity');
    sensitivity.value = String(this.sensitivity);
    this.get('sensitivity-value').textContent = this.sensitivity.toFixed(1);
    sensitivity.addEventListener('input', () => {
      this.sensitivity = Number(sensitivity.value);
      this.get('sensitivity-value').textContent = this.sensitivity.toFixed(1);
      localStorage.setItem('rf-sensitivity', String(this.sensitivity));
      handlers.sensitivity(this.sensitivity);
    });
    const motion = this.getInput('reduced-motion');
    motion.checked = this.reducedMotion;
    motion.addEventListener('change', () => {
      this.reducedMotion = motion.checked;
      localStorage.setItem('rf-reduced-motion', String(this.reducedMotion));
      handlers.motion(this.reducedMotion);
    });
    this.updateBest();
  }

  showMenu(): void {
    this.main.classList.remove('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
    this.controls.classList.add('hidden');
    this.updateBest();
  }

  showPlaying(): void {
    this.main.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
    this.controls.classList.add('hidden');
  }

  showPause(): void {
    this.pause.classList.remove('hidden');
    this.controls.classList.add('hidden');
  }

  showComplete(stats: RunStats, best: number, record: boolean): void {
    this.finish.classList.remove('hidden');
    this.get('finish-time').textContent = formatTime(stats.time);
    this.get('finish-best').textContent = formatTime(best);
    this.get('record-label').textContent = record ? 'NEW PERSONAL BEST' : 'RUN COMPLETE';
    this.get('stat-falls').textContent = String(stats.falls);
    this.get('stat-vaults').textContent = String(stats.vaults);
    this.get('stat-walls').textContent = String(stats.wallRuns);
    this.get('stat-speed').textContent = `${Math.round(stats.topSpeed * 3.6)} KM/H`;
    const rank = stats.time < 55 && stats.falls === 0 ? 'S' : stats.time < 75 ? 'A' : stats.time < 100 ? 'B' : 'C';
    this.get('flow-rank').textContent = rank;
  }

  private updateBest(): void {
    const best = Number(localStorage.getItem('rf-best-time') ?? 0);
    this.get('menu-best').textContent = best > 0 ? `PERSONAL BEST  ${formatTime(best)}` : 'NO TIME SET — MAKE THE FIRST LINE COUNT';
  }

  private bind(id: string, callback: () => void): void {
    this.get(id).addEventListener('click', callback);
  }

  private get(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Missing menu element #${id}`);
    return element;
  }

  private getInput(id: string): HTMLInputElement {
    return this.get(id) as HTMLInputElement;
  }
}
