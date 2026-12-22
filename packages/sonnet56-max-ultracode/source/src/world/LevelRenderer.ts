/**
 * Builds the visible course from the level data: rooftops, ducts, gates, walls, props, checkpoint
 * markers, finish gate and zipline cable. Static geometry is merged into one mesh per material, so the
 * whole course costs a few dozen draw calls; the few things that move (flags, markers, the Beacon's
 * lamp) are separate.
 */
import * as THREE from 'three';
import { createMaterials, disposeMaterials, type CourseMaterials } from '../render/materials.ts';
import { addCable } from './art/cables.ts';
import { addBuilding } from './art/buildings.ts';
import { BATCH_NAMES, BuildContext, type BatchName } from './art/context.ts';
import { paintArrow, paintFinishLine, paintLipTrim, paintStripe, paintWallArrow } from './art/decals.ts';
import { buildFlags } from './art/flags.ts';
import { Landmark } from './art/landmark.ts';
import { CheckpointMarkers, FinishCurtain } from './art/markers.ts';
import { addAntenna, addCableAnchor, addFinishGate, addGrate, addPipe, addSpringboard, addVent } from './art/props.ts';
import { disposeShapeCache } from './art/shapes.ts';
import { addBillboard, addDuct, addGate, addLedge, addParapet, addPost, addRail, addStairhouse, addUnit, addWall } from './art/structures.ts';
import type { LevelDefinition, Prop, Solid } from './types.ts';

export interface LevelViewState {
  /** Index of the latest activated checkpoint (0 = start). */
  checkpointIndex: number;
  finished: boolean;
  /** Hanging from a cable. */
  riding: boolean;
  /** How much of the swing onto it is still to come (1 down to 0). */
  boarding: number;
}

type Flag = Extract<Prop, { type: 'flag' }>;

export class LevelRenderer {
  readonly group = new THREE.Group();
  private readonly materials: CourseMaterials;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly markers: CheckpointMarkers;
  private landmark: Landmark | null = null;
  private curtain: FinishCurtain | null = null;
  /** Seconds since the courier last hung from a cable. */
  private sinceRide = Infinity;

  constructor(level: LevelDefinition) {
    this.group.name = 'course';
    this.materials = createMaterials();
    const ctx = new BuildContext(level, this.materials);

    for (const solid of level.solids) this.addSolid(ctx, solid);

    const flags: Flag[] = [];
    for (const prop of level.props) {
      switch (prop.type) {
        case 'flag':
          flags.push(prop);
          break;
        case 'pipe':
          addPipe(ctx, prop);
          break;
        case 'antenna':
          addAntenna(ctx, prop);
          break;
        case 'grate':
          addGrate(ctx, prop);
          break;
        case 'stripe':
          paintStripe(ctx, prop);
          break;
        case 'arrow':
          paintArrow(ctx, prop);
          break;
        case 'wallArrow':
          paintWallArrow(ctx, prop);
          break;
        case 'lipTrim':
          paintLipTrim(ctx, prop);
          break;
        case 'springboard':
          addSpringboard(ctx, prop);
          break;
        case 'finishGate': {
          addFinishGate(ctx, prop);
          const { min, max } = level.finish;
          const lateral = Math.abs(Math.cos(prop.yaw)) > 0.5 ? (max.x - min.x) / 2 : (max.z - min.z) / 2;
          paintFinishLine(ctx, prop.pos, prop.yaw, lateral);
          this.curtain = new FinishCurtain(ctx, prop);
          break;
        }
        case 'cableAnchor':
          addCableAnchor(ctx, prop);
          break;
        case 'beacon':
          this.landmark = new Landmark(ctx, prop);
          break;
        case 'vent':
          addVent(ctx, prop);
          break;
      }
    }
    for (const line of level.ziplines) addCable(ctx, line);

    const flagMesh = buildFlags(ctx, flags);
    if (flagMesh) {
      this.geometries.push(flagMesh.geometry);
      this.group.add(flagMesh);
    }
    this.markers = new CheckpointMarkers(ctx, level.checkpoints);
    this.group.add(this.markers.group);
    if (this.curtain) this.group.add(this.curtain.mesh);
    if (this.landmark) this.group.add(this.landmark.group);

    this.addBatches(ctx);
  }

  update(time: number, dt: number, state: LevelViewState): void {
    this.materials.flagTime.value = time;
    // The eye can pass through the cable while swinging onto it and just after letting go, so cut it
    // away near the lens at those moments. At any other time it stays whole: from below it, the cut
    // would show as a gap overhead. The boarding cut shrinks with the swing to less than the hanging
    // distance, so nothing pops back when the body settles.
    this.sinceRide = state.riding ? 0 : this.sinceRide + dt;
    const released = !state.riding && this.sinceRide < 0.8;
    this.materials.lensClear.value = state.boarding > 0 ? 0.3 + 0.35 * state.boarding : released ? 0.8 : 0;
    this.landmark?.update(time);
    this.markers.update(time, dt, state.checkpointIndex);
    this.curtain?.update(time, state.finished);
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    this.markers.dispose();
    this.landmark?.dispose();
    this.curtain?.dispose();
    disposeShapeCache();
    disposeMaterials(this.materials);
    this.group.clear();
  }

  private addSolid(ctx: BuildContext, solid: Solid): void {
    switch (solid.kind) {
      case 'building':
        addBuilding(ctx, solid);
        break;
      case 'parapet':
        addParapet(ctx, solid);
        break;
      case 'duct':
        addDuct(ctx, solid);
        break;
      case 'gate':
        addGate(ctx, solid);
        break;
      case 'post':
        addPost(ctx, solid);
        break;
      case 'unit':
        addUnit(ctx, solid);
        break;
      case 'wall':
        addWall(ctx, solid);
        break;
      case 'billboard':
        addBillboard(ctx, solid);
        break;
      case 'stairhouse':
        addStairhouse(ctx, solid);
        break;
      case 'rail':
        addRail(ctx, solid);
        break;
      case 'ledge':
        addLedge(ctx, solid);
        break;
      case 'barrier':
        break; // collision only; a pipe prop is what the player sees
    }
  }

  private addBatches(ctx: BuildContext): void {
    const materials = this.materials;
    const byName: Record<BatchName, THREE.Material> = {
      roof: materials.roof,
      facade0: materials.facades[0],
      facade1: materials.facades[1],
      facade2: materials.facades[2],
      facade3: materials.facades[3],
      matte: materials.matte,
      concrete: materials.concrete,
      metal: materials.metal,
      sheet: materials.sheet,
      gloss: materials.gloss,
      louvre: materials.louvre,
      wallRun: materials.wallRun,
      grating: materials.grating,
      hazard: materials.hazard,
      signs: materials.signs,
      fan: materials.fan,
      paint: materials.paint,
      shadow: materials.shadow,
      cable: materials.cable,
      cableGrip: materials.cableGrip,
    };
    for (const name of BATCH_NAMES) {
      const geometry = ctx.batches[name].build();
      if (!geometry) continue;
      this.geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, byName[name]);
      mesh.name = name;
      // Flat overlays neither cast nor need to; roofs only catch shadows.
      mesh.castShadow = name !== 'roof' && name !== 'paint' && name !== 'shadow' && name !== 'fan';
      mesh.receiveShadow = name !== 'shadow';
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
  }
}
