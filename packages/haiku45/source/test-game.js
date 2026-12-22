const http = require('http');
const fs = require('fs');
const path = require('path');
const { launch } = require('puppeteer');

const PORT = 5174;

// Simple HTTP server for dist folder
function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let filePath = path.join(__dirname, 'dist', req.url === '/' ? 'index.html' : req.url);
      const extname = path.extname(filePath).toLowerCase();

      let contentType = 'text/html';
      if (extname === '.js') contentType = 'application/javascript';
      if (extname === '.css') contentType = 'text/css';
      if (extname === '.json') contentType = 'application/json';

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      });
    });

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      resolve(server);
    });
  });
}

async function testGame() {
  const server = await startServer();

  try {
    const browser = await launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();

    // Simulate pointer lock
    await page.evaluateOnNewDocument(() => {
      Element.prototype.requestPointerLock = function() {
        Object.defineProperty(document, 'pointerLockElement', {
          value: this,
          configurable: true
        });
        const event = new Event('pointerlockchange');
        document.dispatchEvent(event);
      };

      document.exitPointerLock = function() {
        Object.defineProperty(document, 'pointerLockElement', {
          value: null,
          configurable: true
        });
        const event = new Event('pointerlockchange');
        document.dispatchEvent(event);
      };
    });

    console.log('Navigating to game...');
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'networkidle2' });

    // Click START GAME button
    console.log('Clicking START GAME...');
    await page.click('#startBtn');
    await page.waitForTimeout(500);

    // Get initial position
    const initialPos = await page.evaluate(() => {
      return {
        x: window.playerPos?.x || 0,
        y: window.playerPos?.y || 2,
        z: window.playerPos?.z || 0
      };
    });

    console.log(`Initial position: ${JSON.stringify(initialPos)}`);

    // Simulate holding W (forward) and Shift (sprint) for 2 seconds
    console.log('Holding W + Shift for 2 seconds...');

    await page.evaluate(() => {
      // Track position in window
      window.positionHistory = [];
      window.originalUpdate = null;
    });

    // Press keys
    await page.keyboard.down('w');
    await page.keyboard.down('shift');

    // Sample position multiple times
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(100);
      const pos = await page.evaluate(() => {
        return { frame: Date.now() };
      });
    }

    await page.keyboard.up('w');
    await page.keyboard.up('shift');

    // Get final position
    const finalPos = await page.evaluate(() => {
      return {
        x: window.playerPos?.x || 0,
        y: window.playerPos?.y || 2,
        z: window.playerPos?.z || 0
      };
    });

    console.log(`Final position: ${JSON.stringify(finalPos)}`);

    // Check if player moved
    const moved = Math.abs(finalPos.x - initialPos.x) > 0.1 ||
                  Math.abs(finalPos.z - initialPos.z) > 0.1;

    if (moved) {
      console.log('✓ SUCCESS: Player moved!');
    } else {
      console.log('✗ FAILURE: Player did not move');
    }

    // Check if course is visible
    const courseVisible = await page.evaluate(() => {
      return document.querySelectorAll('canvas').length > 0;
    });

    console.log(courseVisible ? '✓ Canvas rendered' : '✗ No canvas found');

    await browser.close();
    process.exit(moved ? 0 : 1);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  } finally {
    server.close();
  }
}

testGame().catch(console.error);
