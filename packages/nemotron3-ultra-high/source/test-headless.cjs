const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));
  
  // Use port 8080 as specified in the serve command
  await page.goto('http://localhost:8080', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));
  
  // Click Start Game button
  await page.click('#btn-start');
  await new Promise(r => setTimeout(r, 1000));
  
  // Check renderer clear color
  const clearColor = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!ctx) return 'no webgl';
    // Get the clear color from the renderer (Three.js sets this on the context)
    // We can't directly read it, but we can check if the canvas has the right background
    // by reading a pixel after a clear
    ctx.clear(ctx.COLOR_BUFFER_BIT);
    const pixel = new Uint8Array(4);
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, pixel);
    return `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`;
  });
  
  // Check timer
  const timerText = await page.evaluate(() => {
    const el = document.getElementById('timer');
    return el ? el.textContent : 'not found';
  });
  
  // Try to move - simulate key press
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await new Promise(r => setTimeout(r, 2000));
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  await new Promise(r => setTimeout(r, 500));
  
  // Check timer again
  const timerText2 = await page.evaluate(() => {
    const el = document.getElementById('timer');
    return el ? el.textContent : 'not found';
  });
  
  // Check player position
  const playerPos = await page.evaluate(() => {
    return window.game ? window.game.getPlayer().getPosition() : null;
  });
  
  console.log('Clear color:', clearColor);
  console.log('Timer before:', timerText);
  console.log('Timer after:', timerText2);
  console.log('Player position:', playerPos);
  console.log('Errors:', errors);
  
  await browser.close();
})();