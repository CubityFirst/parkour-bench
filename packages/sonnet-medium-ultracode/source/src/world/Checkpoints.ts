import * as THREE from 'three';
import type { CheckpointDef, V3 } from './LevelData';

export interface RespawnPoint {
  pos: V3;
  yaw: number;
}

/**
 * Checkpoints - tracks the latest activated checkpoint and draws the pads.
 * A pad is a red disc + ring with a faint light beam; once activated it turns
 * white so the player can see which ones are done.
 */
export class Checkpoints {
  readonly group = new THREE.Group();
  /** index into defs of the active checkpoint, -1 = the level start */
  active = -1;

  private readonly pads: { disc: THREE.Mesh; ring: THREE.Mesh; beam: THREE.Mesh }[] = [];
  private readonly redMat = new THREE.MeshBasicMaterial({ color: '#e0222b', transparent: true, opacity: 0.85, toneMapped: false });
  private readonly doneMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, toneMapped: false });
  private readonly beamRed = new THREE.MeshBasicMaterial({ color: '#ff3b44', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  private readonly beamDone = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  private readonly geos: THREE.BufferGeometry[] = [];

  constructor(private readonly defs: CheckpointDef[], private readonly spawn: RespawnPoint) {
    const disc = new THREE.CylinderGeometry(1.5, 1.5, 0.04, 40);
    const ring = new THREE.TorusGeometry(1.5, 0.07, 8, 48);
    const beam = new THREE.CylinderGeometry(1.5, 1.5, 7, 32, 1, true);
    this.geos.push(disc, ring, beam);
    for (const d of defs) {
      const g = new THREE.Group();
      g.position.set(d.pos[0], d.pos[1], d.pos[2]);
      const m1 = new THREE.Mesh(disc, this.redMat); m1.position.y = 0.03;
      const m2 = new THREE.Mesh(ring, this.redMat); m2.rotation.x = Math.PI / 2; m2.position.y = 0.06;
      const m3 = new THREE.Mesh(beam, this.beamRed); m3.position.y = 3.5;
      g.add(m1, m2, m3);
      this.group.add(g);
      this.pads.push({ disc: m1, ring: m2, beam: m3 });
    }
  }

  reset(): void {
    this.active = -1;
    this.pads.forEach(p => { p.disc.material = this.redMat; p.ring.material = this.redMat; p.beam.material = this.beamRed; });
  }

  respawnPoint(): RespawnPoint {
    if (this.active < 0) return this.spawn;
    const d = this.defs[this.active];
    return { pos: d.pos, yaw: d.yaw };
  }

  /** Returns the checkpoint that was just activated by this position, if any. */
  update(x: number, y: number, z: number): CheckpointDef | null {
    for (let i = this.active + 1; i < this.defs.length; i++) {
      const d = this.defs[i];
      if (x > d.lo[0] && x < d.hi[0] && y > d.lo[1] && y < d.hi[1] && z > d.lo[2] && z < d.hi[2]) {
        this.active = i;
        for (let k = 0; k <= i; k++) {
          const p = this.pads[k];
          p.disc.material = this.doneMat; p.ring.material = this.doneMat; p.beam.material = this.beamDone;
        }
        return d;
      }
    }
    return null;
  }

  /** Slowly pulses the beams so the pads read as "live". */
  animate(time: number): void {
    const s = 1 + Math.sin(time * 2.4) * 0.04;
    this.pads.forEach((p, i) => { if (i > this.active) p.ring.scale.set(s, s, 1); });
  }

  dispose(): void {
    this.geos.forEach(g => g.dispose());
    [this.redMat, this.doneMat, this.beamRed, this.beamDone].forEach(m => m.dispose());
  }
}
