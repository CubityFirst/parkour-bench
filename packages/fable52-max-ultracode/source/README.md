# SKIPSTOP

*Skip the streets. Stop the clock.*

A first-person rooftop parkour time trial for desktop browsers. Calder is a city built so tall that
its streets are lost under a permanent sea haze, so its newest transit line carries no vehicles:
Line M, "the Skipstop", is a marked express route across the roof decks, and its timetable is set
on foot. You are the line's pace-setter, running the first service of the morning from Stop 01 to
the Terminus. One course, nine stops, about a minute if you keep your speed.

Built with Three.js, TypeScript and Vite. Movement, collision and the camera are custom code; there
is no physics engine and there are no downloaded assets (every texture and sound is generated when
the game starts).

## Run it

You need Node.js 22.12 or newer, or a Node 20 from 20.19 on (not Node 21). That is what Vite 8
supports.

```bash
npm install
npm run dev
```

Vite prints a local address (normally http://localhost:5173). Open it in a desktop browser with a
mouse and keyboard, press **Start Game**, and click the view if the browser asks for the mouse.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks the project and writes the production build to `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm test` | Tests that need no browser: the frame-rate watch, then movement and collision on the simulation |
| `npm run verify` | Course check: a bot that only uses player inputs runs the whole line, from every stop, at several tick rates and with human-sized errors |

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for a higher jump); push off during a wall run |
| `C` or `Ctrl` | Slide |
| `E` | Vault or climb the obstacle in front of you |
| `R` | Back to the last stop |
| `Backspace` | Restart the run |
| `Esc` | Pause |

Mouse sensitivity and camera motion (full, reduced or off) are on the main menu; field of view,
volume, invert Y, always sprint, graphics quality and fullscreen are under **More settings**.
Graphics quality starts at High and steps down by itself on a machine that cannot hold the frame
rate (more than a third of its frames slower than 40 a second, for about eight seconds); a level
you pick yourself is kept.

## Reading the line

One colour is reserved for the route: Service Magenta with white marks. It appears on nothing
else, and the pattern of the white mark tells you what to do with the thing it is painted on.

| Mark | Meaning |
| --- | --- |
| Dashes along the direction of travel | Go **along** this: wall-run boards, narrow bridges, run-up lanes |
| One bar across the top | Go **over** this: vault it or climb it |
| A fringe of ticks hanging from the lower edge | Go **under** this: slide |
| A ring | Go **through** or arrive: doorways, the stops, the Terminus |

A magenta strip with white keys at a gap in a parapet is a launch point: jump from it. Every stop
has a numbered magenta totem beside the line; falling off the line returns you to the last stop
you passed, and the clock keeps running.

## Moves

- **Sprint and momentum.** Keeping your speed and chaining moves builds extra pace beyond the
  sprint; a heavy landing or a bump spends it.
- **Jump.** Hold for height, tap for a short hop. A jump pressed just before landing or just after
  running off an edge still counts.
- **Slide.** Needs running speed. Lower profile for ducts and vents; holding slide as you land
  keeps your speed after a long drop. Keep the key down and you stay low when the slide runs out.
- **Wall run.** Jump, then travel along a wall beside you. It lasts about a second and a half and
  ends lower than it started. `Space` pushes off.
- **Vault.** `E` in front of a waist-high obstacle carries you over without losing speed.
- **Ledge grab.** If a jump comes up a little short, pushing into the edge pulls you up.

## Project layout

```
index.html            page shell
src/main.ts           entry point
src/core/             maths helpers, palette, settings, game metadata
src/game/             Game (loop and wiring), Input, GameState, RenderPipeline, FrameRateWatch
src/player/           PlayerController, PlayerPhysics, ParkourSystem, FirstPersonCamera, PlayerBody, Tuning
src/world/            Level and course sections, LevelBuilder, CollisionWorld, WorldRenderer,
                      CityGenerator, Environment, Sky, Materials, Checkpoints
src/audio/            AudioManager and the generated sounds (Web Audio)
src/ui/               Menu and HUD (HTML and CSS)
src/styles/main.css   all styling
src/dev/              console handle for automated checks (loaded only with ?debug)
tools/                the tests and the course check
screenshots/          three pictures: the menu, a wall run, the finish screen
```

The movement is tuned in `src/player/Tuning.ts`. The course is data: six section files under
`src/world/course/` written with `LevelBuilder` (`Kit.ts` holds the pieces they share, `Dressing.ts`
the scenery around the line), so a gap or an obstacle can be retuned in one place and checked with
`npm run verify`.

## How it works, briefly

- The simulation runs at a fixed 120 Hz and is deterministic; rendering interpolates between ticks,
  so movement feels the same at any frame rate.
- The world is made of axis-aligned boxes. The player is a box swept against them one axis at a
  time, with a spatial grid as the broad phase. What you see is what you collide with: there are no
  invisible walls.
- Best time and settings are stored in the browser's local storage.
- Opening the page with `?debug` exposes `window.__game` for scripted checks.
