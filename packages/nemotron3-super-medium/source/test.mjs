import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  // Listen for console errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', err => {
    errors.push(err.toString());
  });
  
  await page.goto('http://localhost:8080');
  
  // Wait for the start button to be visible and click it via evaluate
  await page.waitForSelector('#start-btn', { visible: true });
  await page.evaluate(() => {
    document.getElementById('start-btn').click();
  });
  
  // Wait for the menu to disappear (optional)
  await page.waitForSelector('#menu', { hidden: true });
  
  // Press and hold W and Shift for 2 seconds
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  
  await new Promise(r => setTimeout(r, 2000));
  
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  
  // Wait a bit more to see if anything happens
  await new Promise(r => setTimeout(r, 1000));
  
  // Check for errors
  if (errors.length > 0) {
    console.error('Errors detected:', errors);
    process.exit(1);
  } else {
    console.log('No errors detected.');
  }
  
  await browser.close();
})();
