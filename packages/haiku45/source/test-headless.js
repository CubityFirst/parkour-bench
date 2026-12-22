const http = require('http');

// Test: Connect to running preview server and check if game loads
function testGameLoading() {
  return new Promise((resolve) => {
    console.log('Testing game page loading...');

    const req = http.get('http://localhost:4173/', (res) => {
      let html = '';

      res.on('data', (chunk) => {
        html += chunk;
      });

      res.on('end', () => {
        console.log(`Response status: ${res.statusCode}`);

        // Check for critical elements
        const checks = [
          { name: 'Canvas element', found: html.includes('canvas id="canvas"') },
          { name: 'Three.js import', found: html.includes('three') },
          { name: 'Start button', found: html.includes('startBtn') },
          { name: 'Game loop', found: html.includes('gameLoop') },
          { name: 'Player physics', found: html.includes('PhysicsImproved') || html.includes('Update player') },
          { name: 'Level geometry', found: html.includes('createPlatform') || html.includes('platform') }
        ];

        console.log('\n=== Page Structure Checks ===');
        let allFound = true;
        for (const check of checks) {
          const symbol = check.found ? '✓' : '✗';
          console.log(`${symbol} ${check.name}`);
          if (!check.found) allFound = false;
        }

        // Check for common errors
        const errors = [
          { name: 'Syntax errors', found: html.includes('SyntaxError') },
          { name: 'Module errors', found: html.includes('failed to fetch') },
          { name: 'TypeErrors', found: html.includes('TypeError') }
        ];

        console.log('\n=== Error Checks ===');
        let hasErrors = false;
        for (const check of errors) {
          if (check.found) {
            console.log(`⚠ ${check.name} - possible issue`);
            hasErrors = true;
          } else {
            console.log(`✓ No ${check.name}`);
          }
        }

        console.log('\n=== Result ===');
        if (res.statusCode === 200 && allFound && !hasErrors) {
          console.log('✓ Game page structure looks good!');
          resolve(true);
        } else {
          console.log('✗ Some issues found');
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      console.error('✗ Failed to connect to server:', error.message);
      resolve(false);
    });
  });
}

async function main() {
  console.log('=== SKYFLOW Game Test ===\n');
  console.log('Testing game at http://localhost:4173\n');

  const success = await testGameLoading();

  console.log('\nNote: Full gameplay testing requires headless Chrome/Chromium');
  console.log('You can manually test by:');
  console.log('  1. Opening http://localhost:4173 in a browser');
  console.log('  2. Clicking "START GAME"');
  console.log('  3. Holding W (or W+Shift) for a few seconds');
  console.log('  4. Checking if the player moves forward\n');

  process.exit(success ? 0 : 1);
}

main().catch(console.error);
