# Vermilion Line

A first-person rooftop parkour game for desktop Chrome, Firefox and Edge. You are a courier running a package to the red signal mast. Built with Three.js, TypeScript and Vite. All art and sound are procedural.

## Install and run

Needs a recent Node.js (22.18 or newer; `npm test` runs TypeScript directly).

```bash
npm install
npm run dev       # development server, open the printed URL
npm run build     # type-check and produce dist/
npm run preview   # serve the production build
npm test          # headless course test
```

Add `?debug` to the URL to expose the game object as `window.__game` for automated testing.

## Controls

| Key | Action |
|---|---|
| W A S D (or arrows) | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump, hold for height |
| C / Ctrl | Slide. Prefer C: browsers reserve Ctrl+W and pages cannot block it |
| E | Vault |
| R | Restart from checkpoint |
| Esc / P | Pause |

Click Resume (or the game view) to capture the mouse again; browsers require a click.

- Wall run: jump alongside a long wall, look along it and hold W. Jump again to kick off.
- Cable: jump into the red cable to ride it; jump or slide to let go.
- Springboard: jump while standing on the red board.
- Ledges: jump at an edge above you while holding W to pull yourself up. Walking off a roof without jumping only catches a ledge you have barely dropped below.
- A tap of C / Ctrl gives a short slide; hold it to slide longer.

Mouse sensitivity, volume and "Reduce camera motion" are in the main and pause menus. Settings and best time are stored in `localStorage`.

## Course

1. Warm-up roof: run, vault the barrier, slide under the duct, jump the gap.
2. Rooftop jumps: several roofs at different heights and a narrow service bridge.
3. Duct yard: chain slides between air units.
4. The long wall: a gap that can only be crossed with a wall run.
5. Combination (turning west): vault, wall run, slide, climb a ledge.
6. Home stretch: ride the cable, use the springboard, vault and jump.
7. The left wall: vault, slide, then a wall run with the wall on your left.
8. High line: climb, slide, vault, a last springboard and the finish.

A clean run takes a little over a minute. Checkpoints sit between the major sections. Falling off respawns you at the latest one.

## Architecture

```
src/
  main.ts          entry point
  config.ts        every movement tunable
  core/            input (pointer lock, per-step intents), math helpers
  game/            Game (fixed 120 Hz loop, wiring), GameState (phase, timer format, persistence)
  player/          controller, physics, parkour detection, camera, body, shared types
  world/           level data, collision, checkpoints, level view, city skyline, sky and lighting
  ui/              HUD and menus
  audio/           synthesized sound
  styles/          main.css
tests/             headless course test
```

The level is pure data and the simulation has no rendering or DOM dependency, so the course can be run headlessly. Rendering interpolates between fixed steps.
