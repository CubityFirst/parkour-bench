/**
 * Minimal Chrome DevTools Protocol client on Node's built-in fetch and WebSocket.
 * Used only by the headless browser checks; nothing here touches the real desktop.
 */

interface Pending {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
}

export class CDP {
  private readonly ws: WebSocket;
  private id = 0;
  private readonly pending = new Map<number, Pending>();
  private readonly listeners = new Map<string, Array<(params: any) => void>>();

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (typeof msg.id === 'number') {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else p.resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners.get(msg.method) ?? []) fn(msg.params);
      }
    });
  }

  /** Connects to the first page target of the browser on the given debugging port. */
  static async connect(port: number, attempts = 60): Promise<CDP> {
    let lastError: unknown = null;
    for (let i = 0; i < attempts; i++) {
      try {
        const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as Array<{ type: string; webSocketDebuggerUrl: string }>;
        const target = list.find((t) => t.type === 'page');
        if (target) {
          const ws = new WebSocket(target.webSocketDebuggerUrl);
          await new Promise<void>((resolve, reject) => {
            ws.addEventListener('open', () => resolve(), { once: true });
            ws.addEventListener('error', () => reject(new Error('websocket error')), { once: true });
          });
          return new CDP(ws);
        }
      } catch (err) {
        lastError = err;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`could not connect to Chrome on port ${port}: ${String(lastError)}`);
  }

  send<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = ++this.id;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(event: string, fn: (params: any) => void): void {
    const list = this.listeners.get(event) ?? [];
    list.push(fn);
    this.listeners.set(event, list);
  }

  /** Evaluates an expression in the page and returns its (JSON-serialisable) value. */
  async evaluate<T = any>(expression: string): Promise<T> {
    // userGesture lets the page start audio, as a click would (the browser runs muted).
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (res.exceptionDetails) {
      const d = res.exceptionDetails;
      throw new Error(`page error: ${d.exception?.description ?? d.text}`);
    }
    return res.result.value as T;
  }

  close(): void {
    this.ws.close();
  }
}

/**
 * Runs before any page script. Replaces the APIs that would otherwise reach outside the
 * page: pointer lock is simulated, fullscreen and keyboard lock do nothing.
 */
export const ISOLATION_SCRIPT = `(() => {
  let locked = null;
  const fire = () => queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return locked; } });
  Element.prototype.requestPointerLock = function () { locked = this; fire(); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (locked) { locked = null; fire(); } };
  Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
  Document.prototype.exitFullscreen = function () { return Promise.resolve(); };
  const keyboard = { lock: () => Promise.resolve(), unlock() {} };
  Object.defineProperty(Navigator.prototype, 'keyboard', { configurable: true, get() { return keyboard; } });
  window.__isolated = true;
})();`;
