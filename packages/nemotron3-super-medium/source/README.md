# ROOFTOP FLOW - Parkour Game

A 3D first-person parkour game inspired by Mirror's Edge, built with Three.js and TypeScript.

## Features

- First-person parkour gameplay
- Movement: WASD for movement, mouse for looking
- Sprint: Shift key
- Jump: Space bar
- Slide: Ctrl/C key
- Vault: E key
- Restart from checkpoint: R key
- Pause/Unpause: Esc key
- Pointer lock for immersive gameplay
- HUD with timer
- Menu and finish screens
- Simple rooftop-level platforming

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

## Development

To start the development server:
```bash
npm run dev
```

Then open your browser to http://localhost:5173

## Building

To build the game for production:
```bash
npm run build
```

The built files will be in the `dist/` directory.

## Preview

To preview the built game:
```bash
npm run preview
```

## Gameplay

- Use WASD to move around
- Hold Shift to sprint
- Press Space to jump
- Hold Ctrl to slide
- Press E to vault over small obstacles
- Press R to restart from the last checkpoint
- Press Esc to pause/unpause the game
- Click the screen to lock the pointer for first-person controls

## Design

This game implements a simplified parkour system with:
- Basic physics and collision detection
- First-person camera with mouse look
- Simple level geometry
- Checkpoint system
- Timer and HUD

The visual style features bright white architecture with red accent colors for navigation cues, inspired by Mirror's Edge.

## Implementation Details

Built with:
- Three.js for 3D rendering
- TypeScript for game logic
- Vite for development and bundling
- HTML/CSS for UI overlays

## Notes

This is a foundational implementation that demonstrates core parkour mechanics. It can be expanded with more advanced features like:
- Wall running
- Ledge recovery
- More sophisticated collision detection
- Enhanced visual effects
- Audio feedback
- More complex level design

---
Created as part of the Parkour Bench benchmark.