import * as THREE from 'three';
import type { Materials } from '../../render/Materials';
import { PALETTE } from '../../render/palette';
import { canvasTexture } from '../../render/textures';
import { TAU } from '../../util/math';

/** Tints for the neutral `paint` and `steel` materials. */
export const TINT = {
  white: 0xf3f5f5,
  light: 0xdfe4e7,
  steel: 0xc2cad1,
  mid: PALETTE.midGray,
  dark: PALETTE.darkGray,
  black: PALETTE.graphite,
} as const;

/** Tints for the route red: multiplied with it, so they only ever make it deeper. */
export const RED = {
  full: 0xffffff,
  frame: 0xc4c4c4,
  deep: 0x8a8a8a,
  gap: 0x3c3c3c,
} as const;

export interface PropMaterials {
  /** White route signage: chevrons, lines and lips on red objects. */
  sign: THREE.MeshStandardMaterial;
  /** Wire guard in front of fans. A texture, because real wires that thin would only shimmer. */
  guard: THREE.MeshStandardMaterial;
  /** Galvanised small parts: bolts, straps, flanges. Too fine to be worth a place in the shadow maps. */
  steel: THREE.MeshStandardMaterial;
  /** Dark heat-exchanger fins. The sheet behind them casts the shadow. */
  coil: THREE.MeshStandardMaterial;
  /** Darkens the floor around the foot of an object. */
  contact: THREE.MeshBasicMaterial;
}

const cache = new WeakMap<Materials, PropMaterials>();

/** The few materials only the props need. Created once per Materials instance and disposed with it. */
export function propMaterials(materials: Materials): PropMaterials {
  let result = cache.get(materials);
  if (!result) cache.set(materials, (result = create(materials)));
  return result;
}

function create(materials: Materials): PropMaterials {
  const sign = materials.decal({
    color: PALETTE.white,
    emissive: PALETTE.white,
    emissiveIntensity: 0.12,
    roughness: 0.7,
  });

  // One guard fills the whole tile; its UVs run 0..1 across the disc.
  const wires = materials.track(
    canvasTexture(512, 512, { x: 1, y: 1 }, 3, (ctx, { w }) => {
      const c = w / 2;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, w);
      ctx.strokeStyle = '#fff';
      for (let i = 1; i <= 12; i++) {
        ctx.lineWidth = i === 12 ? 12 : 4.5;
        ctx.beginPath();
        ctx.arc(c, c, (i / 12) * (c - 8), 0, TAU);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * TAU + TAU / 16;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.lineTo(c + Math.cos(angle) * (c - 8), c + Math.sin(angle) * (c - 8));
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(c, c, c * 0.17, 0, TAU);
      ctx.fill();
    }, false),
  );
  const guard = materials.standard({ alphaMap: wires, transparent: true, depthWrite: false, roughness: 0.5 });
  guard.userData.flat = true;

  const steel = materials.own(materials.metal.clone());
  steel.userData.flat = true;
  const coil = materials.own(materials.grille.clone());
  coil.userData.flat = true;

  const contact = materials.own(
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      blending: THREE.MultiplyBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  );
  contact.userData.flat = true;

  return { sign, guard, steel, coil, contact };
}
