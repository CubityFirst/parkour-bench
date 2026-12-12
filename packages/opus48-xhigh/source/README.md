# ROOFTOP FLOW

A fast, fluid, first-person **rooftop parkour game** built with **Three.js + TypeScript + Vite**, inspired by the movement and visual language of Mirror's Edge.

Sprint, jump, slide, vault, mantle and wall-run across a bright, minimalist futuristic city of white rooftops, blue glass towers and striking red *runner-vision* accents. Chain moves together, keep your momentum, hit the checkpoints and beat your best time to the finish line.

![White rooftops, blue sky, red route markers](reference/ref-2-rooftop.png)

---

## Quick start

```bash
npm install
npm run dev
```

Then open the printed local URL (default <http://localhost:5173>) in a modern desktop browser (Chrome, Edge or Firefox). Click **START** and then click the screen to lock the mouse.

To produce an optimized production build:

```bash
npm run build      # type-checks then bundles to dist/
npm run preview    # serve the production build locally
```

---

## Controls

| Key | Action |
|---|---|
| **W A S D** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for higher) / wall-jump |
| **Ctrl / C** | Slide |
| **E** | Vault / interact |
| **R** | Restart from last checkpoint |
| **Esc** | Pause / release mouse |

### Movement tips

- **Sprint before you jump.** Horizontal momentum is preserved in the air, so a running jump carries much further than a standing one.
- **Slide** (Ctrl while sprinting) to keep speed through low gaps and under red ducts — you can jump straight out of a slide.
- **Wall-run** by jumping toward a tall **red wall** while moving fast and airborne. You stick to it briefly; press **Space** to launch off toward the next rooftop. Red walls mark the gaps you *cannot* clear with a normal jump.
- **Mantle** ledges automatically — if you come up just short of a rooftop edge while falling, you'll grab and pull up.
- **Vault** low obstacles with **E** (or just sprint into them) to flow over without losing speed.
- **Red** always means *this is part of the route* — pipes, ramps, ducts, doors, wall-run surfaces and the finish marker.

Falling off the rooftops respawns you at your latest checkpoint. Your best time is saved locally in your browser.

---

## Project structure

```
src/
  main.ts                     app entry point
  game/
    Game.ts                   top-level orchestration + fixed-timestep loop
    GameState.ts              game state machine + run timer + best time
    Input.ts                  keyboard / mouse / pointer-lock input
  player/
    PlayerController.ts        player state, movement integration, move dispatch
    PlayerPhysics.ts           constants + collide-and-slide + probes/raycast
    ParkourSystem.ts           slide / wall-run / vault / mantle state machines
    FirstPersonCamera.ts       camera rig, smooth look + procedural effects
    PlayerBody.ts              subtle first-person legs / arms
  world/
    Level.ts                   builds meshes, colliders, checkpoints, finish
    LevelData.ts               data-driven definition of the six-section level
    CityGenerator.ts           instanced background skyline
    CollisionWorld.ts          collider store + broadphase + queries
    Checkpoints.ts             checkpoint + finish trigger volumes
  ui/
    HUD.ts                     crosshair, timer, hints, checkpoint toasts
    Menu.ts                    main menu, pause, finish, settings
  audio/
    AudioManager.ts            Web Audio procedural sound effects
  styles/
    main.css                   menus, HUD and overlays
```

## Technical notes

- **Fixed-timestep physics** (120 Hz) decoupled from rendering for frame-rate-independent movement and reliable collision.
- **Custom AABB collide-and-slide** with sub-stepping to prevent high-speed tunnelling, plus ray/box probes for wall-running, vaulting and ledge mantling.
- **Momentum-based controller**: acceleration/friction model, air control, variable jump height, coyote time and jump buffering.
- **Procedural geometry and materials** only — no external models or textures. Shared geometries/materials and instanced background buildings keep draw calls low.
- **Procedural audio** via the Web Audio API — no audio files to download.

All assets, geometry and level design are original and inspired by the genre rather than recreating any copyrighted game content.
