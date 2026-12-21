import type { Zipline } from '../player/ParkourSystem.ts';
import type { FacadeStyle } from './Facades.ts';
import type { CollisionWorld } from './CollisionWorld.ts';

/**
 * The route as plain data: what stands where, and how it is meant to be used.
 * Level.ts turns the pieces into meshes and addColliders() into collision, so
 * what the player sees and what they touch always come from the same numbers.
 *
 * Map: the run heads north (-z), turns east at the vent field, north again
 * through the switchback, then flies west along the zipline to the finish.
 */

/** Streets are this far down; every building stands on them. */
export const STREET_Y = -90;

/** Openings in the parapet on one side of a roof, as [from, to] along that side. */
type Openings = readonly (readonly [number, number])[];

export interface Roof {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
  style: FacadeStyle;
  /** Parapet openings per side; 'none' leaves the whole side open. */
  open?: { north?: Openings | 'none'; south?: Openings | 'none'; east?: Openings | 'none'; west?: Openings | 'none' };
  /** Building sides that can be wall-run. */
  wallRun?: boolean;
  /** Stands on another roof instead of on the street. */
  base?: number;
}

interface Placed {
  x: number;
  y: number;
  z: number;
  yaw?: number;
}

type Accent = 'none' | 'red';

export type Piece = Placed & (
  // Solid
  | { kind: 'acUnit'; w: number; h: number; d: number; accent?: Accent; variant?: number }
  | { kind: 'ventBox'; w: number; h: number; d: number; accent?: Accent }
  | { kind: 'vaultBlock'; w: number; h: number; d: number }
  | { kind: 'overheadDuct'; w: number; clearance: number; h: number; d: number; accent?: Accent }
  | { kind: 'ductTunnel'; w: number; clearance: number; h: number; d: number; accent?: Accent }
  | { kind: 'stairHut'; w: number; h: number; d: number; door: 'red' | 'white'; doorSide: 'front' | 'back' }
  | { kind: 'redRamp'; w: number; h: number; d: number }
  | { kind: 'gangway'; w: number; length: number }
  | { kind: 'parapet'; length: number; h: number; thickness: number }
  | { kind: 'railing'; length: number; h: number; color?: 'white' | 'red' | 'metal' }
  | { kind: 'skylight'; w: number; h: number; d: number }
  | { kind: 'waterTank'; r: number; h: number }
  | { kind: 'planter'; w: number; h: number; d: number }
  | { kind: 'zipTower'; h: number }
  | { kind: 'zipPost'; h: number }
  | { kind: 'finishGate'; w: number; h: number }
  | { kind: 'chimneyStack'; h: number }
  // Markings and decoration the player cannot bump into
  | { kind: 'wallPanelRun'; length: number; h: number; wallOn?: 'left' | 'right' }
  | { kind: 'ledgeTrim'; length: number }
  | { kind: 'takeoffMark'; w: number }
  | { kind: 'landingMark'; w: number }
  | { kind: 'checkpointPad'; w: number }
  | { kind: 'finishPad'; w: number; d: number }
  | { kind: 'solarRow'; w: number; d: number }
  | { kind: 'antennaMast'; h: number }
  | { kind: 'satelliteDish'; r: number }
  | { kind: 'billboard'; w: number; h: number; palette: 'blue' | 'orange' | 'yellow' | 'white'; design: number }
  | { kind: 'flagPole'; h: number; color: 'red' | 'white' | 'orange' }
  | { kind: 'roofHatch' }
  | { kind: 'cableTray'; length: number }
);

export interface Checkpoint {
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Crossing this box activates the checkpoint. */
  trigger: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface HintZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  keys: string[];
  text: string;
}

const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
/** Heading of the zipline, so the approach runs straight under it. */
const ALONG_CABLE = WEST - 0.465;

const PARAPET_HEIGHT = 0.6;
const PARAPET_THICKNESS = 0.34;

export const ROOFS: readonly Roof[] = [
  // 1 - Tutorial: two halves of one block, split by an alley.
  { minX: -10, maxX: 10, minZ: -20, maxZ: 8, top: 0, style: 'strips', open: { north: [[-4, 4]] } },
  { minX: -10, maxX: 10, minZ: -60, maxZ: -24, top: -0.6, style: 'panel', open: { south: [[-5, 5]], north: [[-4, 5]] } },
  // 2 - Rooftop jumps, each gap longer than the last.
  { minX: -7, maxX: 9, minZ: -82, maxZ: -64.8, top: -1.2, style: 'grid', open: { south: [[-5, 6]], north: [[-1, 7]] } },
  { minX: -5, maxX: 11, minZ: -106.5, maxZ: -85.8, top: 0.7, style: 'panel', open: { south: 'none', north: [[-1, 8]] } },
  { minX: -4, maxX: 13, minZ: -128.5, maxZ: -112.1, top: -2.4, style: 'strips', open: { south: [[-2, 9]], north: [[0, 8]] } },
  { minX: -6, maxX: 12, minZ: -154.5, maxZ: -136.6, top: -3, style: 'curtain', open: { south: [[-3, 10]], north: [[2, 4.4]] } },
  // 3 - Vent field.
  { minX: -6, maxX: 52, minZ: -196.5, maxZ: -170.5, top: -3, style: 'strips', open: { south: [[2, 4.4]], east: [[-187.4, -181.5]] } },
  // 4 - Glass wall and the roof behind it.
  { minX: 53, maxX: 68, minZ: -204.5, maxZ: -187.5, top: 10, style: 'curtain', wallRun: true },
  { minX: 67, maxX: 92, minZ: -187.4, maxZ: -162.5, top: -4.5, style: 'grid', open: { west: [[-187.4, -178.5]], north: [[77, 89]] } },
  // 5 - Switchback.
  { minX: 74, maxX: 92, minZ: -210.5, maxZ: -193, top: -4.5, style: 'panel', open: { south: [[77, 89]], north: [[78, 85.7]] } },
  { minX: 86, maxX: 98, minZ: -223.5, maxZ: -211.5, top: 6, style: 'panel', wallRun: true },
  { minX: 68, maxX: 80.5, minZ: -235.5, maxZ: -220.5, top: 6, style: 'panel', wallRun: true },
  { minX: 74, maxX: 96, minZ: -278.5, maxZ: -236, top: -5.5, style: 'strips', open: { south: [[76, 92]], west: 'none', north: 'none', east: 'none' } },
  { minX: 74, maxX: 96, minZ: -278.5, maxZ: -258.5, top: -3.4, style: 'panel', base: -5.5, open: { south: 'none', north: 'none', west: 'none', east: 'none' } },
  { minX: 74, maxX: 96, minZ: -278.5, maxZ: -270, top: -1.3, style: 'panel', base: -3.4, open: { south: 'none', west: [[-277.6, -274.6]] } },
  // 6 - Final sprint.
  { minX: -16, maxX: 14, minZ: -326.5, maxZ: -298.5, top: -18, style: 'grid', open: { east: [[-315.5, -301.5]], west: [[-317.5, -307.5]] } },
  { minX: -42, maxX: -21.5, minZ: -324.5, maxZ: -302.5, top: -19.2, style: 'strips', open: { east: [[-318.5, -306.5]], west: [[-317.5, -307.5]] } },
  { minX: -69, maxX: -48, minZ: -322.5, maxZ: -300.5, top: -20.6, style: 'curtain', open: { east: [[-318.5, -306.5]], west: [[-316.5, -307.5]] } },
  { minX: -106, maxX: -77.5, minZ: -326.5, maxZ: -298.5, top: -22.6, style: 'panel', open: { east: [[-320.5, -304.5]], west: [[-317.5, -307.5]] } },
  { minX: -158, maxX: -112.5, minZ: -326.5, maxZ: -298.5, top: -23.8, style: 'strips', open: { east: [[-319.5, -305.5]] } },
];

export const PIECES: readonly Piece[] = [
  ...ROOFS.flatMap(parapets),

  // ------------------------------------------------ 1 - Tutorial
  { kind: 'stairHut', x: 0, y: 0, z: 5.6, w: 5, h: 3.1, d: 3.6, door: 'red', doorSide: 'front' },
  { kind: 'acUnit', x: -6.6, y: 0, z: -4, w: 2.4, h: 1.5, d: 1.8 },
  { kind: 'acUnit', x: -6.6, y: 0, z: -7, w: 2.4, h: 1.5, d: 1.8, variant: 1 },
  { kind: 'ventBox', x: 7, y: 0, z: -3.5, w: 2.2, h: 1.9, d: 3.2 },
  { kind: 'skylight', x: 6.4, y: 0, z: -12, w: 3.4, h: 0.55, d: 5 },
  { kind: 'antennaMast', x: -8.4, y: 0, z: 5.6, h: 7 },
  { kind: 'takeoffMark', x: 0, y: 0, z: -20, w: 8 },
  { kind: 'landingMark', x: 0, y: -0.6, z: -24, w: 10 },
  { kind: 'overheadDuct', x: 0, y: -0.6, z: -34.5, w: 14, clearance: 1.16, h: 1.25, d: 1.5, accent: 'red' },
  { kind: 'ventBox', x: -8.4, y: -0.6, z: -34.5, w: 2.4, h: 2.5, d: 3 },
  { kind: 'ventBox', x: 8.4, y: -0.6, z: -34.5, w: 2.4, h: 2.5, d: 3 },
  { kind: 'vaultBlock', x: 0.5, y: -0.6, z: -46.5, w: 7, h: 1.05, d: 1 },
  { kind: 'acUnit', x: -5.2, y: -0.6, z: -46.5, w: 2.8, h: 1.7, d: 2.2 },
  { kind: 'acUnit', x: 6.7, y: -0.6, z: -46.5, w: 2.8, h: 1.7, d: 2.2, variant: 1 },
  { kind: 'solarRow', x: -7, y: -0.6, z: -53, w: 3.4, d: 5 },
  { kind: 'takeoffMark', x: 0.5, y: -0.6, z: -60, w: 9 },

  // ------------------------------------------------ 2 - Rooftop jumps
  { kind: 'checkpointPad', x: 0.5, y: -0.6, z: -54, w: 8 },
  { kind: 'landingMark', x: 0.5, y: -1.2, z: -64.8, w: 11 },
  { kind: 'ventBox', x: -4.6, y: -1.2, z: -74, w: 2.4, h: 1.5, d: 4 },
  { kind: 'acUnit', x: -4.2, y: -1.2, z: -79, w: 2.4, h: 1.4, d: 1.8 },
  { kind: 'roofHatch', x: 7, y: -1.2, z: -69 },
  { kind: 'takeoffMark', x: 3, y: -1.2, z: -82, w: 8 },
  { kind: 'ledgeTrim', x: 3, y: 0.7, z: -85.8, length: 12 },
  { kind: 'chimneyStack', x: 9.4, y: 0.7, z: -89, h: 3.2 },
  { kind: 'chimneyStack', x: 9.4, y: 0.7, z: -91, h: 2.6 },
  { kind: 'skylight', x: -2, y: 0.7, z: -97, w: 3, h: 0.55, d: 6 },
  { kind: 'acUnit', x: 9, y: 0.7, z: -99.5, w: 2.4, h: 1.5, d: 3 },
  { kind: 'takeoffMark', x: 3.5, y: 0.7, z: -106.5, w: 9 },
  { kind: 'landingMark', x: 3.5, y: -2.4, z: -112.1, w: 11 },
  { kind: 'waterTank', x: 10.4, y: -2.4, z: -124.9, r: 1.7, h: 3.4 },
  { kind: 'redRamp', x: 4, y: -2.4, z: -125.5, w: 3.6, h: 1.1, d: 5.4 },
  { kind: 'acUnit', x: -2, y: -2.4, z: -118, w: 2.2, h: 1.3, d: 1.8 },
  { kind: 'landingMark', x: 3.5, y: -3, z: -136.6, w: 13 },
  { kind: 'skylight', x: -3, y: -3, z: -146.5, w: 3, h: 0.55, d: 6 },
  { kind: 'ventBox', x: 9.6, y: -3, z: -148.5, w: 2.6, h: 2.1, d: 4 },
  { kind: 'gangway', x: 3.2, y: -3, z: -162.5, w: 1.7, length: 16.4 },

  // ------------------------------------------------ 3 - Vent field
  { kind: 'checkpointPad', x: 3.2, y: -3, z: -172.9, w: 6 },
  { kind: 'stairHut', x: -1.6, y: -3, z: -191.5, w: 5, h: 3, d: 4, door: 'white', doorSide: 'back' },
  { kind: 'antennaMast', x: 4, y: -3, z: -194, h: 8 },
  { kind: 'overheadDuct', x: 15, y: -3, z: -182, yaw: EAST, w: 14, clearance: 1.16, h: 1.2, d: 1.5, accent: 'red' },
  { kind: 'ventBox', x: 15, y: -3, z: -172.9, w: 3, h: 2.6, d: 3.8 },
  { kind: 'ventBox', x: 15, y: -3, z: -192.73, w: 3, h: 2.6, d: 6.86 },
  { kind: 'ductTunnel', x: 26, y: -3, z: -182, yaw: EAST, w: 9, clearance: 1.2, h: 1.1, d: 4.5, accent: 'red' },
  { kind: 'ventBox', x: 26, y: -3, z: -173.9, w: 4.4, h: 2.3, d: 5.8 },
  { kind: 'ventBox', x: 26, y: -3, z: -191.68, w: 4.4, h: 2.3, d: 8.96 },
  { kind: 'overheadDuct', x: 37.5, y: -3, z: -182.5, yaw: EAST, w: 14, clearance: 1.16, h: 1.2, d: 1.5, accent: 'red' },
  { kind: 'acUnit', x: 37.5, y: -3, z: -173.1, w: 2.6, h: 2.1, d: 3.6 },
  { kind: 'ventBox', x: 37.5, y: -3, z: -192.93, w: 3, h: 2.6, d: 6.46 },
  { kind: 'acUnit', x: 45.5, y: -3, z: -174.1, w: 3, h: 1.5, d: 2 },
  { kind: 'waterTank', x: 45.5, y: -3, z: -193.1, r: 1.9, h: 3.8 },

  // ------------------------------------------------ 4 - Glass wall
  { kind: 'checkpointPad', x: 42.6, y: -3, z: -184, yaw: EAST, w: 7 },
  { kind: 'takeoffMark', x: 52, y: -3, z: -186.25, yaw: EAST, w: 2.2 },
  { kind: 'wallPanelRun', x: 60.4, y: -3.2, z: -187.5, length: 13.6, h: 3.6 },
  { kind: 'landingMark', x: 67, y: -4.5, z: -183, yaw: EAST, w: 8.8 },
  { kind: 'acUnit', x: 73, y: -4.5, z: -167.5, w: 3, h: 1.6, d: 2.2 },
  { kind: 'acUnit', x: 77, y: -4.5, z: -167.5, w: 3, h: 1.6, d: 2.2, variant: 1 },
  { kind: 'ventBox', x: 89.4, y: -4.5, z: -176.5, w: 2.4, h: 2.2, d: 6 },
  { kind: 'billboard', x: 90.6, y: -4.5, z: -167.5, yaw: WEST, w: 7, h: 4, palette: 'blue', design: 1 },

  // ------------------------------------------------ 5 - Switchback
  { kind: 'checkpointPad', x: 82, y: -4.5, z: -181.5, w: 7 },
  { kind: 'takeoffMark', x: 83, y: -4.5, z: -187.4, w: 12 },
  { kind: 'landingMark', x: 83, y: -4.5, z: -193, w: 12 },
  { kind: 'vaultBlock', x: 83, y: -4.5, z: -200.5, w: 7, h: 1.1, d: 1.1 },
  { kind: 'ventBox', x: 77.4, y: -4.5, z: -200.5, w: 3.6, h: 2.2, d: 3 },
  { kind: 'acUnit', x: 88.6, y: -4.5, z: -200.5, w: 3.6, h: 1.8, d: 2.4 },
  { kind: 'takeoffMark', x: 84.7, y: -4.5, z: -210.5, w: 2 },
  { kind: 'wallPanelRun', x: 86, y: -4.4, z: -217.5, yaw: -Math.PI / 2, length: 11, h: 3.4, wallOn: 'right' },
  { kind: 'wallPanelRun', x: 80.5, y: -5, z: -228.1, yaw: Math.PI / 2, length: 14, h: 3.4 },
  { kind: 'landingMark', x: 84, y: -5.5, z: -236, w: 16 },
  { kind: 'overheadDuct', x: 84.5, y: -5.5, z: -247.5, w: 14, clearance: 1.16, h: 1.2, d: 1.5, accent: 'red' },
  { kind: 'ventBox', x: 76, y: -5.5, z: -247.5, w: 2.8, h: 2.6, d: 3.4 },
  { kind: 'ventBox', x: 93.6, y: -5.5, z: -247.5, w: 3.6, h: 2.6, d: 3.4 },
  { kind: 'ledgeTrim', x: 84.5, y: -3.4, z: -258.5, length: 12 },
  { kind: 'acUnit', x: 76.2, y: -5.5, z: -256.5, w: 2.6, h: 1.5, d: 2 },
  { kind: 'acUnit', x: 93.4, y: -5.5, z: -256.5, w: 2.6, h: 1.5, d: 2 },
  { kind: 'ledgeTrim', x: 84, y: -1.3, z: -270, length: 12 },
  { kind: 'solarRow', x: 92, y: -3.4, z: -264, w: 4, d: 5 },
  { kind: 'waterTank', x: 92.4, y: -1.3, z: -274.9, r: 1.7, h: 3.6 },
  { kind: 'checkpointPad', x: 80.4, y: -1.3, z: -273.2, yaw: ALONG_CABLE, w: 4 },
  { kind: 'zipTower', x: 77.6, y: -1.3, z: -276.9, h: 9 },
  // The receiving end is a gantry, so the runner lands between its posts.
  { kind: 'zipPost', x: 5.3, y: -18, z: -313.3, h: 3.5 },
  { kind: 'zipPost', x: 3.5, y: -18, z: -309.3, h: 3.5 },

  // ------------------------------------------------ 6 - Final sprint
  { kind: 'checkpointPad', x: -3, y: -18, z: -312.5, yaw: WEST, w: 9 },
  { kind: 'stairHut', x: 4, y: -18, z: -322.5, w: 5, h: 3, d: 4, door: 'white', doorSide: 'back' },
  { kind: 'acUnit', x: -7, y: -18, z: -301.5, w: 3, h: 1.6, d: 2.2 },
  { kind: 'acUnit', x: -11, y: -18, z: -301.5, w: 3, h: 1.6, d: 2.2, variant: 1 },
  { kind: 'takeoffMark', x: -16, y: -18, z: -312.5, yaw: WEST, w: 10 },
  { kind: 'landingMark', x: -21.5, y: -19.2, z: -312.5, yaw: WEST, w: 12 },
  { kind: 'overheadDuct', x: -31.5, y: -19.2, z: -312.5, yaw: WEST, w: 12, clearance: 1.16, h: 1.2, d: 1.5, accent: 'red' },
  { kind: 'ventBox', x: -31.5, y: -19.2, z: -321.5, w: 3, h: 2.5, d: 5 },
  { kind: 'acUnit', x: -31.5, y: -19.2, z: -304.4, w: 2.6, h: 1.8, d: 2.6 },
  { kind: 'takeoffMark', x: -42, y: -19.2, z: -312.5, yaw: WEST, w: 10 },
  { kind: 'landingMark', x: -48, y: -20.6, z: -312.5, yaw: WEST, w: 12 },
  { kind: 'vaultBlock', x: -56, y: -20.6, z: -312.5, yaw: WEST, w: 7, h: 1.05, d: 1 },
  { kind: 'acUnit', x: -56, y: -20.6, z: -317.9, w: 2.4, h: 1.7, d: 2.8 },
  { kind: 'acUnit', x: -56, y: -20.6, z: -307.1, w: 2.4, h: 1.7, d: 2.8 },
  { kind: 'redRamp', x: -66, y: -20.6, z: -312, yaw: WEST, w: 4, h: 1.1, d: 5.4 },
  { kind: 'landingMark', x: -77.5, y: -22.6, z: -312.5, yaw: WEST, w: 16 },
  { kind: 'skylight', x: -90, y: -22.6, z: -307.2, w: 7, h: 0.55, d: 3.4 },
  { kind: 'acUnit', x: -88, y: -22.6, z: -301.5, w: 3, h: 1.6, d: 2.2 },
  { kind: 'acUnit', x: -92, y: -22.6, z: -301.5, w: 3, h: 1.6, d: 2.2, variant: 1 },
  { kind: 'ventBox', x: -92, y: -22.6, z: -319.6, w: 6, h: 2.2, d: 3 },
  { kind: 'takeoffMark', x: -106, y: -22.6, z: -312.5, yaw: WEST, w: 10 },
  { kind: 'landingMark', x: -112.5, y: -23.8, z: -312.5, yaw: WEST, w: 14 },
  { kind: 'skylight', x: -126, y: -23.8, z: -322, w: 8, h: 0.55, d: 3 },
  { kind: 'acUnit', x: -124, y: -23.8, z: -301.5, w: 3, h: 1.6, d: 2.2 },
  { kind: 'acUnit', x: -128, y: -23.8, z: -301.5, w: 3, h: 1.6, d: 2.2, variant: 1 },
  { kind: 'finishPad', x: -144, y: -23.8, z: -312.5, yaw: WEST, w: 12, d: 10 },
  { kind: 'finishGate', x: -142, y: -23.8, z: -312.5, yaw: WEST, w: 10, h: 6 },
  { kind: 'flagPole', x: -140, y: -23.8, z: -304.5, h: 7, color: 'red' },
  { kind: 'flagPole', x: -140, y: -23.8, z: -320.5, h: 7, color: 'red' },
  { kind: 'antennaMast', x: -154, y: -23.8, z: -322.5, h: 9 },
];

export const ZIPLINES: readonly Zipline[] = [
  { from: { x: 76.2, y: 1.9, z: -275.3 }, to: { x: 4.4, y: -14.6, z: -311.3 } },
];

export const CHECKPOINTS: readonly Checkpoint[] = [
  { name: 'Start', x: 0, y: 0, z: 1.5, yaw: 0, trigger: { minX: -10, maxX: 10, minZ: -1, maxZ: 8 } },
  { name: 'Rooftops', x: 0.5, y: -0.6, z: -52.5, yaw: 0, trigger: { minX: -10, maxX: 10, minZ: -60, maxZ: -54 } },
  { name: 'Vent Field', x: 3.2, y: -3, z: -173.5, yaw: EAST * 0.6, trigger: { minX: -6, maxX: 14, minZ: -196.5, maxZ: -170.5 } },
  { name: 'Glass Wall', x: 41.5, y: -3, z: -186, yaw: EAST + 0.07, trigger: { minX: 42.6, maxX: 52, minZ: -196.5, maxZ: -170.5 } },
  { name: 'Switchback', x: 82, y: -4.5, z: -179.5, yaw: 0, trigger: { minX: 74, maxX: 92, minZ: -187.4, maxZ: -162.5 } },
  { name: 'High Line', x: 82.6, y: -1.3, z: -272.1, yaw: ALONG_CABLE, trigger: { minX: 74, maxX: 96, minZ: -278.5, maxZ: -270 } },
  { name: 'Last Stretch', x: 0, y: -18, z: -312.1, yaw: WEST, trigger: { minX: -16, maxX: 3, minZ: -326.5, maxZ: -298.5 } },
];

/** Crossing this plane (heading -x) on the last roof ends the run. */
export const FINISH = { x: -142, minZ: -317.5, maxZ: -307.5, minY: -24.2, maxY: -17.8 };

export const HINTS: readonly HintZone[] = [
  { minX: -10, maxX: 10, minZ: -11, maxZ: 8, keys: ['W', 'Shift'], text: 'Sprint' },
  { minX: -10, maxX: 10, minZ: -20, maxZ: -11, keys: ['Space'], text: 'Jump the gap' },
  { minX: -10, maxX: 10, minZ: -36, maxZ: -24, keys: ['C'], text: 'Slide under' },
  { minX: -10, maxX: 10, minZ: -47, maxZ: -36, keys: ['E'], text: 'Vault' },
  { minX: -4, maxX: 13, minZ: -128.5, maxZ: -116.5, keys: ['Space'], text: 'Jump off the ramp' },
  { minX: 7, maxX: 15, minZ: -190.5, maxZ: -170.5, keys: ['C'], text: 'Slide, then keep running' },
  { minX: 35, maxX: 52, minZ: -196.5, maxZ: -170.5, keys: ['Space'], text: 'Jump at the wall and hold W to run along it' },
  { minX: 52, maxX: 67, minZ: -190.5, maxZ: -174.5, keys: ['Space'], text: 'Jump off the wall' },
  { minX: 74, maxX: 92, minZ: -210.5, maxZ: -193, keys: ['Space'], text: 'Run the right wall, jump across to the left' },
  { minX: 74, maxX: 98, minZ: -236, maxZ: -210.5, keys: ['Space'], text: 'Jump to the left wall' },
  { minX: 74, maxX: 96, minZ: -258.5, maxZ: -249.5, keys: ['Space'], text: 'Jump at the ledge to climb' },
  { minX: 74, maxX: 96, minZ: -278.5, maxZ: -270, keys: ['E'], text: 'Grab the line' },
  { minX: -69, maxX: -57.5, minZ: -322.5, maxZ: -300.5, keys: ['Space'], text: 'Jump off the ramp' },
];

/** Adds collision for the whole route. */
export function addColliders(world: CollisionWorld): void {
  for (const roof of ROOFS) {
    world.add({
      x: (roof.minX + roof.maxX) / 2,
      z: (roof.minZ + roof.maxZ) / 2,
      width: roof.maxX - roof.minX,
      depth: roof.maxZ - roof.minZ,
      minY: roof.base ?? STREET_Y,
      maxY: roof.top,
      wallRun: roof.wallRun,
    });
  }
  for (const piece of PIECES) addPieceColliders(world, piece);
}

function addPieceColliders(world: CollisionWorld, piece: Piece): void {
  const { x, y, z, yaw = 0 } = piece;
  /** Box in the piece's own frame. */
  const solid = (
    localX: number, localZ: number, width: number, depth: number, bottom: number, top: number,
    extra: { ramp?: boolean; surface?: 'roof' | 'metal' } = {},
  ) => world.add({
    x: x + localX * Math.cos(yaw) + localZ * Math.sin(yaw),
    z: z - localX * Math.sin(yaw) + localZ * Math.cos(yaw),
    width, depth, yaw, minY: y + bottom, maxY: y + top, ...extra,
  });

  switch (piece.kind) {
    case 'acUnit':
    case 'ventBox':
    case 'vaultBlock':
    case 'skylight':
      solid(0, 0, piece.w, piece.d, 0, piece.h, { surface: 'metal' });
      break;
    case 'stairHut':
    case 'planter':
      solid(0, 0, piece.w, piece.d, 0, piece.h);
      break;
    case 'overheadDuct': {
      solid(0, 0, piece.w, piece.d, piece.clearance, piece.clearance + piece.h, { surface: 'metal' });
      const leg = piece.w / 2 - 0.2;
      solid(-leg, 0, 0.2, piece.d * 0.8, 0, piece.clearance);
      solid(leg, 0, 0.2, piece.d * 0.8, 0, piece.clearance);
      break;
    }
    case 'ductTunnel': {
      solid(0, 0, piece.w, piece.d, piece.clearance, piece.clearance + piece.h, { surface: 'metal' });
      const side = piece.w / 2 - 0.05;
      solid(-side, 0, 0.1, piece.d, 0, piece.clearance);
      solid(side, 0, 0.1, piece.d, 0, piece.clearance);
      break;
    }
    case 'redRamp':
      solid(0, 0, piece.w, piece.d, 0, piece.h, { ramp: true, surface: 'metal' });
      break;
    case 'gangway':
      solid(0, 0, piece.w, piece.length, -0.3, 0, { surface: 'metal' });
      break;
    case 'parapet':
      solid(0, 0, piece.length, piece.thickness, 0, piece.h);
      break;
    case 'railing':
      solid(0, 0, piece.length, 0.08, 0, piece.h);
      break;
    case 'waterTank':
      solid(0, 0, piece.r * 1.8, piece.r * 1.8, 0, piece.h);
      break;
    case 'chimneyStack':
      solid(0, 0, 1.3, 0.75, 0, piece.h);
      break;
    case 'zipTower':
      solid(0, 0, 1.6, 1.6, 0, piece.h);
      break;
    case 'zipPost':
    case 'antennaMast':
    case 'flagPole':
      solid(0, 0, 0.24, 0.24, 0, piece.h);
      break;
    case 'finishGate':
      solid(-piece.w / 2 + 0.3, 0, 0.6, 0.8, 0, piece.h);
      solid(piece.w / 2 - 0.3, 0, 0.6, 0.8, 0, piece.h);
      break;
    case 'checkpointPad':
      for (const side of [-1, 1]) solid(side * piece.w / 2, 0, 0.14, 0.14, 0, 1.1);
      break;
    case 'solarRow':
      solid(0, 0, piece.w, piece.d, 0, 0.5, { surface: 'metal' });
      break;
    case 'roofHatch':
      solid(0, 0, 1, 1, 0, 0.4, { surface: 'metal' });
      break;
    case 'billboard':
      solid(0, 0, piece.w, 0.4, 0, piece.h);
      break;
    case 'wallPanelRun':
    case 'ledgeTrim':
    case 'takeoffMark':
    case 'landingMark':
    case 'finishPad':
    case 'satelliteDish':
    case 'cableTray':
      break;
  }
}

/** Parapet segments around a roof, leaving the openings free. */
function parapets(roof: Roof): Piece[] {
  if (roof.wallRun) return [];
  const pieces: Piece[] = [];
  const inset = PARAPET_THICKNESS / 2;
  const run = (from: number, to: number, openings: Openings | 'none' | undefined, place: (mid: number, length: number) => Placed) => {
    if (openings === 'none') return;
    let start = from;
    for (const [a, b] of [...(openings ?? []), [to, to] as const]) {
      const length = a - start;
      if (length > 0.05) {
        pieces.push({ kind: 'parapet', length, h: PARAPET_HEIGHT, thickness: PARAPET_THICKNESS, ...place(start + length / 2, length) });
      }
      start = b;
    }
  };
  const { minX, maxX, minZ, maxZ, top: y, open } = roof;
  run(minX, maxX, open?.north, (x) => ({ x, y, z: minZ + inset }));
  run(minX, maxX, open?.south, (x) => ({ x, y, z: maxZ - inset, yaw: Math.PI }));
  // The side walls stop short of the corners that north and south already fill.
  run(minZ + PARAPET_THICKNESS, maxZ - PARAPET_THICKNESS, open?.west, (z) => ({ x: minX + inset, y, z, yaw: Math.PI / 2 }));
  run(minZ + PARAPET_THICKNESS, maxZ - PARAPET_THICKNESS, open?.east, (z) => ({ x: maxX - inset, y, z, yaw: -Math.PI / 2 }));
  return pieces;
}
