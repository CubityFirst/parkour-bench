// Tiles screenshots into one image for quick review: node tests/sheet.mjs out name...
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [out, ...names] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 360 * Math.ceil(names.length / 2) } });
const imgs = names.map((n) => `<img width="640" height="360" src="data:image/png;base64,${readFileSync(`tests/shots/${n}.png`).toString('base64')}">`);
await page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${imgs.join('')}</body>`);
await page.screenshot({ path: `tests/shots/${out}.png` });
await browser.close();
