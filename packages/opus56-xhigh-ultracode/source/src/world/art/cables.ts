import * as THREE from 'three';
import type { Zipline } from '../types';
import { lathe, rod } from './props-geometry';
import { propMaterials, RED, TINT } from './props-materials';
import type { ArtContext } from './types';

const UP = new THREE.Vector3(0, 1, 0);
const CABLE_RADIUS = 0.032;
/** Distance between the marker sleeves on the cable; they make the speed of the ride visible. */
const SLEEVE_PITCH = 4;

/** Zip-line cables between their gantries, with end fittings and the stay up to the tower. */
export function buildCables(context: ArtContext): void {
  const { level, batch, materials } = context;
  const { sign, steel } = propMaterials(materials);

  for (const zipline of level.ziplines) {
    const { start, length, along } = span(zipline);
    batch.add(materials.red, rod(CABLE_RADIUS, length, 10), along(0));
    for (let t = SLEEVE_PITCH; t < length - 2; t += SLEEVE_PITCH) {
      const sleeve = lathe([[CABLE_RADIUS + 0.004, 0], [CABLE_RADIUS + 0.004, 0.32]], { segments: 10 });
      batch.add(sign, sleeve, along(t));
    }
    // Socket and turnbuckle at both ends.
    const fitting = (): THREE.BufferGeometry =>
      lathe([[0, 0], [0.05, 0], [0.05, 0.12], [0.075, 0.16], [0.075, 0.42], [0.036, 0.62], [0.036, 0.66], [0, 0.66]], { segments: 12 });
    batch.add(steel, fitting(), along(0.05), TINT.mid);
    batch.add(steel, fitting().rotateX(Math.PI), along(length - 0.05), TINT.mid);

    // The first gantry is held back by a stay from the head of the nearest tower.
    const distance = (piece: { x: number; z: number }): number => Math.hypot(piece.x - start.x, piece.z - start.z);
    const [tower] = level.pieces.filter((piece) => piece.kind === 'mast').sort((a, b) => distance(a) - distance(b));
    if (!tower) continue;
    const stay = span({
      from: { x: start.x, y: start.y + 0.3, z: start.z },
      to: { x: tower.x, y: tower.y + tower.h - 0.2, z: tower.z },
    });
    batch.add(materials.red, rod(0.022, stay.length, 8), stay.along(0), RED.frame);
  }
}

interface Span {
  start: THREE.Vector3;
  length: number;
  /** Places a part (axis +Y) t metres from the start, pointing towards the end. */
  along(t: number): THREE.Matrix4;
}

/** A straight run between two points. */
function span({ from, to }: Zipline): Span {
  const start = new THREE.Vector3(from.x, from.y, from.z);
  const axis = new THREE.Vector3(to.x, to.y, to.z).sub(start);
  const length = axis.length();
  axis.divideScalar(length);
  const rotation = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, axis));
  return { start, length, along: (t) => rotation.clone().setPosition(start.clone().addScaledVector(axis, t)) };
}
