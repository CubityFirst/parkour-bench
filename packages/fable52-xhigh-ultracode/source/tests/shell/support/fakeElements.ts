/**
 * Test scaffolding for the interface classes: just enough of DOM elements, on top of the
 * fake window and document of fakeDom.ts, to build the real HUD in Node and read back what
 * it puts on screen. There is no layout and no CSS here: tests model those themselves from
 * the classes an element carries. Not part of the game.
 */
import type { FakeDom } from './fakeDom';

export class FakeText {
  parent: FakeElement | null = null;
  constructor(public data: string) {}
  get textContent(): string {
    return this.data;
  }
}

type FakeNode = FakeElement | FakeText;

class FakeClassList {
  private readonly names = new Set<string>();
  set value(list: string) {
    this.names.clear();
    for (const name of list.split(/\s+/)) if (name) this.names.add(name);
  }
  get value(): string {
    return [...this.names].join(' ');
  }
  add(...names: string[]): void {
    for (const name of names) this.names.add(name);
  }
  remove(...names: string[]): void {
    for (const name of names) this.names.delete(name);
  }
  contains(name: string): boolean {
    return this.names.has(name);
  }
  toggle(name: string, force?: boolean): boolean {
    const on = force ?? !this.names.has(name);
    if (on) this.names.add(name);
    else this.names.delete(name);
    return on;
  }
}

export class FakeElement {
  parent: FakeElement | null = null;
  childNodes: FakeNode[] = [];
  readonly classList = new FakeClassList();
  readonly attributes = new Map<string, string>();
  /** Inline styles and custom properties, as the HUD set them. */
  readonly style: Record<string, string> & { setProperty(name: string, value: string): void } = Object.assign(
    Object.create(null) as Record<string, string>,
    {
      setProperty(this: Record<string, string>, name: string, value: string): void {
        this[name] = value;
      },
    },
  );
  /** Every `animate()` call, in order. */
  readonly animations: { keyframes: unknown; options: unknown; cancelled: boolean }[] = [];

  constructor(readonly tagName: string) {}

  get className(): string {
    return this.classList.value;
  }
  set className(value: string) {
    this.classList.value = value;
  }

  get children(): FakeElement[] {
    return this.childNodes.filter((node): node is FakeElement => node instanceof FakeElement);
  }

  get textContent(): string {
    return this.childNodes.map((node) => node.textContent).join('');
  }
  set textContent(value: string) {
    this.replaceChildren(...(value === '' ? [] : [new FakeText(value)]));
  }

  append(...nodes: (FakeNode | string)[]): void {
    for (const entry of nodes) {
      const node = typeof entry === 'string' ? new FakeText(entry) : entry;
      node.parent?.detach(node);
      node.parent = this;
      this.childNodes.push(node);
    }
  }

  replaceChildren(...nodes: (FakeNode | string)[]): void {
    for (const node of this.childNodes) node.parent = null;
    this.childNodes = [];
    this.append(...nodes);
  }

  remove(): void {
    this.parent?.detach(this);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  animate(keyframes: unknown, options: unknown): { cancel(): void } {
    const animation = { keyframes, options, cancelled: false };
    this.animations.push(animation);
    return {
      cancel: () => {
        animation.cancelled = true;
      },
    };
  }

  /** Every descendant that carries the class, in document order. */
  findAll(className: string): FakeElement[] {
    const found: FakeElement[] = [];
    for (const child of this.children) {
      if (child.classList.contains(className)) found.push(child);
      found.push(...child.findAll(className));
    }
    return found;
  }

  private detach(node: FakeNode): void {
    const index = this.childNodes.indexOf(node);
    if (index >= 0) this.childNodes.splice(index, 1);
    node.parent = null;
  }
}

export interface FakeElements {
  /** Stands in for the page's UI root: the interface classes append themselves to it. */
  root: FakeElement;
  /** What `matchMedia('(prefers-reduced-motion: reduce)')` reports. */
  reducedMotion: boolean;
}

/**
 * Adds element creation, `matchMedia` and timers to an installed fake DOM. Timers and animation
 * frames run on the fake clock: `dom.frame(ms)` advances it and runs what has come due.
 */
export function installFakeElements(dom: FakeDom): FakeElements {
  const elements: FakeElements = { root: new FakeElement('div'), reducedMotion: false };
  const timers = new Map<number, { at: number; callback: () => void }>();
  let nextTimer = 1;

  Object.assign(dom.document, {
    createElement: (tag: string) => new FakeElement(tag),
    createTextNode: (data: string) => new FakeText(data),
  });
  Object.assign(dom.window, {
    matchMedia: (query: string) => ({ media: query, matches: /prefers-reduced-motion/.test(query) && elements.reducedMotion }),
    setTimeout(callback: () => void, ms = 0): number {
      const id = nextTimer++;
      timers.set(id, { at: dom.now + ms, callback });
      return id;
    },
    clearTimeout(id: number | undefined): void {
      if (id !== undefined) timers.delete(id);
    },
    requestAnimationFrame: (callback: FrameRequestCallback) => requestAnimationFrame(callback),
    cancelAnimationFrame: (id: number) => cancelAnimationFrame(id),
  });

  const frame = dom.frame;
  dom.frame = (ms?: number) => {
    frame(ms);
    for (const [id, timer] of [...timers]) {
      if (timer.at > dom.now) continue;
      timers.delete(id);
      timer.callback();
    }
  };
  return elements;
}
