# ROOFTOP FLOW

A complete first-person rooftop parkour game built with Three.js, TypeScript, and Vite. All architecture, city buildings, materials, runner limbs, and audio are generated locally; there are no external asset or backend dependencies.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Click **Start Run** to capture the mouse.

```bash
npm run build    # Type-check and create a production build in dist/
npm run preview # Serve the production build
```

## Controls

| Input | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump / wall jump |
| Ctrl or C | Slide; hold beneath low ducts |
| E | Vault a red obstacle |
| R | Respawn at the latest checkpoint |
| Esc | Pause / release mouse |
| M | Toggle sound |

## The course

The point-to-point course has six sections: movement tutorial, rooftop jumps, slide ducts, a wall-run crossing, a combined traversal sequence, and a final sprint. Five mid-course checkpoints save progress during the current run. Falling below the city restores the latest checkpoint; crossing the red finish gantry records the run time and the best time in local storage.

Movement includes acceleration and momentum, air control, variable jump height, coyote time, jump buffering, slides with headroom checks and low-speed crawl recovery, vaulting, automatic ledge mantles, and duration-limited wall runs with kick-off jumps. Camera motion and mouse sensitivity are adjustable in the main menu.

## Headless validation

The Playwright test uses only headless Chromium and synthetic input. Pointer lock is simulated **before navigation**, while fullscreen and keyboard lock are explicitly disabled. It never captures desktop focus or real mouse/keyboard input.

The test covers startup, WebGL, menu/pause/finish flow, sprinting, jumping, vaulting, sliding, wall running, wall jumping, ledge recovery, checkpoints, falling, and local best-time persistence. Screenshots are written to `artifacts/`.

```bash
# One-time local browser install (PowerShell)
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers"
npx playwright install chromium

npm run test:headless
```

On macOS/Linux, use `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers npx playwright install chromium` for the one-time install.
