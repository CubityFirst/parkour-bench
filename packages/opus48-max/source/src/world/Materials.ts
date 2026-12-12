import * as THREE from 'three';
import { COLORS } from '../config';

/**
 * Shared geometry and materials. A single unit-box geometry is reused for
 * every box in the level (scaled per mesh), which keeps memory and GPU state
 * changes low. Materials are shared so the renderer can batch aggressively.
 */

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

function std(color: number, roughness: number, metalness = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/** Procedural window texture for glass facades (shared across all towers). */
function makeWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // glass base
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#b9d6ea');
  grad.addColorStop(1, '#7ea3c2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  // window grid (mullions)
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const cols = 6;
  const rows = 14;
  const pad = 1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = (x / cols) * c.width + pad;
      const py = (y / rows) * c.height + pad;
      const w = c.width / cols - pad * 2;
      const h = c.height / rows - pad * 2;
      // slight random brightness per pane for life
      const b = 0.5 + Math.random() * 0.5;
      ctx.fillStyle = `rgba(${210 * b},${228 * b},${242 * b},0.9)`;
      ctx.fillRect(px, py, w, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class Materials {
  readonly white = std(COLORS.WHITE, 0.82);
  readonly whiteWarm = std(COLORS.WHITE_WARM, 0.7);
  readonly concrete = std(COLORS.CONCRETE, 0.92);
  readonly concreteDark = std(COLORS.CONCRETE_DARK, 0.95);
  readonly red: THREE.MeshStandardMaterial;
  readonly redDark = std(COLORS.RED_DARK, 0.55);
  readonly darkMetal = std(COLORS.DARK_METAL, 0.5, 0.3);
  readonly orange: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshStandardMaterial;
  readonly windowTex: THREE.CanvasTexture;

  constructor() {
    // Red accents get a touch of emissive so they "pop" as runner-vision cues.
    this.red = new THREE.MeshStandardMaterial({
      color: COLORS.RED,
      roughness: 0.5,
      metalness: 0.0,
      emissive: COLORS.RED,
      emissiveIntensity: 0.14,
    });
    this.orange = new THREE.MeshStandardMaterial({
      color: COLORS.ACCENT_ORANGE,
      roughness: 0.6,
      emissive: COLORS.ACCENT_ORANGE,
      emissiveIntensity: 0.1,
    });
    this.windowTex = makeWindowTexture();
    this.glass = new THREE.MeshStandardMaterial({
      color: COLORS.GLASS,
      roughness: 0.18,
      metalness: 0.15,
      map: this.windowTex,
    });
  }

  dispose(): void {
    for (const m of [
      this.white, this.whiteWarm, this.concrete, this.concreteDark,
      this.red, this.redDark, this.darkMetal, this.orange, this.glass,
    ]) {
      m.dispose();
    }
    this.windowTex.dispose();
  }
}

/** Create a box mesh from the shared unit geometry, positioned by min/max. */
export function boxMesh(
  min: THREE.Vector3,
  max: THREE.Vector3,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX, material);
  mesh.scale.set(max.x - min.x, max.y - min.y, max.z - min.z);
  mesh.position.set((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2);
  return mesh;
}
