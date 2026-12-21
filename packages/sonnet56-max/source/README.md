# VERMILION · Rooftop Courier

An original first-person parkour game for the browser. You are a courier with one
package and six rooftops to cross. Follow the red.

Built with Three.js, TypeScript and Vite. The city, textures, billboards, sound
and music are all generated in code, so there are no asset files to download.

## Run it

Needs Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually <http://localhost:5173>), press **Start run**,
and the game captures your mouse. Press **Esc** to get it back.

| Command             | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Development server with hot reload             |
| `npm run build`     | Type-check, then build into `dist/`            |
| `npm run preview`   | Serve the built game                           |
| `npm test`          | Movement and course tests (no browser needed)  |
| `npm run typecheck` | TypeScript only                                |

## Controls

| Key           | Action                            |
| ------------- | --------------------------------- |
| `W A S D`     | Move (arrow keys work too)        |
| Mouse         | Look                              |
| `Shift`       | Sprint                            |
| `Space`       | Jump. Hold it to jump higher      |
| `C` or `Ctrl` | Slide                             |
| `E`           | Vault or climb                    |
| `R`           | Restart from the last checkpoint  |
| `Esc` / `P`   | Pause                             |

Mouse sensitivity, field of view, camera motion (full or reduced), volume, music
and fullscreen are under **Settings**.

## Moves

- **Momentum.** Sprinting builds up over a moment, and you keep your speed through
  jumps, vaults and slides.
- **Jumping** is forgiving: you can jump just after leaving an edge, and a jump
  pressed just before landing still happens.
- **Sliding** adds a burst of speed, fits under ducts, and can be jumped out of.
- **Wall running** starts when you jump alongside a tall wall at speed while
  holding `W`. It works on either side, lasts under two seconds, and `Space` kicks
  off. You can't climb by reattaching to the same wall.
- **Vaulting** carries you over waist-high obstacles with `E`. Jumping them works
  too.
- **Mantling** pulls you up if you face a ledge and hold `W` while in the air.

## The course

1. **The Depot**: sprint, vault, slide and a first jump
2. **Stepping Stones**: gaps, a beam and a climb
3. **Duct Alley**: slide, vault, slide
4. **The Long Wall**: wall run right, then left
5. **Crosswind**: everything chained together
6. **Last Light**: flat out to the drop point

Each section after the first starts with a checkpoint. Falling puts you back at
the latest one while the clock keeps running. Your best time is kept in the
browser.

## Browser notes

- Automated checks ran in headless Chrome. Firefox and Safari have not been tried.
- A web page can't stop `Ctrl+W` from closing the tab. Slide with `C`, or turn on
  fullscreen under Settings, where Chrome and Edge let the game capture it. During
  a run the browser also asks before leaving.

## Project layout

```
src/
  main.ts       starts the game
  game/         loop, fixed time step, input, settings, tuning numbers (config.ts)
  player/       movement, collision response, vault and mantle planning, camera, hands and legs
  world/        level data, collision world, checkpoints, course meshes, city, ambience
  render/       sky, haze, procedural materials and textures, speed blur
  ui/           menus and HUD
  audio/        synthesised sound and music
  styles/       CSS
tests/          headless movement tests and a scripted runner that completes the course
```

The simulation runs at a fixed 120 steps per second, independent of frame rate,
and has no dependency on the DOM or WebGL, which is why it can be tested in Node.
To change how movement feels, start in `src/game/config.ts`.
