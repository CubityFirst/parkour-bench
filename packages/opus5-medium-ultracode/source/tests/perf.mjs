// Report draw calls, triangles and programs for one rendered frame.
import { spawn } from 'node:child_process'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
const { chromium } = await import(pathToFileURL('G:/scripts/parkour-bench/node_modules/playwright-core/index.mjs').href)
const HERE = dirname(fileURLToPath(import.meta.url))
const PORT = 5234, URL = `http://127.0.0.1:${PORT}/`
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
await page.evaluate(()=>{ window.__ROOFTOP_FLOW__.startRun() })
await sleep(1500)
const info = await page.evaluate(() => {
  const g = window.__ROOFTOP_FLOW__
  // Reach the private renderer through the scene graph stats three keeps.
  const r = Object.values(g).find(v => v && v.info && v.info.render)
  let meshes = 0, objects = 0
  const scene = Object.values(g).find(v => v && v.isScene)
  scene.traverse(() => objects++)
  scene.traverse(o => { if (o.isMesh) meshes++ })
  return {
    calls: r.info.render.calls, triangles: r.info.render.triangles,
    programs: r.info.programs.length, geometries: r.info.memory.geometries,
    textures: r.info.memory.textures, meshes, objects,
  }
})
console.log(JSON.stringify(info, null, 2))
await browser.close(); server.kill()
