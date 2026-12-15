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
  
  // Sprint forward off the edge - the first roof is 40 units long in Z
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  
  let fellOut = false;
  for (let i = 0; i < 50; i++) {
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
    
    // If player passed the first roof (z > 45) and is still grounded, continue
    if (status && status.position.z > 45 && status.isGrounded) {
      console.log('Reached next roof, continuing...');
    }
  }
  
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  
  if (!fellOut) {
    console.log('Player did not fall out - test the gap between roofs');
    // Keep sprinting to fall through the gap
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 500));
      const status = await getStatus();
      console.log(`t=${25 + i * 0.5}:`, JSON.stringify(status));
      
      if (status && status.position.y < -10) {
        console.log('Player fell out at gap, checking respawn...');
        await new Promise(r => setTimeout(r, 2000));
        const afterRespawn = await getStatus();
        console.log('After respawn:', JSON.stringify(afterRespawn));
        break;
      }
    }
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
  }
  
  console.log('Errors:', errors);
  
  await browser.close();
})();