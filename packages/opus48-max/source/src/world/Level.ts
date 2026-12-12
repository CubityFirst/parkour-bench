import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { Materials, boxMesh } from './Materials';

export interface Checkpoint {
  index: number;
  volume: THREE.Box3;
  respawn: { position: THREE.Vector3; yaw: number };
  label: string;
}

export interface Hint {
  volume: THREE.Box3;
  text: string;
  shown: boolean;
}

const FWD_YAW = Math.PI; // faces +Z (the direction the whole route runs)

function v(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

interface AddOpts {
  collide?: boolean;
  wallRun?: boolean;
  cast?: boolean;
  receive?: boolean;
}

/**
 * Builds the complete six-section rooftop course: geometry, collision,
 * runner-vision accents, checkpoints, hints and the finish line. The route
 * runs along +Z so every jump reads left-to-right-into-the-screen.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: Hint[] = [];
  readonly spawn = { position: v(0, 30, -6), yaw: FWD_YAW };
  readonly finishVolume = new THREE.Box3();
  readonly bounds = new THREE.Box3(v(-30, 0, -20), v(30, 45, 370));

  private pulseMats: THREE.MeshStandardMaterial[] = [];

  constructor(
    private scene: THREE.Scene,
    private world: CollisionWorld,
    private mats: Materials,
  ) {
    this.build();
    this.scene.add(this.group);
  }

  // --- primitive builders ---------------------------------------------

  private add(
    min: THREE.Vector3,
    max: THREE.Vector3,
    material: THREE.Material,
    opts: AddOpts = {},
  ): THREE.Mesh {
    const { collide = true, wallRun = false, cast = true, receive = true } = opts;
    const mesh = boxMesh(min, max, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    this.group.add(mesh);
    if (collide) this.world.addBounds(min, max, wallRun);
    return mesh;
  }

  /** A playable building: solid box from the street up to its roof. */
  private building(minX: number, maxX: number, minZ: number, maxZ: number, roofY: number): void {
    // Core structure (white) — collides over its full height.
    this.add(v(minX, 0, minZ), v(maxX, roofY, maxZ), this.mats.white, { cast: true });
    // A subtle darker band just under the roof lip for definition (visual only).
    this.add(
      v(minX - 0.06, roofY - 0.5, minZ - 0.06),
      v(maxX + 0.06, roofY - 0.2, maxZ + 0.06),
      this.mats.concrete,
      { collide: false, cast: false },
    );
  }

  /** A glass skyscraper used to frame the route (non-colliding scenery). */
  private glassTower(cx: number, cz: number, w: number, d: number, top: number): void {
    const mesh = this.add(v(cx - w / 2, 0, cz - d / 2), v(cx + w / 2, top, cz + d / 2), this.mats.glass, {
      collide: false,
    });
    // repeat the window texture across the facade height
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    mat.map = this.mats.windowTex.clone();
    mat.map!.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(2, Math.round(top / 7)));
    mat.map!.needsUpdate = true;
    mesh.material = mat;
  }

  private redBox(min: THREE.Vector3, max: THREE.Vector3, opts: AddOpts = {}): void {
    this.add(min, max, this.mats.red, opts);
  }

  /** A red duct the player must slide under (beam held up on red posts). */
  private slideDuct(minX: number, maxX: number, cz: number, roofY: number): void {
    const bottom = roofY + 1.25;
    const top = roofY + 1.75;
    const depth = 1.0;
    this.redBox(v(minX, bottom, cz - depth / 2), v(maxX, top, cz + depth / 2));
    // posts
    this.redBox(v(minX, roofY, cz - depth / 2), v(minX + 0.18, bottom, cz + depth / 2));
    this.redBox(v(maxX - 0.18, roofY, cz - depth / 2), v(maxX, bottom, cz + depth / 2));
  }

  /** A decorative red A-frame ramp + support tower echoing the reference art. */
  private rampLandmark(cx: number, cz: number, roofY: number): void {
    // red ramp (angled, non-colliding scenery)
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.12, 3.4),
      this.mats.red,
    );
    ramp.position.set(cx, roofY + 0.5, cz);
    ramp.rotation.x = -0.42;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    this.group.add(ramp);
    // red support tower frame (four thin legs)
    const legH = 3.4;
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) {
      this.add(
        v(cx - 1.3 + (dx + 0.5) * 1.6 - 0.06, roofY, cz - 2.2 + (dz + 0.5) * 1.0 - 0.06),
        v(cx - 1.3 + (dx + 0.5) * 1.6 + 0.06, roofY + legH, cz - 2.2 + (dz + 0.5) * 1.0 + 0.06),
        this.mats.red,
        { collide: false, cast: true },
      );
    }
    // red electrical cabinet (colliding, navigate around)
    this.redBox(v(cx - 1.9, roofY, cz - 2.6), v(cx - 1.1, roofY + 1.3, cz - 1.8));
  }

  /** An orange/red pennant flag on a thin pole (scenery). */
  private flag(x: number, z: number, roofY: number, color: THREE.Material): void {
    this.add(v(x - 0.04, roofY, z - 0.04), v(x + 0.04, roofY + 2.2, z + 0.04), this.mats.darkMetal, {
      collide: false,
      cast: false,
    });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), color);
    (color as THREE.Material).side = THREE.DoubleSide;
    flag.position.set(x + 0.45, roofY + 1.9, z);
    this.group.add(flag);
  }

  /** A flat painted red guide arrow on a roof pointing forward/right. */
  private guideArrow(x: number, z: number, roofY: number, angle: number): void {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.5);
    shape.lineTo(0.5, 0);
    shape.lineTo(0.18, 0);
    shape.lineTo(0.18, -0.6);
    shape.lineTo(-0.18, -0.6);
    shape.lineTo(-0.18, 0);
    shape.lineTo(-0.5, 0);
    shape.lineTo(0, 0.5);
    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, this.mats.red);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set(x, roofY + 0.03, z);
    mesh.scale.setScalar(1.6);
    this.group.add(mesh);
  }

  /** AC unit (small white box with dark top) — minor obstacle / scenery. */
  private acUnit(cx: number, cz: number, roofY: number, w = 1.6, d = 1.2, h = 1.0): void {
    this.add(v(cx - w / 2, roofY, cz - d / 2), v(cx + w / 2, roofY + h, cz + d / 2), this.mats.whiteWarm);
    this.add(
      v(cx - w / 2, roofY + h, cz - d / 2),
      v(cx + w / 2, roofY + h + 0.08, cz + d / 2),
      this.mats.darkMetal,
      { collide: false, cast: false },
    );
  }

  private rooftopHousing(cx: number, cz: number, roofY: number): void {
    // white housing block with a red door (rooftop access)
    this.add(v(cx - 1.6, roofY, cz - 1.4), v(cx + 1.6, roofY + 2.6, cz + 1.4), this.mats.white);
    this.redBox(v(cx - 0.55, roofY, cz + 1.4), v(cx + 0.55, roofY + 2.0, cz + 1.46), { collide: false });
  }

  private checkpoint(index: number, label: string, vol: THREE.Box3, respawn: THREE.Vector3): void {
    this.checkpoints.push({
      index,
      volume: vol,
      respawn: { position: respawn, yaw: FWD_YAW },
      label,
    });
    // subtle ground marker line
    const line = this.add(
      v(vol.min.x, vol.min.y - 0.02, (vol.min.z + vol.max.z) / 2 - 0.1),
      v(vol.max.x, vol.min.y + 0.01, (vol.min.z + vol.max.z) / 2 + 0.1),
      this.mats.orange,
      { collide: false, cast: false },
    );
    line.renderOrder = 1;
  }

  private hint(text: string, vol: THREE.Box3): void {
    this.hints.push({ text, volume: vol, shown: false });
  }

  // --- the course ------------------------------------------------------

  private build(): void {
    // ========================= SECTION 1 — TUTORIAL =========================
    this.building(-13, 13, -14, 42, 30);
    this.hint('WASD move   •   Mouse look   •   Shift to sprint', new THREE.Box3(v(-13, 29, -12), v(13, 33, -2)));
    this.hint('Sprint, then Space to clear gaps', new THREE.Box3(v(-13, 29, 2), v(13, 33, 8)));
    this.rampLandmark(-8, 6, 30);
    this.acUnit(7, 2, 30);
    this.rooftopHousing(9, 24, 30);
    // vault obstacle (red barrier) + hint
    this.hint('Press E to vault red obstacles', new THREE.Box3(v(-13, 29, 8), v(13, 33, 13)));
    this.redBox(v(-5, 30, 15.5), v(5, 31.0, 16.6));
    // slide duct near the end + hint
    this.hint('Hold Ctrl or C to slide under', new THREE.Box3(v(-13, 29, 24), v(13, 33, 30)));
    this.slideDuct(-13, 13, 34, 30);
    this.flag(-12, 38, 30, this.mats.orange);
    this.flag(12, 38, 30, this.mats.orange);
    this.guideArrow(0, 40, 30, 0);

    // ====================== SECTION 2 — ROOFTOP JUMPS =======================
    this.building(-10, 10, 47, 66, 29);
    this.building(-8, 8, 71, 90, 29);
    this.building(-10, 10, 95, 116, 28);
    // jump cues
    this.guideArrow(0, 44, 30, 0);
    this.flag(-9, 48, 29, this.mats.red);
    this.flag(9, 48, 29, this.mats.red);
    this.guideArrow(0, 68, 29, 0);
    this.flag(-7, 72, 29, this.mats.red);
    this.guideArrow(0, 92, 29, 0);
    this.acUnit(-6, 58, 29);
    this.acUnit(5, 80, 29);
    this.rooftopHousing(-7, 108, 28);
    this.checkpoint(1, 'CHECKPOINT 1 — Rooftop Jumps cleared',
      new THREE.Box3(v(-10, 27.5, 96), v(10, 31, 99)), v(0, 28, 101));

    // ===================== SECTION 3 — SLIDING CHALLENGE ====================
    this.building(-7, 7, 121, 181, 28);
    this.hint('Keep your momentum — slide through the ducts', new THREE.Box3(v(-7, 27.5, 122), v(7, 31, 127)));
    this.slideDuct(-7, 7, 132, 28);
    this.slideDuct(-7, 7, 144, 28);
    this.slideDuct(-7, 7, 156, 28);
    this.slideDuct(-7, 7, 168, 28);
    this.flag(-6, 128, 28, this.mats.orange);
    this.flag(6, 128, 28, this.mats.orange);
    this.checkpoint(2, 'CHECKPOINT 2 — Sliding Challenge',
      new THREE.Box3(v(-7, 27.5, 122), v(7, 31, 125)), v(0, 28, 128));

    // ======================== SECTION 4 — WALL RUN =========================
    // Narrowing ledge funnels the runner to the right, beside the wall.
    this.building(3, 7, 170, 182, 28);
    // the long runnable wall (tall red-striped slab)
    this.add(v(7, 16, 177), v(8.2, 40, 200), this.mats.white, { wallRun: true });
    // bold red stripe on the wall face to mark it as runnable
    this.add(v(6.92, 27.5, 177), v(6.98, 30.5, 200), this.mats.red, { collide: false });
    this.add(v(6.92, 24.5, 177), v(6.98, 26.0, 200), this.mats.red, { collide: false });
    this.hint('Big gap! Jump onto the red wall and run across it', new THREE.Box3(v(3, 27.5, 171), v(7, 31, 176)));
    this.guideArrow(6, 174, 28, -0.6);
    this.guideArrow(5.5, 179, 28, -0.9);
    // landing platform across the gap
    this.building(-2, 12, 196, 215, 28);
    this.flag(11, 200, 28, this.mats.red);
    this.checkpoint(3, 'CHECKPOINT 3 — Wall Run cleared',
      new THREE.Box3(v(-2, 27.5, 197), v(12, 31, 200)), v(5, 28, 202));

    // ==================== SECTION 5 — PARKOUR COMBINATION ===================
    this.building(-4, 10, 220, 239, 28.5);
    this.hint('Combine it all: vault, sprint, wall-run, slide', new THREE.Box3(v(-4, 28, 221), v(10, 31.5, 226)));
    // vault barrier across the full width
    this.redBox(v(-4, 28.5, 229.5), v(10, 29.5, 230.6));
    this.guideArrow(7, 236, 28.5, -0.5);
    // second runnable wall on the right for the G -> H crossing
    this.add(v(10, 16, 236), v(11.2, 40, 258), this.mats.white, { wallRun: true });
    this.add(v(9.92, 28, 236), v(9.98, 31, 258), this.mats.red, { collide: false });
    this.building(2, 16, 253, 272, 28);
    // slide duct on H
    this.slideDuct(2, 16, 263, 28);
    this.flag(15, 256, 28, this.mats.orange);
    this.acUnit(4, 268, 28);
    this.checkpoint(4, 'CHECKPOINT 4 — Combination cleared',
      new THREE.Box3(v(-4, 28, 221), v(10, 31.5, 224)), v(3, 28.5, 226));

    // ======================= SECTION 6 — FINAL SPRINT ======================
    this.building(2, 16, 277, 296, 28);
    this.hint('Final sprint — chain the jumps to the finish!', new THREE.Box3(v(2, 27.5, 278), v(16, 31, 283)));
    this.building(4, 16, 301, 316, 27.5);
    this.building(4, 16, 321, 334, 27.5);
    this.building(2, 18, 339, 362, 27);
    this.guideArrow(9, 298, 28, 0);
    this.guideArrow(10, 318, 27.5, 0);
    this.flag(5, 305, 27.5, this.mats.red);
    this.flag(15, 305, 27.5, this.mats.red);
    this.flag(5, 325, 27.5, this.mats.red);
    this.flag(15, 325, 27.5, this.mats.red);
    this.checkpoint(5, 'CHECKPOINT 5 — Final Sprint',
      new THREE.Box3(v(2, 27.5, 278), v(16, 31, 281)), v(9, 28, 283));

    // Finish line — a bold red gate + banner on the last rooftop.
    this.buildFinish(10, 352, 27);

    // Framing skyscrapers (scenery, non-colliding) along the route.
    this.scenerySkyline();
  }

  private buildFinish(cx: number, cz: number, roofY: number): void {
    const gh = 6;
    // two red pillars
    this.redBox(v(cx - 6, roofY, cz - 0.4), v(cx - 5.2, roofY + gh, cz + 0.4));
    this.redBox(v(cx + 5.2, roofY, cz - 0.4), v(cx + 6, roofY + gh, cz + 0.4));
    // top banner
    this.redBox(v(cx - 6, roofY + gh - 1.0, cz - 0.3), v(cx + 6, roofY + gh, cz + 0.3), { collide: false });
    // red checkered finish strip on the ground
    const strip = this.add(
      v(cx - 6, roofY + 0.02, cz - 1.2),
      v(cx + 6, roofY + 0.05, cz + 1.2),
      this.mats.red,
      { collide: false, cast: false },
    );
    strip.renderOrder = 1;
    this.flag(cx - 7, cz, roofY, this.mats.red);
    this.flag(cx + 7, cz, roofY, this.mats.red);
    this.finishVolume.set(v(cx - 6, roofY, cz - 1.4), v(cx + 6, roofY + 4, cz + 1.4));
  }

  private scenerySkyline(): void {
    // A handful of large glass towers near the course for depth/scale.
    this.glassTower(-26, 30, 16, 16, 26);
    this.glassTower(24, 70, 14, 20, 34);
    this.glassTower(-24, 110, 18, 18, 30);
    this.glassTower(26, 150, 16, 16, 40);
    this.glassTower(-28, 200, 20, 20, 44);
    this.glassTower(30, 250, 18, 22, 36);
    this.glassTower(-26, 300, 16, 18, 30);
    this.glassTower(28, 345, 20, 20, 48);
    this.glassTower(-30, 360, 18, 18, 38);
  }

  /** Gather red materials for the runner-vision pulse. */
  collectPulseMaterials(): void {
    this.pulseMats = [this.mats.red];
  }

  update(time: number): void {
    // Gentle runner-vision pulse so red cues read as "interactive".
    const e = 0.14 + Math.sin(time * 2.2) * 0.06;
    this.mats.red.emissiveIntensity = e;
    void this.pulseMats;
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        if (o.geometry !== undefined && o.geometry !== null && o.geometry.uuid) {
          // only dispose non-shared geometries (ramps/arrows/flags)
          if (o.geometry.type !== 'BoxGeometry' || (o.geometry as THREE.BoxGeometry).parameters.width !== 1) {
            o.geometry.dispose();
          }
        }
      }
    });
    this.scene.remove(this.group);
  }
}
