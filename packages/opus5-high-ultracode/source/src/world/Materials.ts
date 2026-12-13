import * as THREE from 'three';
import {
  COLOR_CONCRETE,
  COLOR_GLASS,
  COLOR_GRAY,
  COLOR_RED,
  COLOR_RED_DEEP,
  COLOR_WHITE,
  COLOR_WHITE_WARM,
} from '../core/Constants.ts';
import { makeRng } from '../core/MathUtils.ts';

/**
 * Shared material + geometry library.
 *
 * Everything here is procedural: the few textures are painted into an offscreen
 * canvas at start-up, so the game ships with zero asset files. Materials are
 * shared across every mesh in the level, which keeps the draw-call count and
 * the GPU state changes low.
 *
 * Art direction (see reference/ref-1-zipline.png, reference/ref-2-rooftop.png):
 * bleached near-white architecture, cool grey shadows, blue-tinted glass, and a
 * single saturated red used only on things the player is meant to touch.
 */
export class MaterialLibrary {
  readonly roofWhite: THREE.MeshStandardMaterial;
  readonly roofGravel: THREE.MeshStandardMaterial;
  readonly concrete: THREE.MeshStandardMaterial;
  readonly wallWhite: THREE.MeshStandardMaterial;
  readonly wallPanel: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshStandardMaterial;
  readonly metalDark: THREE.MeshStandardMaterial;
  readonly metalLight: THREE.MeshStandardMaterial;
  readonly red: THREE.MeshStandardMaterial;
  readonly redDark: THREE.MeshStandardMaterial;
  readonly redEmissive: THREE.MeshStandardMaterial;
  readonly grate: THREE.MeshStandardMaterial;
  readonly skylight: THREE.MeshPhysicalMaterial;
  readonly cityWhite: THREE.MeshStandardMaterial;
  readonly cityGlass: THREE.MeshStandardMaterial;
  readonly cityDark: THREE.MeshStandardMaterial;
  readonly cityFar: THREE.MeshStandardMaterial;

  /** Unit cube, 1x1x1, centred on the origin. Scale it per mesh. */
  readonly unitBox: THREE.BoxGeometry;
  /** Unit cylinder, radius 0.5, height 1. */
  readonly unitCylinder: THREE.CylinderGeometry;
  /** Unit plane, 1x1, facing +Y after a -90deg X rotation. */
  readonly unitPlane: THREE.PlaneGeometry;

  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];

  constructor() {
    const grain = this.makeGrainTexture(256, 0.055, 2);
    const coarseGrain = this.makeGrainTexture(256, 0.14, 4);
    const panel = this.makePanelTexture();
    const grateTex = this.makeGrateTexture();
    const windows = this.makeWindowTexture();
    const cityWindows = this.makeCityWindowTexture();

    this.roofWhite = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_WHITE,
        roughness: 0.92,
        metalness: 0.0,
        map: grain,
      }),
    );
    this.roofGravel = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_WHITE_WARM,
        roughness: 0.98,
        metalness: 0.0,
        map: coarseGrain,
      }),
    );
    this.concrete = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_CONCRETE,
        roughness: 0.95,
        metalness: 0.0,
        map: grain,
      }),
    );
    this.wallWhite = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_WHITE,
        roughness: 0.85,
        metalness: 0.02,
        map: grain,
      }),
    );
    this.wallPanel = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_WHITE_WARM,
        roughness: 0.8,
        metalness: 0.05,
        map: panel,
      }),
    );
    this.glass = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_GLASS,
        roughness: 0.09,
        metalness: 0.82,
        map: windows,
        envMapIntensity: 3.4,
      }),
    );
    this.metalDark = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0x5c6670,
        roughness: 0.58,
        metalness: 0.42,
        map: grain,
        envMapIntensity: 2.6,
      }),
    );
    this.metalLight = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_GRAY,
        roughness: 0.38,
        metalness: 0.48,
        envMapIntensity: 2.8,
      }),
    );
    this.red = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_RED,
        roughness: 0.52,
        metalness: 0.06,
        emissive: new THREE.Color(COLOR_RED),
        emissiveIntensity: 0.11,
      }),
    );
    this.redDark = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_RED_DEEP,
        roughness: 0.6,
        metalness: 0.12,
      }),
    );
    this.redEmissive = this.mat(
      new THREE.MeshStandardMaterial({
        color: COLOR_RED_DEEP,
        roughness: 0.4,
        metalness: 0.0,
        emissive: new THREE.Color(COLOR_RED),
        emissiveIntensity: 0.45,
      }),
    );
    this.grate = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0x6d7883,
        roughness: 0.86,
        metalness: 0.14,
        map: grateTex,
        envMapIntensity: 1.6,
      }),
    );
    this.skylight = this.mat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdfeaf2,
        roughness: 0.18,
        metalness: 0.0,
        transmission: 0.55,
        thickness: 0.3,
        transparent: true,
        opacity: 0.72,
        envMapIntensity: 1.2,
      }),
    ) as THREE.MeshPhysicalMaterial;
    this.cityWhite = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f7fa,
        roughness: 0.9,
        metalness: 0.0,
        map: cityWindows,
        envMapIntensity: 1.2,
      }),
    );
    this.cityGlass = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0x9cc0dd,
        roughness: 0.15,
        metalness: 0.74,
        map: cityWindows,
        envMapIntensity: 3.2,
      }),
    );
    this.cityDark = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0x9fb0c0,
        roughness: 0.74,
        metalness: 0.12,
        map: cityWindows,
        envMapIntensity: 1.4,
      }),
    );
    this.cityFar = this.mat(
      new THREE.MeshStandardMaterial({
        color: 0xc3d6e6,
        roughness: 1.0,
        metalness: 0.0,
        fog: true,
      }),
    );

    this.unitBox = this.geo(new THREE.BoxGeometry(1, 1, 1));
    this.unitCylinder = this.geo(new THREE.CylinderGeometry(0.5, 0.5, 1, 16));
    this.unitPlane = this.geo(new THREE.PlaneGeometry(1, 1));
  }

  /* ------------------------------------------------------------ factories */

  /**
   * Convenience box builder. `x, y, z` is the CENTRE and `sx, sy, sz` the full
   * size, matching `CollisionWorld.addBoxCS` so level code can add the visual
   * and the collider with the same numbers.
   */
  box(
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.unitBox, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  cylinder(
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.unitCylinder, material);
    m.position.set(x, y, z);
    m.scale.set(radius * 2, height, radius * 2);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* ------------------------------------------------------------- textures */

  private makeGrainTexture(size: number, strength: number, scale: number): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return this.tex(new THREE.Texture());
    const img = ctx.createImageData(size, size);
    const rng = makeRng(0x51ab);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Cheap 2-octave value noise so the grain has some structure.
        const n =
          rng() * 0.6 +
          0.4 *
            (0.5 +
              0.5 *
                Math.sin((x / scale) * 0.21 + Math.cos((y / scale) * 0.17) * 2.0));
        const v = 255 * (1 - strength * 0.5 + (n - 0.5) * strength * 2);
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return this.tex(t);
  }

  /** Vertical ribbed panelling for building side walls. */
  private makePanelTexture(): THREE.Texture {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return this.tex(new THREE.Texture());
    ctx.fillStyle = '#f0f2f4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,134,148,0.30)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const x = (i / 8) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(120,134,148,0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (i / 4) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return this.tex(t);
  }

  /** Dark perforated roof grating, as seen in the rooftop reference shot. */
  private makeGrateTexture(): THREE.Texture {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const ctx = c.getContext('2d');
    if (!ctx) return this.tex(new THREE.Texture());
    ctx.fillStyle = '#8b96a1';
    ctx.fillRect(0, 0, s, s);
    const cells = 8;
    const step = s / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const g = ctx.createLinearGradient(x * step, y * step, (x + 1) * step, (y + 1) * step);
        g.addColorStop(0, '#454e57');
        g.addColorStop(1, '#161b20');
        ctx.fillStyle = g;
        ctx.fillRect(x * step + 1.6, y * step + 1.6, step - 3.2, step - 3.2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return this.tex(t);
  }

  /** Mullion grid for the playable-area glass facades. */
  private makeWindowTexture(): THREE.Texture {
    const w = 128;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return this.tex(new THREE.Texture());
    ctx.fillStyle = '#b9d2e6';
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(0x9e11);
    const cols = 4;
    const rows = 8;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const shade = 0.72 + rng() * 0.28;
        ctx.fillStyle = `rgba(${Math.round(150 * shade)},${Math.round(186 * shade)},${Math.round(214 * shade)},1)`;
        ctx.fillRect((x * w) / cols + 2, (y * h) / rows + 2, w / cols - 4, h / rows - 4);
      }
    }
    ctx.strokeStyle = 'rgba(236,242,247,0.85)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= cols; x++) {
      ctx.beginPath();
      ctx.moveTo((x * w) / cols, 0);
      ctx.lineTo((x * w) / cols, h);
      ctx.stroke();
    }
    for (let y = 0; y <= rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, (y * h) / rows);
      ctx.lineTo(w, (y * h) / rows);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return this.tex(t);
  }

  /**
   * Window banding for the background city. Tighter than the playable glass so
   * distant towers read as having many floors.
   */
  private makeCityWindowTexture(): THREE.Texture {
    const w = 64;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return this.tex(new THREE.Texture());
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(0, 0, w, h);
    const rows = 16;
    const rowH = h / rows;
    // Each floor is a pale spandrel with one thin glazing band, so a tower
    // reads as white architecture with window lines rather than a grey slab.
    const rng = makeRng(0x4d3c);
    for (let y = 0; y < rows; y++) {
      const band = 0.72 + rng() * 0.22;
      const bandTop = y * rowH + rowH * 0.34;
      const bandH = rowH * 0.42;
      ctx.fillStyle = `rgba(${Math.round(96 * band + 44)},${Math.round(116 * band + 50)},${Math.round(140 * band + 58)},1)`;
      ctx.fillRect(0, bandTop, w, bandH);
      // A few brighter panes catching the sky.
      for (let x = 0; x < 6; x++) {
        if (rng() > 0.42) continue;
        ctx.fillStyle = 'rgba(214,232,245,0.8)';
        ctx.fillRect((x * w) / 6 + 1, bandTop + 1, w / 6 - 2, bandH - 2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return this.tex(t);
  }

  /* -------------------------------------------------------------- helpers */

  private tex<T extends THREE.Texture>(t: T): T {
    this.textures.push(t);
    return t;
  }

  private mat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  dispose(): void {
    for (const t of this.textures) t.dispose();
    for (const m of this.materials) m.dispose();
    for (const g of this.geometries) g.dispose();
    this.textures.length = 0;
    this.materials.length = 0;
    this.geometries.length = 0;
  }
}
