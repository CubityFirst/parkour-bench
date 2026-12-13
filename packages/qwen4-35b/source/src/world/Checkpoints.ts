import * as THREE from 'three';
import { CheckpointDef } from './Level';

interface Checkpoint {
  def: CheckpointDef;
  group: THREE.Group;
  glowMat: THREE.MeshLambertMaterial;
  activated: boolean;
  /** World-space trigger box around the portal. */
  trigger: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    minY: number;
    maxY: number;
  };
}

/**
 * Checkpoint portals: red frames straddling the route. Touching one saves
 * it as the respawn point, flashes a notification and lights the portal.
 */
export class Checkpoints {
  public group = new THREE.Group();
  private checkpoints: Checkpoint[] = [];

  constructor(defs: CheckpointDef[]) {
    const matFrame = new THREE.MeshLambertMaterial({ color: 0xd6281e });
    const postGeo = new THREE.BoxGeometry(0.14, 2.5, 0.14);
    const barGeo = new THREE.BoxGeometry(0.14, 0.14, 4.6);

    for (const def of defs) {
      const g = new THREE.Group();
      const p = def.position;

      // two posts + top bar straddling the route (portal faces ±X)
      const postL = new THREE.Mesh(postGeo, matFrame);
      postL.position.set(p.x, p.y + 1.25, p.z - 2.2);
      postL.castShadow = true;
      const postR = new THREE.Mesh(postGeo, matFrame);
      postR.position.set(p.x, p.y + 1.25, p.z + 2.2);
      postR.castShadow = true;
      const bar = new THREE.Mesh(barGeo, matFrame);
      bar.position.set(p.x, p.y + 2.5, p.z);
      bar.castShadow = true;
      g.add(postL, postR, bar);

      // inner glow plane — dim until activated
      const glowMat = new THREE.MeshLambertMaterial({
        color: 0xd6281e,
        emissive: 0x000000,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.3), glowMat);
      glow.rotation.y = Math.PI / 2;
      glow.position.set(p.x, p.y + 1.2, p.z);
      g.add(glow);

      this.group.add(g);

      this.checkpoints.push({
        def,
        group: g,
        glowMat,
        activated: false,
        trigger: {
          minX: p.x - 1.4,
          maxX: p.x + 1.4,
          minZ: p.z - 2.6,
          maxZ: p.z + 2.6,
          minY: p.y - 1.5,
          maxY: p.y + 3.0,
        },
      });
    }
  }

  /**
   * Test the player position against all portals.
   * @returns the definition of the first newly activated checkpoint, if any.
   */
  public update(px: number, py: number, pz: number): CheckpointDef | null {
    let newly: CheckpointDef | null = null;
    for (const cp of this.checkpoints) {
      if (cp.activated) continue;
      const t = cp.trigger;
      if (
        px > t.minX &&
        px < t.maxX &&
        pz > t.minZ &&
        pz < t.maxZ &&
        py > t.minY &&
        py < t.maxY
      ) {
        cp.activated = true;
        cp.glowMat.emissive.setHex(0xd6281e);
        cp.glowMat.opacity = 0.8;
        newly = cp.def;
      }
    }
    return newly;
  }

  public reset(): void {
    for (const cp of this.checkpoints) {
      cp.activated = false;
      cp.glowMat.emissive.setHex(0x000000);
      cp.glowMat.opacity = 0.35;
    }
  }

  /** Subtle pulse of activated portals (called per frame). */
  public animate(time: number): void {
    for (const cp of this.checkpoints) {
      if (!cp.activated) continue;
      const pulse = 0.65 + Math.sin(time * 3.2) * 0.15;
      cp.glowMat.opacity = pulse;
    }
  }
}