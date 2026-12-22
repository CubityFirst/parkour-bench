/** After Esc, browsers refuse to lock the mouse again for a little more than a second. */
const ATTEMPTS = 4;
const RETRY_DELAY = 450;

export interface MouseCaptureEvents {
  /** The browser refused; another attempt follows by itself. */
  onWaiting(): void;
  onFailed(): void;
}

/**
 * Captures the mouse and then does what the player asked for. The menu stays usable while the browser
 * still refuses, so only the latest wish counts: a new request replaces the one that is waiting, and
 * cancel() withdraws it.
 */
export class MouseCapture {
  private action: (() => void) | null = null;
  private attempts = 0;
  private busy = false;

  constructor(
    private readonly pointer: { lock(): Promise<boolean>; unlock(): void },
    private readonly events: MouseCaptureEvents,
  ) {}

  async request(action: () => void): Promise<void> {
    this.action = action;
    this.attempts = 0;
    // The loop of the earlier request picks up the new action.
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.isWanted()) await this.attempt();
    } finally {
      this.busy = false;
    }
  }

  cancel(): void {
    this.action = null;
  }

  private isWanted(): boolean {
    return this.action !== null;
  }

  private async attempt(): Promise<void> {
    const locked = await this.pointer.lock();
    // Read only now: the player may have changed their mind in the meantime.
    const { action } = this;
    if (locked) {
      this.action = null;
      if (action) action();
      else this.pointer.unlock();
    } else if (action && ++this.attempts < ATTEMPTS) {
      this.events.onWaiting();
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
    } else if (action) {
      this.action = null;
      this.events.onFailed();
    }
  }
}
