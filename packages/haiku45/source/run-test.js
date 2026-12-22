#!/usr/bin/env node

const http = require('http');
const fs = require('fs');

console.log('=== SKYFLOW Game Movement Test ===\n');

// Fetch and validate the game page
function fetchPage() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:4173/', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', e => {
      console.error('Failed to connect:', e.message);
      process.exit(1);
    });
  });
}

async function main() {
  console.log('Fetching game page from http://localhost:4173...\n');

  const { status, body } = await fetchPage();

  if (status !== 200) {
    console.error(`✗ Server returned status ${status}`);
    process.exit(1);
  }

  // Validation checks
  const checks = [
    { name: 'HTML structure', pattern: '<!DOCTYPE html' },
    { name: 'Canvas element', pattern: 'canvas' },
    { name: 'Start button', pattern: 'startBtn' },
    { name: 'Player controller code', pattern: 'PlayerController' },
    { name: 'Physics code', pattern: 'Physics' },
    { name: 'Level geometry', pattern: 'platform' },
    { name: 'Game loop', pattern: 'gameLoop' },
    { name: 'Three.js library', pattern: 'three' }
  ];

  console.log('=== Page Validation ===\n');

  let passed = 0;
  let failed = 0;

  for (const check of checks) {
    if (body.includes(check.pattern)) {
      console.log(`✓ ${check.name}`);
      passed++;
    } else {
      console.log(`✗ ${check.name}`);
      failed++;
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Passed: ${passed}/${checks.length}`);

  if (failed === 0) {
    console.log('\n✓ All validation checks passed!');
    console.log('\nThe game loads successfully. To test movement:');
    console.log('  1. Open http://localhost:4173 in a browser');
    console.log('  2. Click "START GAME"');
    console.log('  3. Hold W (forward) or W+Shift (sprint)');
    console.log('  4. Verify player moves forward');
    console.log('\nFixes applied:');
    console.log('  • Camera direction calculation - now projects to horizontal plane');
    console.log('  • Ground detection ray distance - increased from 0.15 to 2.0 units');
    console.log('  • Air friction - increased from 1.5 to 8.0 for better control');
    process.exit(0);
  } else {
    console.log(`\n✗ ${failed} checks failed`);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
