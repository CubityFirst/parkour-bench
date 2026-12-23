/**
 * The course renderer: turns the course data into what the player sees, every solid and every
 * scenery item, drawn with the shared material library.
 *
 * The level data says what things are (see LevelTypes); how each kind looks is decided here and
 * in the World* helpers:
 *   WorldSolids   one drawing per solid kind, tone and style
 *   WorldDecor    paint, lettering and out-of-reach scenery
 *   WorldStops    the parts that change when a stop is reached
 *   WorldSite     what stands next to what (hidden faces, decks at the foot of walls)
 *   WorldBatches  collecting the geometry into a few meshes per stretch of the line
 *   WorldGeometry the shapes themselves
 *   WorldPrimer   having every material drawn once before the run, so no shader is compiled in it
 * Everything is static and built once; reaching a stop only changes which prepared pieces are
 * drawn.
 */
import * as THREE from 'three';
import type { LevelData } from './LevelTypes';
import { acquireMaterials, releaseMaterials } from './Materials';
import { WorldBatches } from './WorldBatches';
import { drawDecor } from './WorldDecor';
import { WorldPrimer } from './WorldPrimer';
import { WorldSite } from './WorldSite';
import { drawSolid, type WorldContext } from './WorldSolids';
import { WorldStops } from './WorldStops';

export class WorldRenderer {
  private readonly group = new THREE.Group();
  private readonly batches: WorldBatches;
  private readonly stops: WorldStops;
  private readonly primer: WorldPrimer;

  constructor(private readonly scene: THREE.Scene, level: LevelData) {
    const materials = acquireMaterials();
    materials.setHazeTop(level.lowestDeckY);
    this.batches = new WorldBatches(materials, level);
    this.stops = new WorldStops(materials);
    const context: WorldContext = { materials, out: this.batches, site: new WorldSite(level), stops: this.stops };
    for (const solid of level.solids) {
      if (solid.visible) drawSolid(solid, context);
    }
    for (const item of level.decor) drawDecor(item, context, level.finish);
    this.group.name = 'course';
    this.batches.build(this.group);
    this.stops.build(this.group);
    this.stops.setProgress(0, false);
    this.primer = new WorldPrimer(this.group);
    scene.add(this.group);
  }

  /** Checkpoints up to `activeCheckpoint` have been reached; `finished` once the run is complete. */
  setProgress(activeCheckpoint: number, finished: boolean): void {
    this.stops.setProgress(activeCheckpoint, finished);
    // Every run starts by coming through here: the last moment to catch a material rebuilt in the menu.
    this.primer.refresh();
  }

  /** The shaders have been rebuilt: every material of the course is drawn once with the coming frame. */
  primeMaterials(): void {
    this.primer.refresh();
  }

  /** The course is static: nothing changes between calls of `setProgress`. */
  update(_dt: number, _time: number, _viewPosition: THREE.Vector3): void {}

  dispose(): void {
    this.scene.remove(this.group);
    this.primer.dispose();
    this.stops.dispose();
    this.batches.dispose();
    releaseMaterials();
  }
}
