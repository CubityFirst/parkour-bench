/**
 * Rooftop objects. Every function adds static geometry to a batcher in its
 * current local frame; place them with `batcher.at(x, y, z, yaw, () => ...)`.
 * Sizes are the solid silhouette, so the same numbers fit the collision boxes.
 */
export { TUNNEL_SKIRT, acUnit, ductTunnel, overheadDuct, stairHut, vaultBlock, ventBox } from './props/Equipment.ts';
export type { Accent } from './props/Equipment.ts';
export { parapet, railing } from './props/Edges.ts';
export type { ParapetOptions } from './props/Edges.ts';
export {
  FINISH_LEG, cable, checkpointPad, finishGate, finishPad, gangway, landingMark, ledgeTrim, redRamp, takeoffMark,
  wallPanelRun, zipPost, zipTower,
} from './props/Route.ts';
export {
  FLAG_HOIST_DROP, antennaMast, billboard, cableTray, chimneyStack, flagPole, pipeRun, planter, roofHatch, satelliteDish,
  skylight, solarRow, waterTank,
} from './props/Decor.ts';
export type { BillboardPalette } from './props/Decor.ts';
export { createFlags } from './props/Flags.ts';
export type { FlagOptions, Flags } from './props/Flags.ts';
