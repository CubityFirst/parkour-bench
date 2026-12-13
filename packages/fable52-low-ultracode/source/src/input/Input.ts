import type { IInput, InputFrame, SimInput } from '../types';

/** Keys that the game owns while the pointer is locked (browser defaults suppressed). */
const GAME_KEYS = new Set<string>([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space',
  'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'Tab',
]);

/** Single mouse events larger than this are browser glitches and are dropped. */
const MAX_MOUSE_DELTA = 600;

export class Input implements IInput {
  private readonly held = new Set<string>();
  private element: HTMLElement | null = null;

  // Keyboard edges, latched on keydown so a tap shorter than one step still registers.
  private jumpEdge = false;
  private slideEdge = false;
  private vaultEdge = false;
  private restartEdge = false;

  private lookX = 0;
  private lookY = 0;

  private sim: SimInput | null = null;
  private simPrevJump = false;
  private simPrevSlide = false;
  private simPrevVault = false;

  private readonly frame: InputFrame = {
    moveX: 0, moveZ: 0, sprint: false,
    jumpHeld: false, jumpPressed: false,
    slideHeld: false, slidePressed: false,
    vaultPressed: false,
  };
  private readonly look = { dx: 0, dy: 0 };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const locked = document.pointerLockElement !== null;
    if (locked && GAME_KEYS.has(code)) e.preventDefault();

    const target = e.target as HTMLElement | null;
    if (!locked && target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
      return; // typing / dragging a menu control
    }

    if (e.repeat || this.held.has(code)) return;
    this.held.add(code);

    switch (code) {
      case 'Space': this.jumpEdge = true; break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC': this.slideEdge = true; break;
      case 'KeyE': this.vaultEdge = true; break;
      case 'KeyR': this.restartEdge = true; break;
      default: break;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (document.pointerLockElement !== null && GAME_KEYS.has(e.code)) e.preventDefault();
    this.held.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (document.pointerLockElement === null) return;
    const mx = e.movementX || 0;
    const my = e.movementY || 0;
    if (Math.abs(mx) > MAX_MOUSE_DELTA || Math.abs(my) > MAX_MOUSE_DELTA) return;
    this.lookX += mx;
    this.lookY += my;
  };

  private readonly onBlur = (): void => {
    this.reset();
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) this.reset();
  };

  private readonly onContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  attach(element: HTMLElement): void {
    if (this.element) this.dispose();
    this.element = element;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('visibilitychange', this.onVisibility);
    element.addEventListener('contextmenu', this.onContextMenu);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.element) this.element.removeEventListener('contextmenu', this.onContextMenu);
    this.element = null;
    this.reset();
  }

  consumeFrame(): InputFrame {
    const f = this.frame;
    const sim = this.sim;

    if (sim) {
      f.moveX = (sim.right ? 1 : 0) - (sim.left ? 1 : 0);
      f.moveZ = (sim.forward ? 1 : 0) - (sim.back ? 1 : 0);
      f.sprint = !!sim.sprint;
      const jump = !!sim.jump;
      const slide = !!sim.slide;
      const vault = !!sim.vault;
      f.jumpHeld = jump;
      f.jumpPressed = jump && !this.simPrevJump;
      f.slideHeld = slide;
      f.slidePressed = slide && !this.simPrevSlide;
      f.vaultPressed = vault && !this.simPrevVault;
      this.simPrevJump = jump;
      this.simPrevSlide = slide;
      this.simPrevVault = vault;
    } else {
      const k = this.held;
      const right = k.has('KeyD') || k.has('ArrowRight');
      const left = k.has('KeyA') || k.has('ArrowLeft');
      const fwd = k.has('KeyW') || k.has('ArrowUp');
      const back = k.has('KeyS') || k.has('ArrowDown');
      f.moveX = (right ? 1 : 0) - (left ? 1 : 0);
      f.moveZ = (fwd ? 1 : 0) - (back ? 1 : 0);
      f.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
      f.jumpHeld = k.has('Space');
      f.jumpPressed = this.jumpEdge;
      f.slideHeld = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
      f.slidePressed = this.slideEdge;
      f.vaultPressed = this.vaultEdge;
    }

    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
    return f;
  }

  consumeLook(): { dx: number; dy: number } {
    this.look.dx = this.lookX;
    this.look.dy = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
    return this.look;
  }

  consumeRestart(): boolean {
    const r = this.restartEdge;
    this.restartEdge = false;
    return r;
  }

  reset(): void {
    this.held.clear();
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
    this.restartEdge = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  setSim(sim: SimInput | null): void {
    this.sim = sim;
    if (!sim) {
      this.simPrevJump = false;
      this.simPrevSlide = false;
      this.simPrevVault = false;
    }
  }
}
