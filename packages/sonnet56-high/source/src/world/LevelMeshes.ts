// Turns the level data into meshes. Anything solid is drawn exactly where it collides.

import * as THREE from 'three';

import type { Deco, LevelData } from './Level.ts';
import { Batcher, boxGeometry, tubeGeometry, withStyle } from './Geometry.ts';
import { FACADE, PALETTE, type Materials } from './Materials.ts';
import type { Box, Collider } from './types.ts';

export interface LevelMeshes {
  group: THREE.Group;
  /** Flags, the finish beam and the checkpoint rings move. */
  update(time: number, activeCheckpoint: number): void;
}

export function buildLevelMeshes(level: LevelData, materials: Materials): LevelMeshes {
  const group = new THREE.Group();
  const solids = new Batcher();
  const trim = new Batcher();

  const arrowPaint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  let towers = 0;
  for (const c of level.colliders) addCollider(c);

  function addCollider(c: Collider): void {
    switch (c.kind) {
      case 'building': {
        const style = [FACADE.ribbon, FACADE.punched, FACADE.glass, FACADE.ribbon][towers++ % 4];
        solids.add(materials.facade, boxGeometry(c, style, 'sides'));
        solids.add(materials.roof, boxGeometry(c, 0, 'top'));
        cornice(c);
        break;
      }
      case 'block':
        solids.add(materials.white, boxGeometry(c));
        break;
      case 'rim':
        solids.add(materials.grey, boxGeometry(c));
        break;
      case 'red':
        solids.add(materials.red, boxGeometry(c));
        break;
      case 'duct':
        solids.add(materials.wall, boxGeometry(c));
        ductArrows(c);
        break;
      case 'wall':
        solids.add(materials.wall, boxGeometry(c));
        wallBands(c);
        break;
      case 'ac': {
        solids.add(materials.white, boxGeometry(c));
        // Louvres on the south face, a darker base and lid.
        for (let y = c.minY + 0.3; y < c.maxY - 0.15; y += 0.22) {
          trim.add(materials.dark, boxGeometry({ ...c, minX: c.minX + 0.2, maxX: c.maxX - 0.2, minY: y, maxY: y + 0.07, minZ: c.maxZ, maxZ: c.maxZ + 0.02 }));
        }
        trim.add(materials.grey, boxGeometry({ ...c, minX: c.minX - 0.015, maxX: c.maxX + 0.015, minY: c.minY, maxY: c.minY + 0.14, minZ: c.minZ - 0.015, maxZ: c.maxZ + 0.015 }));
        break;
      }
      case 'house':
        solids.add(materials.white, boxGeometry(c));
        solids.add(materials.dark, boxGeometry({ ...c, minX: c.minX - 0.15, maxX: c.maxX + 0.15, minY: c.maxY, maxY: c.maxY + 0.18, minZ: c.minZ - 0.15, maxZ: c.maxZ + 0.15 }));
        break;
      case 'bridge':
        solids.add(materials.grey, boxGeometry(c));
        break;
      // 'spring' steps are drawn as the ramp deco; 'mast' footprints as mast/gantry deco.
    }
  }

  /** A dark band just under each roof edge, so the edge reads clearly against the city. */
  function cornice(c: Box): void {
    const y0 = c.maxY - 0.55;
    const y1 = c.maxY - 0.004;
    const d = 0.12;
    for (const b of [
      { minX: c.minX - d, maxX: c.maxX + d, minZ: c.minZ - d, maxZ: c.minZ },
      { minX: c.minX - d, maxX: c.maxX + d, minZ: c.maxZ, maxZ: c.maxZ + d },
      { minX: c.minX - d, maxX: c.minX, minZ: c.minZ, maxZ: c.maxZ },
      { minX: c.maxX, maxX: c.maxX + d, minZ: c.minZ, maxZ: c.maxZ },
    ]) {
      trim.add(materials.grey, boxGeometry({ ...b, minY: y0, maxY: y1 }));
    }
  }

  /** A row of down-pointing chevrons on the approach face of a duct. */
  function ductArrows(c: Collider): void {
    for (let x = c.minX + 1.75; x < c.maxX - 1; x += 3) {
      const shape = new THREE.Shape();
      shape.moveTo(-0.4, 0.2);
      shape.lineTo(0, -0.2);
      shape.lineTo(0.4, 0.2);
      shape.lineTo(0.4, -0.02);
      shape.lineTo(0, -0.42);
      shape.lineTo(-0.4, -0.02);
      shape.closePath();
      const geometry = new THREE.ShapeGeometry(shape);
      geometry.translate(x, c.minY + 0.55, c.maxZ + 0.035);
      trim.add(arrowPaint, withStyle(geometry));
    }
  }

  /** White chevrons pointing the way along a wall-run panel. */
  function wallBands(c: Collider): void {
    const alongX = c.maxX - c.minX > c.maxZ - c.minZ;
    const length = alongX ? c.maxX - c.minX : c.maxZ - c.minZ;
    const y = c.maxY > 67 ? 62.6 : 60.9;
    for (let s = 3; s < length - 1; s += 3.2) {
      for (const side of [1, -1]) {
        const shape = new THREE.Shape();
        shape.moveTo(-0.45, 0.55);
        shape.lineTo(0, 0.55);
        shape.lineTo(0.55, 0);
        shape.lineTo(0, -0.55);
        shape.lineTo(-0.45, -0.55);
        shape.lineTo(0.1, 0);
        shape.closePath();
        const geometry = new THREE.ShapeGeometry(shape);
        if (alongX) {
          // Route runs +X along this wall.
          if (side < 0) geometry.scale(-1, 1, 1).rotateY(Math.PI);
          geometry.translate(c.minX + s, y, side > 0 ? c.maxZ + 0.012 : c.minZ - 0.012);
        } else {
          // Route runs -Z along this wall.
          geometry.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
          if (side < 0) geometry.scale(1, 1, -1);
          geometry.translate(side > 0 ? c.maxX + 0.012 : c.minX - 0.012, y, c.maxZ - s);
        }
        const flat = withStyle(geometry);
        trim.add(arrowPaint, flat);
      }
    }
  }

  const redPaint = new THREE.MeshStandardMaterial({
    color: PALETTE.red,
    emissive: 0x3a0502,
    roughness: 0.6,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const flags: THREE.Mesh[] = [];
  const flagMaterial = new THREE.MeshStandardMaterial({ color: PALETTE.orange, emissive: 0x3d1c00, side: THREE.DoubleSide });

  for (const d of level.deco) addDeco(d);

  function addDeco(d: Deco): void {
    switch (d.type) {
      case 'box':
        trim.add(materials[d.material], boxGeometry(d.box));
        break;
      case 'pipe':
        trim.add(
          d.material === 'red' ? materials.red : d.material === 'white' ? materials.white : materials.dark,
          tubeGeometry(new THREE.Vector3(d.from.x, d.from.y, d.from.z), new THREE.Vector3(d.to.x, d.to.y, d.to.z), d.radius),
        );
        break;
      case 'mast':
        mast(d.pos, d.height, d.width, d.cabinet);
        break;
      case 'arrow': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 1.4);
        shape.lineTo(1.1, 0.1);
        shape.lineTo(0.42, 0.1);
        shape.lineTo(0.42, -1.4);
        shape.lineTo(-0.42, -1.4);
        shape.lineTo(-0.42, 0.1);
        shape.lineTo(-1.1, 0.1);
        shape.closePath();
        const geometry = new THREE.ShapeGeometry(shape);
        geometry.rotateX(-Math.PI / 2);
        geometry.rotateY(d.yaw);
        geometry.translate(d.pos.x, d.pos.y, d.pos.z);
        trim.add(redPaint, withStyle(geometry));
        break;
      }
      case 'ramp': {
        const b = d.box;
        const w = b.maxX - b.minX;
        const length = b.maxZ - b.minZ;
        const h = b.maxY - b.minY;
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(length, 0);
        shape.lineTo(length, h);
        shape.closePath();
        const geometry = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
        // Shape x runs towards -Z so the ramp rises in the direction of travel.
        geometry.rotateY(Math.PI / 2);
        geometry.translate(b.minX, b.minY + 0.004, b.maxZ);
        trim.add(materials.red, withStyle(geometry));
        break;
      }
      case 'vent': {
        const geometry = new THREE.PlaneGeometry(1.2, 1.2);
        geometry.rotateX(-Math.PI / 2);
        geometry.translate(d.pos.x, d.pos.y + 0.012, d.pos.z);
        trim.add(materials.vent, withStyle(geometry));
        break;
      }
      case 'flag': {
        trim.add(materials.metal, tubeGeometry(new THREE.Vector3(d.pos.x, d.pos.y, d.pos.z), new THREE.Vector3(d.pos.x, d.pos.y + d.height, d.pos.z), 0.04, 6));
        const cloth = new THREE.PlaneGeometry(1.3, 0.75, 8, 1);
        cloth.translate(0.65, 0, 0);
        const flag = new THREE.Mesh(cloth, flagMaterial);
        flag.position.set(d.pos.x, d.pos.y + d.height - 0.45, d.pos.z);
        flag.userData.base = Float32Array.from(cloth.getAttribute('position').array);
        flags.push(flag);
        group.add(flag);
        break;
      }
      case 'billboard': {
        const material = new THREE.MeshBasicMaterial({ map: billboardTexture(d.art, d.width / d.height) });
        material.map!.anisotropy = 8;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(d.width, d.height), material);
        panel.position.set(d.pos.x, d.pos.y, d.pos.z);
        panel.rotation.y = d.facing;
        group.add(panel);
        // Legs down to the roof for free-standing signs.
        if (d.art === 0 || d.art === 2) {
          const right = new THREE.Vector3(Math.cos(d.facing), 0, -Math.sin(d.facing));
          for (const side of [-0.4, 0.4]) {
            const base = new THREE.Vector3(d.pos.x, 59.6, d.pos.z).addScaledVector(right, side * d.width);
            trim.add(materials.dark, tubeGeometry(base, base.clone().setY(d.pos.y - d.height / 2 + 0.2), 0.12));
          }
        }
        break;
      }
    }
  }

  /** A red lattice mast, with an equipment cabinet on the face you approach from. */
  function mast(pos: { x: number; y: number; z: number }, height: number, width: number, cabinet: boolean): void {
    const h = width / 2 - 0.1;
    const corner = (i: number, y: number) =>
      new THREE.Vector3(pos.x + (i === 1 || i === 2 ? h : -h), y, pos.z + (i >= 2 ? h : -h));
    for (let i = 0; i < 4; i++) {
      trim.add(materials.red, tubeGeometry(corner(i, pos.y), corner(i, pos.y + height), 0.09));
      for (let y = 0; y < height; y += 2) {
        trim.add(materials.red, tubeGeometry(corner(i, pos.y + y), corner((i + 1) % 4, pos.y + y), 0.04, 5));
        trim.add(materials.red, tubeGeometry(corner(i, pos.y + y), corner((i + 1) % 4, pos.y + Math.min(height, y + 2)), 0.03, 5));
      }
    }
    trim.add(materials.red, boxGeometry({ minX: pos.x - width / 2, maxX: pos.x + width / 2, minY: pos.y, maxY: pos.y + 0.18, minZ: pos.z - width / 2, maxZ: pos.z + width / 2 }));
    trim.add(materials.metal, tubeGeometry(new THREE.Vector3(pos.x, pos.y + height, pos.z), new THREE.Vector3(pos.x, pos.y + height + 3, pos.z), 0.05, 5));
    if (cabinet) {
      const face = pos.z + width / 2;
      trim.add(materials.red, boxGeometry({ minX: pos.x - 0.8, maxX: pos.x + 0.8, minY: pos.y + 2.1, maxY: pos.y + 3.9, minZ: face - 0.35, maxZ: face + 0.05 }));
      for (let y = 2.4; y < 3.6; y += 0.14) {
        trim.add(materials.dark, boxGeometry({ minX: pos.x - 0.35, maxX: pos.x + 0.45, minY: pos.y + y, maxY: pos.y + y + 0.05, minZ: face + 0.05, maxZ: face + 0.065 }));
      }
    }
  }

  solids.build(group);
  trim.build(group);

  // A tall translucent beam marks the finish from far away.
  const finish = level.finish;
  const beamMaterial = new THREE.MeshBasicMaterial({ color: PALETTE.red, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 140, 20, 1, true), beamMaterial);
  beam.position.set((finish.minX + finish.maxX) / 2, 120, finish.minZ + 2);
  group.add(beam);

  // Checkpoint rings lie flat at each respawn point; they light up once passed.
  const ringGeometry = new THREE.RingGeometry(0.85, 1.05, 32);
  ringGeometry.rotateX(-Math.PI / 2);
  const rings = level.checkpoints.map((cp) => {
    const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: PALETTE.red, transparent: true, depthWrite: false }));
    ring.position.set(cp.spawn.x, cp.spawn.y + 0.035, cp.spawn.z);
    group.add(ring);
    return ring;
  });

  return {
    group,
    update(time, activeCheckpoint) {
      for (const flag of flags) {
        const position = flag.geometry.getAttribute('position') as THREE.BufferAttribute;
        const base = flag.userData.base as Float32Array;
        for (let i = 0; i < position.count; i++) {
          const x = base[i * 3];
          position.setZ(i, Math.sin(x * 4 - time * 7 + flag.position.z) * 0.14 * x);
        }
        position.needsUpdate = true;
      }
      beamMaterial.opacity = 0.2 + Math.sin(time * 3) * 0.05;
      rings.forEach((ring, i) => {
        ring.material.color.setHex(i <= activeCheckpoint ? PALETTE.red : 0x8d99a6);
        ring.material.opacity = i <= activeCheckpoint ? 0.75 : 0.45;
        ring.visible = i > 0;
      });
    },
  };
}

/** Original signage for the fictional city of the game. */
function billboardTexture(art: number, aspect: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round(1024 / aspect);
  const g = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;
  const font = (px: number, weight = 800) => `${weight} ${px}px "Segoe UI", Arial, sans-serif`;
  g.textBaseline = 'middle';

  if (art === 0) {
    g.fillStyle = '#e4281b';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff';
    g.font = font(H * 0.3);
    g.fillText('EASTSIDE', W * 0.06, H * 0.42, W * 0.54);
    g.font = font(H * 0.1, 600);
    g.fillText('SAME-HOUR PARCELS  ·  BY ROOF', W * 0.065, H * 0.72, W * 0.54);
    for (let i = 0; i < 3; i++) {
      const x = W * 0.68 + i * W * 0.085;
      g.beginPath();
      g.moveTo(x, H * 0.22);
      g.lineTo(x + W * 0.06, H * 0.22);
      g.lineTo(x + W * 0.13, H * 0.5);
      g.lineTo(x + W * 0.06, H * 0.78);
      g.lineTo(x, H * 0.78);
      g.lineTo(x + W * 0.07, H * 0.5);
      g.closePath();
      g.fill();
    }
  } else if (art === 1) {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e4281b';
    g.fillRect(0, 0, W * 0.03, H);
    g.font = font(H * 0.46);
    g.fillStyle = '#1b222b';
    g.fillText('KITE & CO.', W * 0.08, H * 0.52, W * 0.6);
    g.fillStyle = '#e4281b';
    g.fillText('›››', W * 0.76, H * 0.47, W * 0.18);
  } else if (art === 2) {
    g.fillStyle = '#f28a1e';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(W * 0.19, H * 0.5, H * 0.3, 0, Math.PI * 2);
    g.fill();
    g.font = font(H * 0.25);
    g.fillText('SOLSTICE', W * 0.39, H * 0.39);
    g.font = font(H * 0.12, 600);
    g.fillText('SKYLINE TRANSIT', W * 0.395, H * 0.65);
  } else {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e4281b';
    g.font = font(H * 0.7);
    g.textAlign = 'center';
    g.fillText('DROP POINT', W / 2, H * 0.53);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 6; x++) {
        if ((x + y) % 2) continue;
        g.fillRect((x * H) / 4, (y * H) / 4, H / 4, H / 4);
        g.fillRect(W - ((x + 1) * H) / 4, (y * H) / 4, H / 4, H / 4);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
