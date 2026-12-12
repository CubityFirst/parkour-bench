export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  sprint: boolean;
  slide: boolean;
  vault: boolean;
  pause: boolean;
  restart: boolean;
  mouseDX: number;
  mouseDY: number;
}

export class PlayerController {
  state: InputState = {
    forward: false, backward: false, left: false, right: false,
    jump: false, jumpJustPressed: false, sprint: false, slide: false,
    vault: false, pause: false, restart: false,
    mouseDX: 0, mouseDY: 0,
  };

  private keys = new Set<string>();
  private jumpPressedThisFrame = false;
  private vaultPressedThisFrame = false;
  private pausePressedThisFrame = false;
  private restartPressedThisFrame = false;
  private jumpBufferTimer = 0;
  readonly JUMP_BUFFER_TIME = 0.12;

  constructor() {
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Space') this.jumpPressedThisFrame = true;
    if (e.code === 'KeyE') this.vaultPressedThisFrame = true;
    if (e.code === 'Escape') this.pausePressedThisFrame = true;
    if (e.code === 'KeyR') this.restartPressedThisFrame = true;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    this.state.mouseDX += e.movementX;
    this.state.mouseDY += e.movementY;
  };

  update(dt: number) {
    this.state.forward = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    this.state.backward = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    this.state.left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    this.state.right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    this.state.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.state.slide = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    this.state.jump = this.keys.has('Space');

    if (this.jumpPressedThisFrame) this.jumpBufferTimer = this.JUMP_BUFFER_TIME;
    this.jumpPressedThisFrame = false;

    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    this.state.jumpJustPressed = this.jumpBufferTimer > 0;

    this.state.vault = this.vaultPressedThisFrame;
    this.vaultPressedThisFrame = false;

    this.state.pause = this.pausePressedThisFrame;
    this.pausePressedThisFrame = false;

    this.state.restart = this.restartPressedThisFrame;
    this.restartPressedThisFrame = false;
  }

  consumeMouseDelta(): { dx: number; dy: number } {
    const r = { dx: this.state.mouseDX, dy: this.state.mouseDY };
    this.state.mouseDX = 0;
    this.state.mouseDY = 0;
    return r;
  }

  consumeJumpBuffer() {
    this.jumpBufferTimer = 0;
  }

  destroy() {
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
  }
}
