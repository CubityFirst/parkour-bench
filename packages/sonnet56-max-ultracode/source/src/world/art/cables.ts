/** Zipline cables: a taut dark line with a vermilion grip at the take-off and end fittings. */
import * as THREE from 'three';
import { PALETTE } from '../../render/materials.ts';
import type { Zipline } from '../types.ts';
import type { BuildContext } from './context.ts';
import { addCylinder, v3 } from './shapes.ts';

export function addCable(ctx: BuildContext, line: Zipline): void {
  const from = v3(line.from.x, line.from.y, line.from.z);
  const to = v3(line.to.x, line.to.y, line.to.z);
  const axis = new THREE.Vector3().subVectors(to, from);
  const length = axis.length();
  if (length < 0.5) return;
  axis.divideScalar(length);
  const along = (t: number): THREE.Vector3 => from.clone().addScaledVector(axis, t);
  const metal = ctx.batches.cable;
  const grip = ctx.batches.cableGrip;
  addCylinder(metal, from, to, 0.034, PALETTE.cable, { segments: 8, open: true });
  // Grab here: a red sleeve on the first stretch.
  addCylinder(grip, along(0.55), along(2.35), 0.052, PALETTE.vermilion, { segments: 10 });
  addCylinder(grip, along(0.5), along(0.58), 0.072, PALETTE.vermilionDeep, { segments: 10 });
  addCylinder(grip, along(2.32), along(2.4), 0.072, PALETTE.vermilionDeep, { segments: 10 });
  // Clamps at both ends, and a turnbuckle before the lower anchor.
  for (const t of [0.04, length - 0.04]) addCylinder(metal, along(t - 0.09), along(t + 0.09), 0.08, PALETTE.lightGray, { segments: 10 });
  addCylinder(metal, along(length - 1.45), along(length - 0.9), 0.058, PALETTE.steel, { segments: 10 });
  addCylinder(metal, along(length - 1.52), along(length - 1.45), 0.075, PALETTE.darkGray, { segments: 10 });
  addCylinder(metal, along(length - 0.9), along(length - 0.83), 0.075, PALETTE.darkGray, { segments: 10 });
}
