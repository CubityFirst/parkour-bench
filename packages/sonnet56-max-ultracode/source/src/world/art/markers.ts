/**
 * Checkpoint markers (a floor ring plus two slim light posts) and the finish light curtain. A marker
 * burns vermilion until its checkpoint is reached, then turns a calm blue with a short burst.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { yawForward, yawRight } from '../../core/math.ts';
import { PALETTE } from '../../render/materials.ts';
import type { Checkpoint, Prop } from '../types.ts';
import type { BuildContext } from './context.ts';
import { addCylinder, v3 } from './shapes.ts';

type FinishGate = Extract<Prop, { type: 'finishGate' }>;

const POST_HEIGHT = 1.08;
const BURST_TIME = 1.1;

interface Marker {
  index: number;
  mesh: THREE.Mesh;
  center: THREE.Vector3;
}

export class CheckpointMarkers {
  readonly group = new THREE.Group();
  private readonly ctx: BuildContext;
  private readonly markers: Marker[] = [];
  private readonly burst: THREE.Mesh;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private reached = -1;
  private burstAge = BURST_TIME;
  private readonly pendingBase = PALETTE.vermilion.clone();

  constructor(ctx: BuildContext, checkpoints: readonly Checkpoint[]) {
    this.ctx = ctx;
    for (const checkpoint of checkpoints) this.addMarker(checkpoint);
    const ring = new THREE.RingGeometry(1.2, 1.45, 48);
    ring.rotateX(-Math.PI / 2);
    this.geometries.push(ring);
    this.burst = new THREE.Mesh(ring, ctx.materials.markerBurst);
    this.burst.visible = false;
    this.group.add(this.burst);
  }

  private addMarker(checkpoint: Checkpoint): void {
    const { spawn, yaw, trigger } = checkpoint;
    const r = yawRight(yaw);
    const f = yawForward(yaw);
    const y = spawn.y;
    const parts: THREE.BufferGeometry[] = [];
    const flat = (geometry: THREE.BufferGeometry, x: number, height: number, z: number): void => {
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(x, height, z);
      parts.push(geometry);
    };
    flat(new THREE.RingGeometry(0.98, 1.1, 48), spawn.x, y + 0.018, spawn.z);
    flat(new THREE.RingGeometry(0.62, 0.66, 40), spawn.x, y + 0.018, spawn.z);
    // A small arrowhead showing which way to run on from here.
    const head = new THREE.BufferGeometry();
    const corner = (along: number, across: number): [number, number, number] => [
      spawn.x + f.x * along + r.x * across,
      y + 0.019,
      spawn.z + f.z * along + r.z * across,
    ];
    const tip = corner(1.46, 0);
    const left = corner(1.2, -0.3);
    const right = corner(1.2, 0.3);
    head.setAttribute('position', new THREE.Float32BufferAttribute([...tip, ...left, ...right], 3));
    head.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    head.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    head.setIndex([0, 1, 2]);
    parts.push(head);

    // Posts out at the sides of the trigger, near the roof rims, so they never stand in a running
    // line (routes often enter a checkpoint roof diagonally). Pulled in until they stand clear.
    const lateralX = Math.abs(r.x) > 0.5;
    const half = lateralX
      ? Math.min(trigger.max.x - spawn.x, spawn.x - trigger.min.x)
      : Math.min(trigger.max.z - spawn.z, spawn.z - trigger.min.z);
    for (const side of [-1, 1]) {
      let reach = Math.max(1.6, Math.min(half - 0.65, 12.5));
      let px = spawn.x;
      let pz = spawn.z;
      let found = false;
      for (; reach >= 1.4; reach -= 0.4) {
        px = spawn.x + r.x * reach * side;
        pz = spawn.z + r.z * reach * side;
        if (!this.ctx.blocked(px, y + 0.5, pz, 0.25) && this.ctx.surfaceAt(px, pz, y)) {
          found = true;
          break;
        }
      }
      if (!found) continue;
      addCylinder(this.ctx.batches.metal, v3(px, y, pz), v3(px, y + 0.035, pz), 0.16, PALETTE.darkGray, { segments: 14 });
      addCylinder(this.ctx.batches.metal, v3(px, y, pz), v3(px, y + POST_HEIGHT, pz), 0.042, PALETTE.lightGray, { segments: 8 });
      addCylinder(this.ctx.batches.metal, v3(px, y + POST_HEIGHT + 0.3, pz), v3(px, y + POST_HEIGHT + 0.34, pz), 0.085, PALETTE.darkGray, {
        segments: 14,
      });
      const lamp = new THREE.CylinderGeometry(0.07, 0.07, 0.3, 14);
      lamp.translate(px, y + POST_HEIGHT + 0.15, pz);
      parts.push(lamp);
    }

    const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
    for (const part of parts) part.dispose();
    if (!merged) return;
    this.geometries.push(merged);
    const mesh = new THREE.Mesh(merged, this.ctx.materials.markerPending);
    mesh.name = `checkpoint-${checkpoint.index}`;
    this.group.add(mesh);
    this.markers.push({ index: checkpoint.index, mesh, center: v3(spawn.x, y + 0.05, spawn.z) });
  }

  update(time: number, dt: number, checkpointIndex: number): void {
    const materials = this.ctx.materials;
    if (checkpointIndex !== this.reached) {
      const advanced = checkpointIndex > this.reached && this.reached >= 0;
      this.reached = checkpointIndex;
      for (const marker of this.markers) {
        const done = marker.index <= checkpointIndex;
        marker.mesh.material = done ? materials.markerReached : materials.markerPending;
        if (advanced && marker.index === checkpointIndex) {
          this.burst.position.copy(marker.center);
          this.burstAge = 0;
        }
      }
    }
    materials.markerPending.color.copy(this.pendingBase).multiplyScalar(1.25 + 0.55 * Math.sin(time * 3.2));
    if (this.burstAge < BURST_TIME) {
      this.burstAge += dt;
      const t = Math.min(1, this.burstAge / BURST_TIME);
      this.burst.visible = t < 1;
      this.burst.scale.setScalar(1 + t * 2);
      materials.markerBurst.opacity = (1 - t) * 0.9;
    }
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
  }
}

/** A faint vermilion wall of light under the finish arch. */
export class FinishCurtain {
  readonly mesh: THREE.Mesh;
  private readonly ctx: BuildContext;

  constructor(ctx: BuildContext, gate: FinishGate) {
    this.ctx = ctx;
    const geometry = new THREE.PlaneGeometry(gate.width - 0.8, 3.6);
    this.mesh = new THREE.Mesh(geometry, ctx.materials.finishCurtain);
    const f = yawForward(gate.yaw);
    this.mesh.position.set(gate.pos.x, gate.pos.y + 1.8, gate.pos.z);
    this.mesh.rotation.y = Math.atan2(f.x, f.z);
    this.mesh.name = 'finish-curtain';
  }

  update(time: number, finished: boolean): void {
    this.ctx.materials.finishCurtain.opacity = finished ? 0.7 : 0.24 + 0.07 * Math.sin(time * 2.1);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}
