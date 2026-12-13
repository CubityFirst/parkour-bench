# ROOFTOP FLOW

A compact, complete first-person rooftop parkour game for the browser, inspired by the
movement language of *Mirror's Edge*. Everything — the city, textures, signage and sound —
is generated procedurally at runtime. There are no external models, images, fonts or APIs.

**Run it**

```bash
npm install
npm run dev
```

Open the local URL Vite prints (normally `http://127.0.0.1:5173`). Click **START RUN**, then
click again if the browser asks to capture your mouse.

For a production check:

```bash
npm run build
npm run preview
```

---

## Controls

| Input | Action |
| --- | --- |
| `W A S D` | Run |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for more height) |
| `Ctrl` / `C` | Slide |
| `E` | Vault / interact |
| `R` | Restart from last checkpoint |
| `Esc` | Pause / release mouse |

**Movement notes**

* Sprint speed carries into jumps and slides. You do not need to re-accelerate after a clean landing.
* Run off a roof and you retain the ability to jump for a short coyote window.
* Jumping while touching a wall and moving fast auto-attaches to it. Jump again to kick off.
* Landing just short of a ledge while holding forward mantles you up automatically.
* Press `E` next to the red vault barriers (or the red vent on the combination roof).
* The red band on the glass towers marks a wall-run surface.

---

## The level

One original 60–120 second route across a white rooftop district:

1. **First Steps** — sprint, jump, the first vault and a low slide gate.
2. **Rooftop Jumps** — the 3.5–6 m gaps between the start roofs, marked in red.
3. **Duck & Flow** — two low ventilation ducts over the F roof.
4. **Wall Run** — a 10.5 m gap that needs the red band on the neighbouring glass tower.
5. **The Combination** — a launch ledge, vault, low slide and a second wall run.
6. **Final Sprint** — four fast hops to the red finish arch.

There are five checkpoints including the start; falling anywhere resets you to the last one.
The route timer, best time (saved in `localStorage`), falls and completion are shown on the
HUD and the finish card.

---

## Project structure

```
src/
  main.ts                     entry point
  game/Game.ts                loop, phases, checkpoints, finish, camera sequencing
  game/GameState.ts           settings / best-time persistence, run state
  game/Input.ts               keyboard, pointer lock, virtual input for headless tests
  player/PlayerController.ts  fixed-timestep movement state machine
  player/PlayerPhysics.ts     axis-separated AABB character collision
  player/FirstPersonCamera.ts camera feedback: bob, FOV, lean, land, vault
  player/PlayerBody.ts        low-poly first-person body feedback
  world/Level.ts              level layout, architecture, route dressing
  world/CollisionWorld.ts     static solid boxes, raycasts, support queries
  world/CityGenerator.ts      instanced background city + landmarks
  world/Props.ts              procedural AC units, ducts, signs, flags, checkpoints
  world/Materials.ts          shared materials
  world/Textures.ts           procedural sky, concrete, glass, signage textures
  ui/HUD.ts                   in-game HUD and transient feedback
  ui/Menu.ts                  menus, controls, settings, finish screen
  audio/AudioManager.ts       procedural Web Audio sound effects and ambience
  styles/main.css             interface and presentation
```

The collision world is entirely axis-aligned boxes. Rooftops are the top faces of building
volumes, which keeps ground checks, wall runs, ledge detection and vaulting predictable.
Movement runs at a fixed 120 Hz and is resolved in small substeps so high speeds cannot tunnel
through geometry.

---

## Verification

The `tests/` folder contains headless Chrome checks. They use `playwright-core` with the
system browser and are isolated:

* Chrome runs **headless** and never takes desktop focus.
* **Pointer lock is simulated before navigation** via an init script.
* Fullscreen and keyboard lock are disabled.
* No real mouse or keyboard input is captured; gameplay input uses the `window.__parkour`
  virtual-input API exposed by `?test=1`.

```bash
npm run dev                 # in one terminal
node tests/headless.mjs     # boot, menu, spawn, sprint screenshots
node tests/mechanics.mjs    # vault, jump, slide, wall run, wall jump, mantle, checkpoints, respawn
node tests/route.mjs        # every gap and both wall runs, plus finish screenshots
node tests/ui.mjs           # menus, controls, pause, settings, finish, restart flows
node tests/pointerlock.mjs  # real pointer-lock pause/resume path
```

Screenshots are written to `tests/shots/`. If Chrome is not installed in the default
Windows location, pass `CHROME_PATH` (for example
`$env:CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`).
Set `GAME_URL` to test a production preview instead of the dev server.

---

## Technical notes

* **Rendering:** Three.js WebGLRenderer, ACES filmic tone mapping, sRGB output, PCF soft
  shadows, a 1536×768 procedural equirectangular sky, fog and a PMREM environment map.
* **Performance:** the background city, its rooftop caps and a dense street-level layer are
  instanced; all static opaque rooftop props are merged into one mesh per material at build
  time. The scene is ~30k triangles and a few hundred draw calls.
* **Collision:** coyote time, jump buffering, variable jump height, stance-aware AABB height,
  headroom checks, wall-run attachment/cooldowns and scripted vault/mantle paths.
* **Sound:** footsteps, jump, land, slide loop, wind, wall-run, wall jump, vault, mantle,
  checkpoint and finish cues are synthesized with oscillators and filtered noise.

The level, city layouts, signage, character styling and all procedural textures are original
work created for this project. No assets or level geometry from any existing game are used.
