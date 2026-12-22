const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 5174;

// Start vite preview server
console.log('Starting production server...');
const server = spawn('npm', ['run', 'preview'], {
  cwd: __dirname,
  stdio: ['ignore', 'pipe', 'pipe']
});

let serverReady = false;
server.stdout.on('data', (data) => {
  const output = data.toString();
  console.log(output);
  if (output.includes('localhost')) {
    serverReady = true;
  }
});

server.stderr.on('data', (data) => {
  console.error(data.toString());
});

// Wait for server to start
setTimeout(async () => {
  if (!serverReady) {
    console.log('Warning: Server may not be ready, testing anyway...');
  }

  console.log('\nFetching game page...');

  try {
    const response = await fetch('http://localhost:5173', {
      method: 'GET',
      headers: {
        'User-Agent': 'Node Test'
      }
    });

    if (response.ok) {
      const html = await response.text();

      // Check for required elements
      const checks = [
        { name: 'Canvas element', pattern: '<canvas' },
        { name: 'Start button', pattern: 'startBtn' },
        { name: 'Game script', pattern: 'src="' },
        { name: 'Three.js loaded', pattern: 'three' }
      ];

      console.log('\nPage validation:');
      let allPass = true;
      for (const check of checks) {
        const pass = html.includes(check.pattern);
        console.log(`  ${pass ? '✓' : '✗'} ${check.name}`);
        if (!pass) allPass = false;
      }

      if (allPass) {
        console.log('\n✓ Game page loaded successfully');
      } else {
        console.log('\n✗ Some elements missing');
      }
    } else {
      console.error(`✗ Failed to fetch page: ${response.status}`);
    }
  } catch (error) {
    console.error('✗ Fetch failed:', error.message);
  } finally {
    console.log('Shutting down server...');
    server.kill();
    process.exit(0);
  }
}, 2000);

process.on('SIGINT', () => {
  server.kill();
  process.exit(0);
});
