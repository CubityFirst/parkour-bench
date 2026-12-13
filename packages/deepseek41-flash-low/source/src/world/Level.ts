import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { facadeTexture } from './CityGenerator';

export interface CheckpointDef {
  index: number;
  label: string;
  x: number;
  top: number;
  z: number;
  yaw: number;
}

export interface JumpDef {
  kind: 'jump' | 'wallrun';
  /** Takeoff line x (the line the runner should use). */
  x: number;
  fromZ: number;
  fromTop: number;
  /** Near edge of the landing platform. */
  toZ: number;
  toTop: number;
  toX: number;
  wall?: 'left' | 'right';
  /** Optional distance before the takeoff edge to start the test run-up. */
  runUp?: number;
}

export interface LevelBuild {
  world: CollisionWorld;
  group: THREE.Group;
  spawn: { x: number; y: number; z: number; yaw: number };
  checkpoints: CheckpointDef[];
  finishZ: number;
  finishMinZ: number;
  killY: number;
  routeProgress: { z: number; label: string }[];
  totalLength: number;
  jumps: JumpDef[];
}

const HAS_DOM = typeof document !== 'undefined';

let shadowTexture: THREE.Texture | null = null;

/**
 * Soft radial blob used for baked contact shadows. Real sun shadows are enabled
 * as well, but a baked blob guarantees every prop stays grounded even on weak
 * GPUs / software renderers.
 */
export function contactShadowTexture(): THREE.Texture | null {
  if (!HAS_DOM) return null;
  if (shadowTexture) return shadowTexture;
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  shadowTexture = tex;
  return tex;
}

// ---------------------------------------------------------------------------
// palette
// ---------------------------------------------------------------------------

const MAT = {
  wall: new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.88, metalness: 0.02 }),
  wallWarm: new THREE.MeshStandardMaterial({ color: 0xe7eaed, roughness: 0.92 }),
  deck: new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.96 }),
  deckLight: new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.94 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x2c333c, roughness: 0.7 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.45, metalness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x7f8a95, roughness: 0.48, metalness: 0.5 }),
  metalDark: new THREE.MeshStandardMaterial({ color: 0x3a424b, roughness: 0.55, metalness: 0.4 }),
  red: new THREE.MeshStandardMaterial({ color: 0xe01f33, roughness: 0.5, metalness: 0.08 }),
  redDark: new THREE.MeshStandardMaterial({ color: 0xa81424, roughness: 0.6 }),
  redGlow: new THREE.MeshStandardMaterial({
    color: 0xff3348,
    emissive: 0xff1f36,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x8fc3e8,
    roughness: 0.12,
    metalness: 0.7,
    emissive: 0x1d3b52,
    emissiveIntensity: 0.18,
  }),
  white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
};

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

interface LevelTextures {
  deck: THREE.Texture | null;
  facade: THREE.Texture | null;
}

// ---------------------------------------------------------------------------
// level builder
// ---------------------------------------------------------------------------

class LevelBuilder {
  readonly world = new CollisionWorld();
  readonly group = new THREE.Group();
  private decalTextures = new Map<string, THREE.Texture>();
  private deckMats: THREE.Material[] = [];

  constructor(private readonly tex: LevelTextures) {}

  box(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    material: THREE.Material | THREE.Material[],
    opts: { collide?: boolean; wallRun?: boolean; cast?: boolean; receive?: boolean; id?: string } = {},
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(UNIT_BOX, material);
    mesh.scale.set(x2 - x1, y2 - y1, z2 - z1);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    this.group.add(mesh);

    if (opts.collide !== false) {
      this.world.addBox(x1, y1, z1, x2, y2, z2, {
        wallRun: opts.wallRun ?? false,
        id: opts.id,
      });
    }
    return mesh;
  }

  // -- rooftop ---------------------------------------------------------------

  roof(x1: number, x2: number, z1: number, z2: number, top: number, variant = 0): void {
    const depth = 62;
    const w = x2 - x1;
    const d = z2 - z1;

    // building volume with a window facade on the sides and a plain roof
    let bodyMat: THREE.Material | THREE.Material[] = variant % 2 === 0 ? MAT.wall : MAT.wallWarm;
    if (this.tex.facade) {
      const t = this.tex.facade.clone();
      t.needsUpdate = true;
      t.repeat.set(Math.max(1, w / 13), Math.max(1, depth / 42));
      const m = new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.86,
        metalness: 0.04,
        color: variant % 2 === 0 ? 0xffffff : 0xf0f4f7,
      });
      bodyMat = [m, m, MAT.deck, MAT.deck, m, m];
    }
    this.box(x1, top - depth, z1, x2, top, z2, bodyMat, { collide: true });

    // roof deck with subtle concrete panel joints
    if (this.tex.deck) {
      const dt = this.tex.deck.clone();
      dt.needsUpdate = true;
      dt.repeat.set(Math.max(1, w / 11), Math.max(1, d / 11));
      const dm = new THREE.MeshStandardMaterial({
        map: dt,
        roughness: 0.95,
        metalness: 0,
        color: variant % 3 === 0 ? 0xf7f9fb : 0xe9edf1,
      });
      this.deckMats.push(dm);
      this.box(x1 + 0.35, top, z1 + 0.35, x2 - 0.35, top + 0.06, z2 - 0.35, dm, { collide: false });
    } else {
      this.box(x1 + 0.35, top, z1 + 0.35, x2 - 0.35, top + 0.06, z2 - 0.35, MAT.deck, {
        collide: false,
      });
    }

    // dark perimeter trim
    const t = 0.14;
    const y = top + 0.07;
    this.box(x1 + 0.2, y, z1 + 0.2, x2 - 0.2, y + 0.05, z1 + 0.2 + t, MAT.trim, { collide: false, cast: false });
    this.box(x1 + 0.2, y, z2 - 0.2 - t, x2 - 0.2, y + 0.05, z2 - 0.2, MAT.trim, { collide: false, cast: false });
    this.box(x1 + 0.2, y, z1 + 0.2, x1 + 0.2 + t, y + 0.05, z2 - 0.2, MAT.trim, { collide: false, cast: false });
    this.box(x2 - 0.2 - t, y, z1 + 0.2, x2 - 0.2, y + 0.05, z2 - 0.2, MAT.trim, { collide: false, cast: false });

    // faint facade banding so towers never look like flat slabs up close
    for (let i = 1; i <= 2; i++) {
      const by = top - i * 3.4;
      this.box(x1 - 0.06, by, z1 - 0.06, x2 + 0.06, by + 0.14, z2 + 0.06, MAT.trim, {
        collide: false,
        cast: false,
        receive: false,
      });
    }
  }

  /** Skinny bridge-like ledge between two roof levels. */
  ledge(x1: number, x2: number, z1: number, z2: number, top: number): void {
    this.box(x1, top - 0.55, z1, x2, top, z2, MAT.wall, { collide: true });
    this.box(x1 + 0.1, top, z1 + 0.1, x2 - 0.1, top + 0.04, z2 - 0.1, MAT.deckLight, { collide: false });
  }

  // -- props -----------------------------------------------------------------

  /** Flat soft shadow under a prop, offset in the direction of the sun. */
  blob(x: number, z: number, top: number, w: number, d: number, opacity = 0.5): void {
    const tex = contactShadowTexture();
    if (!tex) return;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x - 0.5, top + 0.075, z - 0.35);
    mesh.scale.set(w, d, 1);
    mesh.renderOrder = 1;
    this.group.add(mesh);
  }

  /** Darker, sharper contact patch tight under an object. */
  contact(x: number, z: number, top: number, w: number, d: number): void {
    this.blob(x - 0.25, z - 0.2, top, w * 0.85, d * 0.85, 0.55);
  }

  rail(x1: number, z1: number, x2: number, z2: number, top: number, h = 1.05): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const n = Math.max(2, Math.round(len / 2.6));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      this.box(px - 0.04, top, pz - 0.04, px + 0.04, top + h, pz + 0.04, MAT.metalDark, {
        collide: false,
        cast: false,
      });
    }
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const w = Math.abs(dx) + 0.08;
    const d = Math.abs(dz) + 0.08;
    this.box(midX - w / 2, top + h - 0.05, midZ - d / 2, midX + w / 2, top + h, midZ + d / 2, MAT.metal, {
      collide: false,
      cast: false,
    });
  }

  acUnit(x: number, z: number, top: number, w = 2.2, d = 1.6, h = 1.15): void {
    this.contact(x, z, top, w * 1.9, d * 2.1);
    this.box(x - w / 2, top, z - d / 2, x + w / 2, top + h, z + d / 2, MAT.white, { collide: true });
    this.box(x - w / 2 + 0.12, top + h, z - d / 2 + 0.12, x + w / 2 - 0.12, top + h + 0.05, z + d / 2 - 0.12, MAT.metal, {
      collide: false,
    });
    // fan grills
    for (let i = -1; i <= 1; i += 2) {
      const fx = x + (i * w) / 4;
      this.box(fx - 0.42, top + h + 0.05, z - 0.42, fx + 0.42, top + h + 0.08, z + 0.42, MAT.metalDark, {
        collide: false,
        cast: false,
      });
    }
    // little red service panel
    this.box(x + w / 2 - 0.06, top + 0.2, z - 0.22, x + w / 2 + 0.02, top + 0.62, z + 0.22, MAT.red, {
      collide: false,
      cast: false,
    });
  }

  ventPipe(x: number, z: number, top: number, h = 2.2): void {
    this.blob(x, z, top, 2.6, 2.6, 0.4);
    this.box(x - 0.22, top, z - 0.22, x + 0.22, top + h, z + 0.22, MAT.red, { collide: true });
    this.box(x - 0.42, top + h, z - 0.42, x + 0.42, top + h + 0.18, z + 0.42, MAT.redDark, { collide: false });
    this.box(x - 0.32, top + h * 0.45, z - 0.32, x + 0.32, top + h * 0.45 + 0.12, z + 0.32, MAT.redDark, {
      collide: false,
      cast: false,
    });
  }

  /** Low overhead duct you must slide under. */
  slideDuct(x1: number, x2: number, z: number, top: number, depth = 1.35): void {
    const clearance = 1.06;
    const height = 2.65;
    const zA = z - depth / 2;
    const zB = z + depth / 2;

    // body (this is the only collidable part)
    this.box(x1, top + clearance, zA, x2, top + height, zB, MAT.steel, { collide: true });
    // red cap along the top: reads as a route element from a distance
    this.box(x1, top + height, zA - 0.03, x2, top + height + 0.1, zB + 0.03, MAT.red, {
      collide: false,
    });
    // red leading lip at slide height so the gap is obvious
    this.box(x1, top + clearance - 0.1, zA - 0.04, x2, top + clearance + 0.07, zA + 0.16, MAT.red, {
      collide: false,
    });
    // mid-height red band: runner vision without painting the whole duct
    this.box(x1, top + clearance + 0.92, zA - 0.05, x2, top + clearance + 1.06, zA + 0.02, MAT.redDark, {
      collide: false,
      cast: false,
    });
    // dark grill underside
    this.box(x1 + 0.12, top + clearance - 0.05, zA + 0.12, x2 - 0.12, top + clearance + 0.01, zB - 0.12, MAT.metalDark, {
      collide: false,
      cast: false,
    });
    // red end caps
    this.box(x1, top + clearance, zA, x1 + 0.2, top + height, zB, MAT.red, { collide: false });
    this.box(x2 - 0.2, top + clearance, zA, x2, top + height, zB, MAT.red, { collide: false });
    // stiffener ribs
    for (let px = x1 + 1.0; px < x2 - 0.6; px += 1.9) {
      this.box(px, top + height + 0.1, zA, px + 0.12, top + height + 0.24, zB, MAT.metalDark, {
        collide: false,
        cast: false,
      });
      // vertical ribs on the leading face give the slab some scale
      this.box(px, top + clearance + 0.12, zA - 0.07, px + 0.16, top + height - 0.1, zA + 0.02, MAT.metal, {
        collide: false,
        cast: false,
      });
    }
    // dark service band across the face
    this.box(x1 + 0.4, top + clearance + 0.62, zA - 0.04, x2 - 0.4, top + clearance + 0.74, zA + 0.01, MAT.metalDark, {
      collide: false,
      cast: false,
    });
    // red support legs at both ends
    this.box(x1 + 0.06, top, z - 0.16, x1 + 0.4, top + height, z + 0.16, MAT.red, { collide: true });
    this.box(x2 - 0.4, top, z - 0.16, x2 - 0.06, top + height, z + 0.16, MAT.red, { collide: true });
    // shadow of the whole duct on the deck
    this.blob((x1 + x2) / 2, z, top, (x2 - x1) * 0.95, depth * 3.2, 0.3);
  }

  /** Tall red maintenance scaffold — a landmark and a bit of verticality. */
  scaffold(x: number, z: number, top: number, h = 8.5, w = 2.4): void {
    const hw = w / 2;
    this.blob(x, z, top, w * 3.2, w * 3.4, 0.34);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = x + sx * hw;
        const pz = z + sz * hw;
        this.box(px - 0.09, top, pz - 0.09, px + 0.09, top + h, pz + 0.09, MAT.red, { collide: true });
      }
    }
    // horizontal rings
    for (let y = top + 2.2; y < top + h; y += 2.4) {
      this.box(x - hw, y, z - hw, x + hw, y + 0.12, z - hw + 0.12, MAT.red, { collide: false, cast: false });
      this.box(x - hw, y, z + hw - 0.12, x + hw, y + 0.12, z + hw, MAT.red, { collide: false, cast: false });
      this.box(x - hw, y, z - hw, x - hw + 0.12, y + 0.12, z + hw, MAT.red, { collide: false, cast: false });
      this.box(x + hw - 0.12, y, z - hw, x + hw, y + 0.12, z + hw, MAT.red, { collide: false, cast: false });
    }
    // service platform and a pipe climbing the frame
    this.box(x - hw - 0.3, top + h - 0.35, z - hw - 0.3, x + hw + 0.3, top + h - 0.2, z + hw + 0.3, MAT.metalDark, {
      collide: false,
      cast: false,
    });
    this.box(x + hw - 0.1, top, z - 0.16, x + hw + 0.12, top + h, z + 0.16, MAT.redDark, {
      collide: false,
      cast: false,
    });
    this.box(x - hw - 0.2, top + h, z - hw - 0.2, x + hw + 0.2, top + h + 0.16, z + hw + 0.2, MAT.red, {
      collide: false,
    });
  }

  /** Red crate sized for the vault (top roughly 1m above the roof). */
  vaultCrate(x: number, z: number, top: number, w = 2.6, d = 1.7, h = 1.02): void {
    this.contact(x, z, top, w * 1.9, d * 2.2);
    this.box(x - w / 2, top, z - d / 2, x + w / 2, top + h, z + d / 2, MAT.red, { collide: true });
    this.box(x - w / 2 + 0.1, top + h, z - d / 2 + 0.1, x + w / 2 - 0.1, top + h + 0.05, z + d / 2 - 0.1, MAT.redDark, {
      collide: false,
    });
    // white chevrons on top face to read as "vault me"
    for (let i = 0; i < 3; i++) {
      const ox = -0.7 + i * 0.62;
      this.box(x + ox - 0.06, top + h + 0.05, z - d / 2 + 0.35, x + ox + 0.06, top + h + 0.09, z + d / 2 - 0.35, MAT.white, {
        collide: false,
        cast: false,
      });
    }
  }

  hut(x: number, z: number, top: number, w = 4.2, d = 4.2, h = 3.1): void {
    this.contact(x, z, top, w * 1.7, d * 1.8);
    this.box(x - w / 2, top, z - d / 2, x + w / 2, top + h, z + d / 2, MAT.wall, { collide: true });
    this.box(x - w / 2 - 0.2, top + h, z - d / 2 - 0.2, x + w / 2 + 0.2, top + h + 0.18, z + d / 2 + 0.2, MAT.metalDark, {
      collide: false,
    });
    // red door facing +Z (towards the player route)
    this.box(x - 0.75, top, z + d / 2 - 0.02, x + 0.75, top + 2.15, z + d / 2 + 0.1, MAT.red, { collide: false });
    this.box(x - 0.06, top + 1.0, z + d / 2 + 0.1, x + 0.06, top + 1.12, z + d / 2 + 0.15, MAT.redDark, {
      collide: false,
      cast: false,
    });
  }

  antenna(x: number, z: number, top: number, h = 9): void {
    this.blob(x, z, top, 1.6, 3.4, 0.32);
    this.box(x - 0.11, top, z - 0.11, x + 0.11, top + h, z + 0.11, MAT.metal, { collide: true, cast: false });
    for (let i = 0; i < 3; i++) {
      const y = top + h * 0.45 + i * 1.6;
      this.box(x - 1.1, y, z - 0.05, x + 1.1, y + 0.1, z + 0.05, MAT.metal, { collide: false, cast: false });
    }
    this.box(x - 0.16, top + h, z - 0.16, x + 0.16, top + h + 0.2, z + 0.16, MAT.red, { collide: false, cast: false });
  }

  /** Red translucent-ish wall-run slab mounted on a wall face. */
  wallRunPanel(
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    z1: number,
    z2: number,
    faceAtMinX: boolean,
  ): void {
    // structural white wall
    this.box(x1, y1, z1, x2, y2, z2, MAT.wall, { collide: true, wallRun: true });
    // red guide strip along the runnable face
    const faceX = faceAtMinX ? x1 - 0.05 : x2 + 0.05;
    const w = 0.1;
    this.box(faceX - w / 2, y1 + 0.8, z1 + 0.1, faceX + w / 2, y1 + 1.05, z2 - 0.1, MAT.red, {
      collide: false,
      cast: false,
    });
    this.box(faceX - w / 2, y1 + 3.0, z1 + 0.1, faceX + w / 2, y1 + 3.25, z2 - 0.1, MAT.red, {
      collide: false,
      cast: false,
    });
    // chevrons on the panel face every ~6m so direction is obvious
    const len = Math.abs(z2 - z1);
    const count = Math.max(2, Math.round(len / 6));
    for (let i = 1; i < count; i++) {
      const zz = z1 + (len * i) / count;
      this.box(faceX - w, y1 + 1.5, zz, faceX + w, y1 + 2.55, zz + 0.28, MAT.red, {
        collide: false,
        cast: false,
      });
    }
  }

  // -- decals ----------------------------------------------------------------

  private textTexture(text: string, color: string, bg = 'transparent'): THREE.Texture {
    const key = `${text}|${color}|${bg}`;
    const existing = this.decalTextures.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    if (bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.font = '800 128px Inter, Helvetica, Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.decalTextures.set(key, tex);
    return tex;
  }

  floorDecal(text: string, x: number, z: number, top: number, w: number, color = '#e01f33'): void {
    if (!HAS_DOM) return;
    const tex = this.textTexture(text, color);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, top + 0.08, z);
    mesh.renderOrder = 2;
    this.group.add(mesh);
    this.routeMeshes.push(mesh);
  }

  private routeMeshes: THREE.Mesh[] = [];

  /** Red plate + chevron on a jump takeoff edge. */
  jumpMarker(x: number, z: number, top: number, width = 3, facing = 1): void {
    this.box(x - width / 2, top + 0.06, z - 0.35, x + width / 2, top + 0.1, z + 0.35, MAT.red, {
      collide: false,
      cast: false,
    });
    // two chevrons pointing toward the gap
    for (let i = 0; i < 2; i++) {
      const zz = z + facing * (0.55 + i * 0.0);
      this.box(x - 0.5, top + 0.06, zz, x + 0.5, top + 0.11, zz + facing * 0.5, MAT.white, {
        collide: false,
        cast: false,
      });
    }
  }

  checkpointRing(x: number, z: number, top: number): void {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.055, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xff2b40 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, top + 0.09, z);
    this.group.add(ring);
    this.routeMeshes.push(ring as unknown as THREE.Mesh);

    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.8, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff3348, transparent: true, opacity: 0.14, depthWrite: false }),
    );
    glow.position.set(x, top + 0.95, z);
    this.group.add(glow);
  }

  finishGate(x: number, z: number, top: number): void {
    const halfW = 5.2;
    this.blob(x - halfW, z, top, 3.2, 5.0, 0.45);
    this.blob(x + halfW, z, top, 3.2, 5.0, 0.45);
    this.box(x - halfW - 0.5, top, z - 0.5, x - halfW + 0.5, top + 5.6, z + 0.5, MAT.red, { collide: true });
    this.box(x + halfW - 0.5, top, z - 0.5, x + halfW + 0.5, top + 5.6, z + 0.5, MAT.red, { collide: true });
    this.box(x - halfW - 0.9, top + 5.6, z - 0.55, x + halfW + 0.9, top + 6.4, z + 0.55, MAT.red, { collide: false });
    this.box(x - halfW - 1.2, top + 5.9, z - 0.6, x + halfW + 1.2, top + 6.1, z + 0.6, MAT.redGlow, {
      collide: false,
      cast: false,
    });

    // FINISH sign
    if (!HAS_DOM) return;
    const tex = this.textTexture('FINISH', '#ffffff', 'rgba(224,31,51,1)');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.15),
      new THREE.MeshBasicMaterial({ map: tex }),
    );
    sign.position.set(x, top + 3.4, z + 0.56);
    this.group.add(sign);

    // checkered floor strip
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 === 0 ? '#ffffff' : '#1a1f26';
        ctx.fillRect(i * 16, j * 16, 16, 16);
      }
    }
    const stripTex = new THREE.CanvasTexture(c);
    stripTex.colorSpace = THREE.SRGBColorSpace;
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(10.4, 1.3),
      new THREE.MeshBasicMaterial({ map: stripTex }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, top + 0.09, z + 1.2);
    this.group.add(strip);
  }

  dispose(): void {
    this.decalTextures.forEach((t) => t.dispose());
    this.decalTextures.clear();
    this.deckMats.length = 0;
  }
}

// ---------------------------------------------------------------------------
// procedural textures
// ---------------------------------------------------------------------------

/** Light concrete roof deck with faint panel joints and weathering. */
function concreteTexture(): THREE.Texture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eef1f4';
  ctx.fillRect(0, 0, S, S);

  // subtle cloudy staining
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 8 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() > 0.5;
    g.addColorStop(0, dark ? 'rgba(176,186,196,0.13)' : 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // panel joints
  ctx.strokeStyle = 'rgba(150,162,173,0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    const p = (S / 4) * i;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(S, p);
    ctx.stroke();
  }
  // fine grit
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(160,170,180,0.1)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(Math.random() * S, Math.random() * S, 1.4, 1.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------------------
// the actual level
// ---------------------------------------------------------------------------

export function buildLevel(): LevelBuild {
  const textures: LevelTextures = {
    deck: HAS_DOM ? concreteTexture() : null,
    facade: HAS_DOM ? facadeTexture('#eef3f6', '#a9bfd0', '#7c97ac', 8, 18) : null,
  };
  const b = new LevelBuilder(textures);

  // ===== SECTION 1 — movement tutorial =====================================
  b.roof(-16, 16, -24, 8, 0, 0);
  b.floorDecal('SPRINT', 0, 0.5, 0, 6);
  b.jumpMarker(0, -1.4, 0, 5, -1);

  // starter arch / signage
  b.box(-5.5, 0, 5.4, -4.9, 3.1, 6.0, MAT.red, { collide: true });
  b.box(4.9, 0, 5.4, 5.5, 3.1, 6.0, MAT.red, { collide: true });
  b.box(-5.5, 3.1, 5.4, 5.5, 3.7, 6.0, MAT.red, { collide: false });
  b.box(-5.2, 1.55, 6.02, 5.2, 2.9, 6.06, MAT.redGlow, { collide: false, cast: false });

  // tutorial vault crate
  b.vaultCrate(0, -3.6, 0, 3.4, 1.9, 1.02);

  // tutorial slide duct
  b.slideDuct(-9, 3, -10.6, 0);
  b.floorDecal('SLIDE', -3, -8.2, 0, 4);

  // rooftop clutter
  b.acUnit(-12.5, -4.5, 0);
  b.acUnit(-12.5, -12.5, 0, 2.0, 1.4, 1.0);
  b.acUnit(11.5, -6.5, 0, 2.4, 1.8, 1.3);
  b.hut(11.8, -16.5, 0, 5.4, 5.6, 3.4);
  b.rail(-15.4, 7.4, 15.4, 7.4, 0, 1.05);
  b.rail(-15.4, 7.4, -15.4, -23.2, 0, 1.05);
  b.rail(15.4, 7.4, 15.4, -23.2, 0, 1.05);
  b.antenna(-14, -20, 0, 6);
  b.scaffold(-11.5, -20.5, 0, 9, 2.6);
  b.ventPipe(-6.8, -18.5, 0, 2.4);
  b.ventPipe(8.5, -20.5, 0, 1.8);
  b.checkpointRing(0, 3.4, 0);

  // small step-down ledge (tutorial gap)
  b.roof(-7, 7, -34, -28.5, -0.4, 1);
  b.rail(6.6, -28.9, 6.6, -33.6, -0.4, 0.9);
  b.rail(-6.6, -28.9, -6.6, -33.6, -0.4, 0.9);
  b.jumpMarker(0, -33.7, -0.4, 4.5, -1);

  // ===== SECTION 2 — rooftop jumps =========================================
  b.roof(-9, 9, -52, -38, -1.0, 0);
  b.jumpMarker(0, -51.6, -1.0, 5, -1);
  b.jumpMarker(0, -38.3, -1.0, 5, 1);
  b.acUnit(-6, -43, -1.0);
  b.acUnit(-6, -47.5, -1.0, 1.8, 1.5, 0.95);
  b.hut(6, -46, -1.0, 4.6, 4.2, 2.9);
  b.ventPipe(-8, -50, -1.0, 2.6);
  b.rail(8.6, -38.4, 8.6, -51.6, -1.0);
  b.checkpointRing(-1.5, -44, -1.0);

  b.roof(-5, 11, -66, -58, -1.8, 1);
  b.jumpMarker(0, -58.4, -1.8, 5, 1);
  b.jumpMarker(0, -65.6, -1.8, 5, -1);
  b.acUnit(7.5, -61, -1.8);
  b.acUnit(7.5, -64, -1.8, 1.8, 1.4, 1.0);
  b.rail(-4.6, -58.4, -4.6, -65.6, -1.8);

  b.roof(-12, 2, -80, -72, -2.6, 0);
  b.jumpMarker(-5, -72.4, -2.6, 5, 1);
  b.jumpMarker(-5, -79.6, -2.6, 5, -1);
  b.antenna(0, -76, -2.6, 7.5);
  b.ventPipe(-10, -74, -2.6, 2.0);
  b.acUnit(-9.5, -78, -2.6, 2.0, 1.5, 1.0);

  b.roof(-10, 6, -92, -86, -3.0, 1);
  b.jumpMarker(-2, -86.4, -3.0, 5, 1);
  b.jumpMarker(-2, -91.6, -3.0, 5, -1);
  b.acUnit(3.5, -89, -3.0, 2.2, 1.6, 1.1);
  b.rail(5.6, -86.4, 5.6, -91.6, -3.0);
  b.checkpointRing(-2, -89.5, -3.0);

  // ===== SECTION 3 — sliding challenge =====================================
  b.roof(-10, 10, -130, -98, -3.2, 0);
  b.floorDecal('SLIDE!', 0, -100.5, -3.2, 5);
  b.slideDuct(-10, 10, -104, -3.2);
  b.slideDuct(-10, 10, -110, -3.2);
  b.slideDuct(-10, 10, -116, -3.2);
  b.slideDuct(-10, 10, -122.5, -3.2);
  b.ventPipe(-8.5, -102, -3.2, 2.2);
  b.ventPipe(8.5, -118.2, -3.2, 2.0);
  b.rail(-9.6, -98.4, -9.6, -129.6, -3.2);
  b.checkpointRing(0, -101, -3.2);

  // wall-run section 1 ------------------------------------------------------
  // 16m gap, a tall red-striped wall on the right is the intended solution
  b.wallRunPanel(9.8, 10.8, -9.4, 3.0, -147, -126, true);
  b.floorDecal('WALL RUN', 7.6, -124, -3.2, 5);
  b.jumpMarker(7.6, -130.2, -3.2, 4, -1);

  b.roof(-10, 10, -172, -146, -3.6, 1);
  b.acUnit(-6.5, -151, -3.6);
  b.acUnit(-6.5, -155, -3.6, 1.8, 1.5, 1.0);
  b.hut(4.5, -160, -3.6, 5.2, 5.2, 3.2);
  b.ventPipe(-9, -168, -3.6, 2.4);
  b.rail(-9.6, -146.4, -9.6, -171.6, -3.6);
  b.jumpMarker(0, -171.6, -3.6, 5, -1);
  b.checkpointRing(0, -152, -3.6);

  // ===== SECTION 5 — combination ===========================================
  b.roof(-6, 6, -182, -176, -3.2, 0);
  b.vaultCrate(0, -179.5, -3.2, 3.0, 1.8, 1.0);
  b.jumpMarker(0, -176.4, -3.2, 4, 1);

  b.roof(-2, 12, -196, -188, -2.6, 1);
  b.slideDuct(-2, 12, -190, -2.6);
  b.floorDecal('SLIDE', 5, -188.6, -2.6, 4);
  b.rail(11.6, -188.4, 11.6, -195.6, -2.6);
  b.ventPipe(10.5, -194, -2.6, 1.8);

  // wall-run section 2 on the left
  b.wallRunPanel(-3.0, -2.0, -8.8, 3.4, -213, -193, false);
  b.floorDecal('WALL RUN', -1.2, -186.4, -2.6, 4.6);
  b.jumpMarker(-1.2, -196.2, -2.6, 3.4, -1);

  b.roof(-9, 7, -234, -212, -3.0, 0);
  b.acUnit(-5, -216, -3.0);
  b.acUnit(-5, -220, -3.0, 1.8, 1.4, 0.9);
  b.hut(2, -224, -3.0, 5.0, 5.0, 3.0);
  b.rail(-8.6, -212.4, -8.6, -233.6, -3.0);
  b.rail(6.6, -212.4, 6.6, -233.6, -3.0);
  b.jumpMarker(-1, -233.6, -3.0, 5, -1);
  b.checkpointRing(0, -218, -3.0);

  // ===== SECTION 6 — final sprint ==========================================
  b.roof(-6, 8, -244, -238, -3.6, 1);
  b.jumpMarker(1, -238.4, -3.6, 5, 1);
  b.jumpMarker(1, -243.6, -3.6, 5, -1);
  b.ventPipe(-4.5, -240, -3.6, 1.6);

  b.roof(-4, 10, -254, -248, -4.2, 0);
  b.jumpMarker(3, -248.4, -4.2, 5, 1);
  b.jumpMarker(3, -253.6, -4.2, 5, -1);
  b.acUnit(7.5, -251, -4.2, 2.0, 1.5, 1.0);

  b.roof(2, 14, -266, -260, -4.4, 1);
  b.jumpMarker(8, -260.4, -4.4, 5, 1);
  b.jumpMarker(8, -265.6, -4.4, 5, -1);
  b.antenna(12, -263, -4.4, 5);

  b.roof(-8, 6, -278, -272, -4.6, 0);
  b.jumpMarker(-1, -272.4, -4.6, 5, 1);
  b.jumpMarker(-1, -277.6, -4.6, 5, -1);
  b.ventPipe(4, -275, -4.6, 1.8);

  // finish rooftop
  b.roof(-16, 18, -320, -284, -4.8, 0);
  b.jumpMarker(0, -284.3, -4.8, 6, 1);
  b.finishGate(0, -302, -4.8);
  b.hut(-12, -311, -4.8, 6.5, 6.0, 3.6);
  b.acUnit(12, -306, -4.8, 2.6, 2.0, 1.3);
  b.acUnit(12, -312, -4.8, 2.6, 2.0, 1.3);
  b.antenna(16, -318, -4.8, 8);
  b.rail(17.4, -284.6, 17.4, -319.4, -4.8);
  b.rail(-15.4, -284.6, -15.4, -319.4, -4.8);
  b.floorDecal('FINISH', 0, -296, -4.8, 6);

  const spawn = { x: 0, y: 0, z: 3.4, yaw: 0 };

  const checkpoints: CheckpointDef[] = [
    { index: 0, label: 'ROOFTOP', x: 0, top: 0, z: 3.4, yaw: 0 },
    { index: 1, label: 'SKYLINE JUMPS', x: -1.5, top: -1.0, z: -44, yaw: 0 },
    { index: 2, label: 'EDGE RUN', x: -2, top: -3.0, z: -89.5, yaw: 0 },
    { index: 3, label: 'VENT TUNNELS', x: 0, top: -3.2, z: -101, yaw: 0 },
    { index: 4, label: 'HIGH WALL', x: 0, top: -3.6, z: -152, yaw: 0 },
    { index: 5, label: 'FINAL APPROACH', x: 0, top: -3.0, z: -218, yaw: 0 },
  ];

  const routeProgress = [
    { z: 3.4, label: 'START' },
    { z: -44, label: 'SKYLINE JUMPS' },
    { z: -101, label: 'VENT TUNNELS' },
    { z: -152, label: 'HIGH WALL' },
    { z: -218, label: 'HOME STRETCH' },
    { z: -302, label: 'FINISH' },
  ];

  const jumps: JumpDef[] = [
    { kind: 'jump', x: 0, fromZ: -24, fromTop: 0, toZ: -28.5, toTop: -0.4, toX: 0 },
    { kind: 'jump', x: 0, fromZ: -34, fromTop: -0.4, toZ: -38, toTop: -1.0, toX: 0 },
    { kind: 'jump', x: -1.5, fromZ: -52, fromTop: -1.0, toZ: -58, toTop: -1.8, toX: 3 },
    { kind: 'jump', x: 3, fromZ: -66, fromTop: -1.8, toZ: -72, toTop: -2.6, toX: -5 },
    { kind: 'jump', x: -5, fromZ: -80, fromTop: -2.6, toZ: -86, toTop: -3.0, toX: -2 },
    { kind: 'jump', x: -2, fromZ: -92, fromTop: -3.0, toZ: -98, toTop: -3.2, toX: 0 },
    { kind: 'wallrun', x: 9.3, fromZ: -130, fromTop: -3.2, toZ: -146, toTop: -3.6, toX: 2, wall: 'right' },
    { kind: 'jump', x: 0, fromZ: -172, fromTop: -3.6, toZ: -176, toTop: -3.2, toX: 0 },
    { kind: 'jump', x: 3, fromZ: -182, fromTop: -3.2, toZ: -188, toTop: -2.6, toX: 5 },
    { kind: 'wallrun', x: -1.35, fromZ: -196, fromTop: -2.6, toZ: -212, toTop: -3.0, toX: 0, wall: 'left', runUp: 4 },
    { kind: 'jump', x: 0, fromZ: -234, fromTop: -3.0, toZ: -238, toTop: -3.6, toX: 1 },
    { kind: 'jump', x: 1, fromZ: -244, fromTop: -3.6, toZ: -248, toTop: -4.2, toX: 3 },
    { kind: 'jump', x: 3, fromZ: -254, fromTop: -4.2, toZ: -260, toTop: -4.4, toX: 8 },
    { kind: 'jump', x: 8, fromZ: -266, fromTop: -4.4, toZ: -272, toTop: -4.6, toX: -1 },
    { kind: 'jump', x: -1, fromZ: -278, fromTop: -4.6, toZ: -284, toTop: -4.8, toX: 0 },
  ];

  return {
    world: b.world,
    group: b.group,
    spawn,
    checkpoints,
    finishZ: -302,
    finishMinZ: -303.2,
    killY: -34,
    routeProgress,
    totalLength: 3.4 - -302,
    jumps,
  };
}
