// Capture gameplay stills at several points along the route.
import { spawn } from 'node:child_process'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
const { chromium } = await import(pathToFileURL('G:/scripts/parkour-bench/node_modules/playwright-core/index.mjs').href)
const HERE = dirname(fileURLToPath(import.meta.url))
const PORT = 5233, URL = `http://127.0.0.1:${PORT}/`
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const server = spawn('npx.cmd', ['vite','preview','--port',String(PORT),'--host','127.0.0.1','--strictPort'],
  { cwd: resolve(HERE,'..'), stdio:'ignore', shell:true })
for (let i=0;i<120;i++){ try { if ((await fetch(URL)).ok) break } catch {} await sleep(250) }
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true, args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] })
const page = await browser.newPage({ viewport:{width:1280,height:720} })
await page.addInitScript(() => {
  let locked=null
  Object.defineProperty(document,'pointerLockElement',{get:()=>locked,configurable:true})
  Element.prototype.requestPointerLock=function(){locked=this;document.dispatchEvent(new Event('pointerlockchange'))}
  document.exitPointerLock=function(){locked=null;document.dispatchEvent(new Event('pointerlockchange'))}
})
await page.goto(URL,{waitUntil:'load'})
await page.waitForFunction(()=>!!window.__ROOFTOP_FLOW__)
await sleep(800)
await page.screenshot({ path: resolve(HERE,'shot-0-menu.png') })

const SPOTS = [
  ['1-start',      -6, 40.0,  0,  -Math.PI/2, -0.05],
  ['2-vault',       9, 40.0,  0,  -Math.PI/2, -0.08],
  ['2b-bridge',   42, 40.0, -6,  -Math.PI/2 - 0.5, -0.12],
  ['2c-below',    60, 40.0,  0,  -Math.PI/2 + 1.6, -0.85],
  ['3-ducts',     140, 38.5,  7,  -Math.PI/2, -0.05],
  ['4-wallrun',   186, 38.0,  5.6,-Math.PI/2, -0.02],
  ['5-combo',     236, 34.0,  4,  -Math.PI/2, -0.06],
  ['6-descent',   336, 28.0,  2,  -Math.PI/2, -0.04],
  ['7-wallrun3',  414, 25.5,  9.6,-Math.PI/2, -0.02],
  ['8-finish',    602, 15.0, 10,  -Math.PI/2, -0.03],
  ['8b-gate',    606, 15.0, 10,  -Math.PI/2,  0.02],
  ['9-look-down', 150, 38.5,  7,  -Math.PI/2, -0.95],
]
await page.evaluate(()=>{ window.__ROOFTOP_FLOW__.startRun() })
await sleep(400)
for (const [name,x,y,z,yaw,pitch] of SPOTS) {
  await page.evaluate(([x,y,z,yaw,pitch])=>{
    const g = window.__ROOFTOP_FLOW__
    g.debug.teleport(x,y,z,yaw)
    g.debug.player.killY = y - 11
    g.debug.camera.yaw = yaw
    g.debug.camera.pitch = pitch
  }, [x,y,z,yaw,pitch])
  await sleep(500)
  await page.screenshot({ path: resolve(HERE, `shot-${name}.png`) })
}
await browser.close(); server.kill()
console.log('shots written')
