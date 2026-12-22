import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from 'three';
import type { Material } from 'three';
import type { CheckpointDef, Region } from './LevelTypes';
import { Palette } from './Palette';

function inside(r: Region, x: number, y: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= r.z0 && z <= r.z1;
}

/**
 * Tracks which checkpoint the player has reached and draws the beacons:
 * a lamp on each checkpoint post that lights up when it is taken, and a
 * faint column of light over the next one to head for.
 */
export class Checkpoints {
  readonly group = new Group();
  current = 0;

  private readonly lamps: Mesh[] = [];
  private readonly idle: MeshStandardMaterial;
  private readonly lit: MeshStandardMaterial;
  private readonly beam: Mesh;
  private readonly beamMaterial: MeshBasicMaterial;
  private pulse = 0;

  constructor(
    private readonly defs: ReadonlyArray<CheckpointDef>,
    private readonly finish: Region,
    patchFog: (material: Material) => void,
  ) {
    this.group.name = 'checkpoints';
    this.idle = new MeshStandardMaterial({ color: 0xcfd6dd, roughness: 0.5, metalness: 0.2 });
    this.lit = new MeshStandardMaterial({
      color: Palette.accent,
      emissive: Palette.accent,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    patchFog(this.idle);
    patchFog(this.lit);
    const lampGeometry = new BoxGeometry(0.3, 0.6, 0.3);
    for (const cp of defs) {
      const lamp = new Mesh(lampGeometry, this.idle);
      lamp.position.set(cp.beaconX, cp.y + 3.0, cp.beaconZ);
      lamp.visible = cp.index > 0;
      lamp.castShadow = true;
      this.group.add(lamp);
      this.lamps.push(lamp);
    }

    this.beamMaterial = new MeshBasicMaterial({
      color: Palette.accent,
      transparent: true,
      opacity: 0.2,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
      fog: false,
    });
    const beamGeometry = new CylinderGeometry(0.2, 0.2, 1, 12, 1, true);
    beamGeometry.translate(0, 0.5, 0);
    this.beam = new Mesh(beamGeometry, this.beamMaterial);
    this.beam.scale.set(1, 46, 1);
    this.beam.renderOrder = 5;
    this.group.add(this.beam);
    this.reset();
  }

  get active(): CheckpointDef {
    return this.defs[this.current];
  }

  get total(): number {
    return this.defs.length - 1;
  }

  reset(): void {
    this.current = 0;
    for (const lamp of this.lamps) lamp.material = this.idle;
    this.placeBeam();
  }

  /** Returns the checkpoint that was just reached, if any. */
  update(x: number, y: number, z: number): CheckpointDef | null {
    for (let i = this.defs.length - 1; i > this.current; i--) {
      if (inside(this.defs[i].trigger, x, y, z)) {
        this.current = i;
        for (let j = 1; j <= i; j++) this.lamps[j].material = this.lit;
        this.pulse = 1;
        this.placeBeam();
        return this.defs[i];
      }
    }
    return null;
  }

  animate(time: number, dt: number): void {
    this.pulse = Math.max(0, this.pulse - dt * 1.4);
    this.lit.emissiveIntensity = 1.5 + this.pulse * 2.5 + Math.sin(time * 3) * 0.15;
    this.beamMaterial.opacity = 0.16 + Math.sin(time * 2.2) * 0.05;
  }

  private placeBeam(): void {
    const next = this.defs[this.current + 1];
    if (next) {
      this.beam.position.set(next.beaconX, next.y + 3.3, next.beaconZ);
    } else {
      const f = this.finish;
      this.beam.position.set((f.x0 + f.x1) / 2, f.y0 + 5.8, f.z1);
    }
  }

  dispose(): void {
    this.idle.dispose();
    this.lit.dispose();
    this.beamMaterial.dispose();
    this.beam.geometry.dispose();
    this.lamps[0]?.geometry.dispose();
  }
}
