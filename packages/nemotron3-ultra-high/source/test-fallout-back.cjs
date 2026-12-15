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
  
  // Run backward (S key) to fall off the edge at z=-20 - no obstacles in that direction
  await page.keyboard.down('KeyS');
  await page.keyboard.down('ShiftLeft');
  
  let fellOut = false;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 500));
    const status = await getStatus();
    console.log(`t=${i * 0.5}:`, JSON.stringify(status));
    
    // Check if player fell out (y < -10)
    if (status && status.position.y < -10) {
      console.log('Player fell out, checking respawn...');
      fellOut = true;
      await new Promise(r => setTimeout(r, 2000));
      const afterRespawn = await getStatus();
      console.log('After respawn:', JSON.stringify(afterRespawn));
      break;
    }
  }
  
  await page.keyboard.up('KeyS');
  await page.keyboard.up('ShiftLeft');
  
  if (!fellOut) {
    console.log('Player did not fall out - checking position');
    const finalStatus = await getStatus();
    console.log('Final:', JSON.stringify(finalStatus));
  }
  
  console.log('Errors:', errors);
  
  await browser.close();
})();