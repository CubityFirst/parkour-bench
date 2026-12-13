import * as THREE from 'three';
import type { CheckpointDef } from './LevelLayout';

export interface Spawn {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Checkpoint runtime: tracks which gate was reached last, shows a glowing
 * curtain across each gate (red until activated, then calm white-blue) and
 * answers "where do I respawn?".
 */
export class Checkpoints {
  readonly group = new THREE.Group();
  private active = -1;
  private readonly curtains: THREE.Mesh[] = [];
  private readonly geometry = new THREE.PlaneGeometry(6.2, 2.4);
  private readonly pending: THREE.MeshBasicMaterial;
  private readonly done: THREE.MeshBasicMaterial;
  private readonly texture: THREE.CanvasTexture;

  constructor(
    private readonly defs: CheckpointDef[],
    private readonly start: Spawn,
  ) {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
    this.texture = new THREE.CanvasTexture(c);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    const common = { map: this.texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 } as const;
    this.pending = new THREE.MeshBasicMaterial({ ...common, color: 0xff2a1c });
    this.done = new THREE.MeshBasicMaterial({ ...common, color: 0xbfe0ff, opacity: 0.22 });

    for (const d of defs) {
      const m = new THREE.Mesh(this.geometry, this.pending);
      m.position.set(d.x, d.y + 1.2, d.z);
      m.renderOrder = 5;
      this.group.add(m);
      this.curtains.push(m);
    }
  }

  get activeIndex(): number {
    return this.active;
  }

  get count(): number {
    return this.defs.length;
  }

  reset(): void {
    this.active = -1;
    for (const m of this.curtains) m.material = this.pending;
  }

  /** Returns the index of a newly activated checkpoint, or null. */
  update(x: number, y: number, z: number): number | null {
    for (let i = this.active + 1; i < this.defs.length; i++) {
      const d = this.defs[i];
      if (x > d.min[0] && x < d.max[0] && y > d.min[1] && y < d.max[1] && z > d.min[2] && z < d.max[2]) {
        this.active = i;
        for (let k = 0; k <= i; k++) this.curtains[k].material = this.done;
        return i;
      }
    }
    return null;
  }

  spawn(): Spawn {
    if (this.active < 0) return this.start;
    const d = this.defs[this.active];
    return { x: d.x, y: d.y, z: d.z, yaw: d.yaw };
  }

  /** Lowest safe height before the player counts as having fallen off. */
  killY(depth: number): number {
    return this.spawn().y - depth;
  }

  dispose(): void {
    this.geometry.dispose();
    this.pending.dispose();
    this.done.dispose();
    this.texture.dispose();
  }
}
