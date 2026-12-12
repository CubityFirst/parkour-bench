import { GameState } from '../game/GameState';

export class HUD {
  state: GameState;
  timerEl: HTMLElement;

  constructor(state: GameState) {
    this.state = state;
    this.timerEl = document.getElementById('timer')!;
  }

  show() {
    document.getElementById('hud')!.style.display = '';
  }

  hide() {
    document.getElementById('hud')!.style.display = 'none';
  }

  update() {
    this.timerEl.textContent = this.state.formatTime(this.state.timer);
  }
}
