/**
 * Opens the game in an already running headless Chrome and gives the checks a few
 * helpers (evaluate, screenshots, console capture).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CDP, ISOLATION_SCRIPT } from './cdp.ts';

export interface GamePage {
  cdp: CDP;
  /** Uncaught exceptions and console errors / warnings seen so far. */
  problems: string[];
  logs: string[];
  evaluate<T = any>(expression: string): Promise<T>;
  screenshot(file: string): Promise<void>;
  /** Waits until the expression is truthy. */
  waitFor(expression: string, timeoutMs?: number): Promise<void>;
  sleep(ms: number): Promise<void>;
  close(): void;
}

export interface OpenOptions {
  debugPort: number;
  url: string;
  width?: number;
  height?: number;
  /** Stored settings to start with (merged over the defaults by the game). */
  settings?: Record<string, unknown>;
  /** Clear stored records and settings first. */
  fresh?: boolean;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export async function openGame(options: OpenOptions): Promise<GamePage> {
  const cdp = await CDP.connect(options.debugPort);
  const problems: string[] = [];
  const logs: string[] = [];

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails;
    problems.push(`exception: ${d.exception?.description ?? d.text}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    const text = (p.args as Array<{ value?: unknown; description?: string }>).map((a) => (a.value !== undefined ? String(a.value) : (a.description ?? ''))).join(' ');
    if (p.type === 'error' || p.type === 'warning') problems.push(`console.${p.type}: ${text}`);
    else logs.push(text);
  });
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry.level === 'error' || p.entry.level === 'warning') problems.push(`log.${p.entry.level}: ${p.entry.text} ${p.entry.url ?? ''}`);
  });

  const settings = JSON.stringify({ fullscreen: false, quality: 'high', volume: 0.5, ...(options.settings ?? {}) });
  const seed = `(() => { try {
    ${options.fresh ? "localStorage.removeItem('parapet.best'); localStorage.removeItem('parapet.splits');" : ''}
    localStorage.setItem('parapet.settings', ${JSON.stringify(settings)});
  } catch (e) {} })();`;
  // Both scripts run before any page script on every navigation.
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: ISOLATION_SCRIPT });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: options.width ?? 1600,
    height: options.height ?? 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  // Makes the page believe it has focus; this is emulation inside the headless browser.
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Page.navigate', { url: options.url });

  const page: GamePage = {
    cdp,
    problems,
    logs,
    evaluate: (expression) => cdp.evaluate(expression),
    async screenshot(file) {
      const res = await cdp.send<{ data: string }>('Page.captureScreenshot', { format: 'png' });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(res.data, 'base64'));
    },
    async waitFor(expression, timeoutMs = 30000) {
      const start = Date.now();
      for (;;) {
        let ok = false;
        try {
          ok = !!(await cdp.evaluate(expression));
        } catch {
          ok = false;
        }
        if (ok) return;
        if (Date.now() - start > timeoutMs) throw new Error(`timed out waiting for: ${expression}`);
        await sleep(100);
      }
    },
    sleep,
    close: () => cdp.close(),
  };
  await page.waitFor('window.__isolated === true && !!window.__parapet && window.__parapet.state !== "loading"', 60000);
  return page;
}
