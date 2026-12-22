/**
 * The intended route through the course, as bot waypoints. Used by the course tests and
 * handy as documentation of how the level is meant to be run.
 */
import type { BotStep } from './sim.ts';

export const ROUTE: BotStep[] = [
  // ---- Section 1: warm-up roof
  { x: 0, z: -12.3, on: 'vault', note: 'vault the red-capped unit' },
  { x: 0, z: -27.4, on: 'slide', hold: 0.7, note: 'slide under the first rack' },
  { x: 0, z: -49.7, on: 'jump', note: 'short gap to roof B' },
  // ---- Section 2: rooftops
  { x: 0, z: -70.7, on: 'jump', note: 'gap to roof B2 (down 0.8)' },
  { x: 0, z: -91.7, on: 'jump', note: 'gap to roof C (up 0.8)' },
  { x: -1.5, z: -102.5 },
  { x: -7.2, z: -107, r: 0.5, note: 'onto the beam' },
  { x: -21.6, z: -107, r: 0.5 },
  { x: -38.7, z: -107, on: 'jump', note: 'long gap to roof E (down 2.2)' },
  { x: -61.3, z: -108, on: 'jump', note: 'jump at the ledge, pull up onto roof F' },
  // ---- Section 3: underpass
  { x: -75.4, z: -108, on: 'slide', hold: 0.6 },
  { x: -86.9, z: -108, on: 'slide', hold: 0.8 },
  { x: -100.4, z: -108, on: 'slide', hold: 0.95, note: 'one long slide under the double rack' },
  { x: -112, z: -110.6 },
  { x: -116.4, z: -111.2, on: 'slide', hold: 0.9, note: 'the tunnel' },
  // ---- Section 4: the wall (wall on the right)
  { x: -129.5, z: -113.5 },
  { x: -134.6, z: -114.3, on: 'jump', note: 'jump onto the red wall' },
  { x: -144.6, z: -114.6, r: 0.5, on: 'walljump', note: 'leap off towards roof G' },
  // ---- Section 5: crossflow
  { x: -155, z: -109 },
  { x: -162.5, z: -108, on: 'slide', hold: 0.6 },
  { x: -171, z: -109.5 },
  { x: -174.5, z: -114.7, on: 'jump', note: 'gap to roof H (down 1.4)' },
  { x: -175.5, z: -128.7, on: 'vault', note: 'vault the low wall' },
  { x: -181.5, z: -144 },
  { x: -183.2, z: -152.7, on: 'jump', note: 'jump onto the second red wall' },
  { x: -183.6, z: -162.4, r: 0.5, on: 'walljump' },
  { x: -178, z: -170.5 },
  { x: -176, z: -175.7, on: 'slide', hold: 0.6 },
  { x: -175, z: -194.7, on: 'jump', note: 'jump and pull up onto roof J' },
  // ---- Section 6: home run
  { x: -175.4, z: -206 },
  { x: -171, z: -210.6, r: 0.8 },
  { x: -160, z: -211, note: 'run off the lane, grab the zip line' },
  { x: -84, z: -215 },
  { x: -64.3, z: -215, on: 'jump' },
  { x: -40.3, z: -215, on: 'jump' },
  { x: -18.3, z: -215, on: 'jump', note: 'gap to roof O (up 0.6)' },
  { x: 2.7, z: -215, on: 'jump', note: 'the last drop' },
  { x: 29, z: -215, note: 'through the finish gate' },
];

/** Index into ROUTE at which a player respawning at each checkpoint picks the route up. */
export const ROUTE_START = [0, 3, 5, 8, 10, 15, 18, 26, 29, 32];
