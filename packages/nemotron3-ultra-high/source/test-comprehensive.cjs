const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));
  
  await page.goto('http://localhost:8080', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));
  
  // Click Start Game button
  await page.click('#btn-start');
  await new Promise(r => setTimeout(r, 1000));
  
  // Helper to get state and position
  const getStatus = async () => {
    return await page.evaluate(() => {
      const game = window.game;
      if (!game) return null;
      const player = game.getPlayer();
      const physics = player.getPhysics();
      return {
        state: physics.getState(),
        position: player.getPosition(),
        isGrounded: physics.isOnGround(),
        velocity: player.getVelocity()
      };
    });
  };
  
  // Check initial state (t=0)
  let status = await getStatus();
  console.log('t=0:', JSON.stringify(status));
  
  // Wait 0.5s - no input
  await new Promise(r => setTimeout(r, 500));
  status = await getStatus();
  console.log('t=0.5 (no input):', JSON.stringify(status));
  
  // Wait 0.5s more - no input
  await new Promise(r => setTimeout(r, 500));
  status = await getStatus();
  console.log('t=1.0 (no input):', JSON.stringify(status));
  
  // Test jump at t=1.0
  await page.keyboard.down('Space');
  await new Promise(r => setTimeout(r, 100));
  await page.keyboard.up('Space');
  await new Promise(r => setTimeout(r, 500));
  status = await getStatus();
  console.log('t=1.6 (after jump):', JSON.stringify(status));
  
  await new Promise(r => setTimeout(r, 500));
  status = await getStatus();
  console.log('t=2.1 (after landing):', JSON.stringify(status));
  
  // Now sprint forward - W + Shift
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  
  // Check at intervals
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 500));
    status = await getStatus();
    console.log(`t=${2.6 + i * 0.5}:`, JSON.stringify(status));
    
    // Check if player fell out (y < -10)
    if (status && status.position.y < -10) {
      console.log('Player fell out, checking respawn...');
      await new Promise(r => setTimeout(r, 1000));
      status = await getStatus();
      console.log('After respawn:', JSON.stringify(status));
      break;
    }
  }
  
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  
  console.log('Errors:', errors);
  
  await browser.close();
})();