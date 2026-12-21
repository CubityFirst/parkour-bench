/** Turns the course data into meshes: batched blocks, props and decals. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BoxBatcher } from '../render/BoxBatcher.ts';
import { ORANGE, RED, type Surfaces } from '../render/materials.ts';
import { bannerTexture, billboardTexture, canvasTexture, contactShadowTexture, seeded } from '../render/textures.ts';
import type { Block, Level, Prop } from './Level.ts';

const WHITE = 0xeef1f5;
const STEEL = 0x9aa5b4;
const DARK = 0x39414f;

/** Collects small coloured parts and merges them into a single mesh. */
export class PartBatcher {
  private readonly parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: number, matrix?: THREE.Matrix4): void {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    part.deleteAttribute('uv');
    if (matrix) part.applyMatrix4(matrix);
    const tint = new THREE.Color(color);
    const count = part.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(part);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0): void {
    const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.add(new THREE.BoxGeometry(w, h, d), color, matrix);
  }

  /** A round bar between two points. */
  rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, color: number, sides = 8): void {
    const direction = b.clone().sub(a);
    const geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), sides);
    const matrix = new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()),
      new THREE.Vector3(1, 1, 1),
    );
    this.add(geometry, color, matrix);
  }

  build(): THREE.Mesh {
    const geometry = mergeGeometries(this.parts)!;
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    // Lift each part by a little of its own colour so reds stay vivid in shade.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * step(vColor.g * 3.0, vColor.r) * 0.16;',
      );
    };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export class LevelMeshes {
  readonly group = new THREE.Group();
  private readonly flags: { mesh: THREE.Mesh; phase: number }[] = [];
  private readonly puffs: { sprite: THREE.Sprite; origin: THREE.Vector3; phase: number }[] = [];
  private readonly beacons: THREE.Mesh[] = [];

  constructor(level: Level, surfaces: Surfaces) {
    const boxes = new BoxBatcher(surfaces);
    for (const block of level.blocks) {
      if (block.hidden) continue;
      boxes.add({ ...block, casts: block.solid });
      if (block.top === 'roof') addCoping(boxes, block);
    }
    this.group.add(boxes.build());
    this.group.add(contactShadows(level.blocks));

    const parts = new PartBatcher();
    for (const prop of level.props) this.addProp(prop, parts);
    for (const line of level.ziplines) {
      const past = line.end.clone().addScaledVector(line.dir, 2.55);
      const before = line.start.clone().addScaledVector(line.dir, -0.5);
      parts.rod(before, past, 0.045, RED);
      parts.box(before.x, before.y, before.z, 0.3, 0.3, 0.3, DARK);
    }
    this.group.add(parts.build());
    this.addCheckpointBeacons(level);
  }

  /** Waves the flags, drifts steam and pulses the checkpoint lamps. */
  update(time: number, active: number): void {
    for (const flag of this.flags) {
      const position = flag.mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const u = position.getX(i);
        position.setZ(i, Math.sin(u * 4.2 - time * 7 + flag.phase) * 0.16 * u);
      }
      position.needsUpdate = true;
    }
    for (const puff of this.puffs) {
      const t = (time * 0.22 + puff.phase) % 1;
      puff.sprite.position.set(puff.origin.x + t * 1.3, puff.origin.y + 0.4 + t * 3.4, puff.origin.z);
      puff.sprite.scale.setScalar(0.5 + t * 2.6);
      puff.sprite.material.opacity = 0.42 * Math.sin(Math.PI * t);
    }
    this.beacons.forEach((beacon, i) => {
      const material = beacon.material as THREE.MeshBasicMaterial;
      const next = i + 1 === active + 1;
      material.color.setHex(i < active ? ORANGE : next ? RED : 0xc9d2de);
      beacon.scale.setScalar(next ? 1 + Math.sin(time * 5) * 0.18 : 1);
    });
  }

  private addCheckpointBeacons(level: Level): void {
    const parts = new PartBatcher();
    const lamp = new THREE.OctahedronGeometry(0.26);
    for (let i = 1; i < level.checkpoints.length; i++) {
      const { spawn, yaw } = level.checkpoints[i];
      // Stand the marker to the courier's right, out of the way.
      const x = spawn.x + Math.cos(yaw) * (yaw === 0 ? 5.6 : 0);
      const z = spawn.z + (yaw === 0 ? 0 : 5.2);
      parts.rod(new THREE.Vector3(x, spawn.y, z), new THREE.Vector3(x, spawn.y + 2.6, z), 0.05, STEEL);
      parts.box(x, spawn.y + 0.06, z, 0.6, 0.12, 0.6, DARK);
      const mesh = new THREE.Mesh(lamp, new THREE.MeshBasicMaterial({ color: 0xc9d2de }));
      mesh.position.set(x, spawn.y + 2.95, z);
      this.beacons.push(mesh);
      this.group.add(mesh);
    }
    this.group.add(parts.build());
  }

  private addProp(prop: Prop, parts: PartBatcher): void {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    switch (prop.kind) {
      case 'mast': {
        const { x, y, z, height } = prop;
        const r = 0.55;
        parts.box(x, y + 0.06, z, 1.75, 0.12, 1.75, RED);
        for (const sx of [-r, r]) {
          for (const sz of [-r, r]) parts.rod(v(x + sx, y, z + sz), v(x + sx * 0.8, y + height, z + sz * 0.8), 0.075, RED);
        }
        for (let h = 1.7; h < height; h += 1.9) {
          const k = r * (1 - (0.2 * h) / height);
          for (const s of [-1, 1]) {
            parts.box(x, y + h, z + s * k, k * 2, 0.09, 0.09, RED);
            parts.box(x + s * k, y + h, z, 0.09, 0.09, k * 2, RED);
          }
        }
        // Service cabinet with louvres.
        parts.box(x, y + 2.75, z + r + 0.08, 1.15, 1.45, 0.3, RED);
        for (let i = 0; i < 7; i++) parts.box(x, y + 2.3 + i * 0.15, z + r + 0.245, 0.62, 0.05, 0.03, 0x6d0803);
        parts.rod(v(x, y + height, z), v(x, y + height + 2.4, z), 0.05, RED);
        parts.box(x, y + height + 2.45, z, 0.22, 0.22, 0.22, ORANGE);
        const out = x > 0 ? 3.6 : -3.6;
        parts.rod(v(x, y + height * 0.95, z), v(x + out, y, z - 2.4), 0.04, RED, 5);
        break;
      }
      case 'flag': {
        const { x, y, z, height } = prop;
        parts.rod(v(x, y, z), v(x, y + height, z), 0.045, STEEL);
        const geometry = new THREE.PlaneGeometry(1.15, 0.7, 8, 1);
        geometry.translate(0.6, 0, 0);
        const mesh = new THREE.Mesh(
          geometry,
          new THREE.MeshLambertMaterial({ color: ORANGE, emissive: 0x3a1700, side: THREE.DoubleSide }),
        );
        mesh.position.set(x, y + height - 0.4, z);
        mesh.rotation.y = 0.5;
        this.flags.push({ mesh, phase: x + z });
        this.group.add(mesh);
        break;
      }
      case 'fan': {
        const { x, y, z, radius } = prop;
        parts.add(new THREE.CylinderGeometry(radius, radius, 0.07, 18), DARK, new THREE.Matrix4().makeTranslation(x, y + 0.035, z));
        parts.add(
          new THREE.TorusGeometry(radius, 0.05, 6, 22),
          STEEL,
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y + 0.09, z),
        );
        for (let i = 0; i < 3; i++) parts.box(x, y + 0.08, z, radius * 1.8, 0.02, 0.1, STEEL, (i * Math.PI) / 3);
        break;
      }
      case 'pipe': {
        const color = prop.red ? RED : 0xc3ccd8;
        const points = prop.points.map(([x, y, z]) => v(x, y, z));
        for (let i = 0; i < points.length - 1; i++) {
          parts.rod(points[i], points[i + 1], prop.radius, color, 12);
          const span = points[i].distanceTo(points[i + 1]);
          for (let d = 1.5; d < span; d += 4) {
            const at = points[i].clone().lerp(points[i + 1], d / span);
            const step = points[i + 1].clone().sub(points[i]).normalize().multiplyScalar(0.14);
            parts.rod(at, at.clone().add(step), prop.radius * 1.22, DARK, 12);
          }
        }
        for (const point of points) {
          parts.add(new THREE.SphereGeometry(prop.radius * 1.15, 10, 8), color, new THREE.Matrix4().makeTranslation(point.x, point.y, point.z));
        }
        break;
      }
      case 'billboard': {
        const { x, y, z, w, h, yaw, art } = prop;
        const forward = v(Math.sin(yaw), 0, Math.cos(yaw));
        parts.box(x, y, z, w + 0.3, h + 0.3, 0.06, DARK, yaw);
        const face = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshLambertMaterial({ map: billboardTexture(art), emissive: 0x111111 }),
        );
        face.position.set(x, y, z).addScaledVector(forward, 0.05);
        face.rotation.y = yaw;
        face.receiveShadow = true;
        this.group.add(face);
        break;
      }
      case 'chevron': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.55);
        shape.lineTo(0.9, -0.25);
        shape.lineTo(0.9, -0.65);
        shape.lineTo(0, 0.15);
        shape.lineTo(-0.9, -0.65);
        shape.lineTo(-0.9, -0.25);
        shape.closePath();
        const geometry = new THREE.ShapeGeometry(shape);
        geometry.rotateX(-Math.PI / 2);
        const matrix = new THREE.Matrix4().makeRotationY(prop.yaw).setPosition(prop.x, prop.y + 0.022, prop.z);
        parts.add(geometry, RED, matrix);
        break;
      }
      case 'steam': {
        const map = puffTexture();
        for (let i = 0; i < 4; i++) {
          const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }),
          );
          this.puffs.push({ sprite, origin: v(prop.x, prop.y, prop.z), phase: i / 4 });
          this.group.add(sprite);
        }
        parts.box(prop.x, prop.y + 0.14, prop.z, 0.55, 0.28, 0.55, STEEL);
        break;
      }
      case 'antenna': {
        const { x, y, z, height } = prop;
        parts.rod(v(x, y, z), v(x, y + height, z), 0.07, STEEL);
        for (let i = 0; i < 3; i++) parts.box(x, y + height - 0.35 - i * 0.55, z, 1.3 - i * 0.25, 0.05, 0.05, STEEL);
        parts.box(x, y + height + 0.1, z, 0.18, 0.18, 0.18, RED);
        break;
      }
      case 'tank': {
        const { x, y, z, radius, height } = prop;
        const at = (h: number) => new THREE.Matrix4().makeTranslation(x, y + h, z);
        for (const sx of [-0.7, 0.7]) {
          for (const sz of [-0.7, 0.7]) parts.rod(v(x + sx * radius, y, z + sz * radius), v(x + sx * radius, y + 0.9, z + sz * radius), 0.08, DARK);
        }
        parts.add(new THREE.CylinderGeometry(radius, radius, height - 0.9, 18), WHITE, at(0.9 + (height - 0.9) / 2));
        for (const h of [1.1, height - 0.3]) parts.add(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.12, 18), RED, at(h));
        parts.add(new THREE.ConeGeometry(radius * 1.06, 0.6, 18), STEEL, at(height + 0.3));
        break;
      }
      case 'door': {
        const { x, y, z, yaw } = prop;
        const f = v(Math.sin(yaw), 0, Math.cos(yaw));
        parts.box(x + f.x * 0.03, y + 1.22, z + f.z * 0.03, 1.55, 2.45, 0.08, DARK, yaw);
        parts.box(x + f.x * 0.07, y + 1.17, z + f.z * 0.07, 1.3, 2.3, 0.08, RED, yaw);
        parts.box(x + f.x * 0.13 + Math.cos(yaw) * 0.45, y + 1.1, z + f.z * 0.13, 0.22, 0.06, 0.05, STEEL, yaw);
        parts.box(x + f.x * 0.12, y + 1.75, z + f.z * 0.12, 0.6, 0.34, 0.03, WHITE, yaw);
        parts.box(x + f.x * 0.25, y + 2.62, z + f.z * 0.25, 2, 0.1, 0.6, WHITE, yaw);
        break;
      }
      case 'slideSign': {
        // Downward chevrons: "get under this".
        for (const offset of [-4.5, 0, 4.5]) {
          for (const lift of [0, 0.42]) {
            const y = prop.y + lift;
            for (const side of [-1, 1]) {
              const matrix = new THREE.Matrix4()
                .makeRotationZ(side * 0.62)
                .setPosition(prop.x + offset + side * 0.32, y, prop.z);
              parts.add(new THREE.BoxGeometry(0.86, 0.17, 0.03), RED, matrix);
            }
          }
        }
        break;
      }
      case 'wallMark': {
        // Built facing +Z pointing +X, then turned onto its wall.
        const turn = new THREE.Matrix4().makeRotationY(prop.yaw).setPosition(prop.x, prop.y, prop.z);
        for (const side of [-1, 1]) {
          const local = new THREE.Matrix4().makeRotationZ(-side * 0.72).setPosition(0, side * 0.27, 0);
          parts.add(new THREE.BoxGeometry(0.82, 0.13, 0.015), 0xf4f6f9, turn.clone().multiply(local));
        }
        break;
      }
      case 'vent': {
        const { x, y, z, yaw } = prop;
        const f = v(Math.sin(yaw), 0, Math.cos(yaw));
        parts.box(x, y + 0.65, z, 0.78, 1.3, 0.78, RED, yaw);
        parts.box(x + f.x * 0.2, y + 1.55, z + f.z * 0.2, 0.86, 0.6, 1.2, RED, yaw);
        parts.box(x + f.x * 0.81, y + 1.55, z + f.z * 0.81, 0.68, 0.44, 0.03, 0x4a0502, yaw);
        for (const h of [0.12, 0.7, 1.24]) parts.box(x, y + h, z, 0.86, 0.07, 0.86, 0xa80f07, yaw);
        break;
      }
      case 'railing': {
        const a = v(...prop.from);
        const b = v(...prop.to);
        const length = a.distanceTo(b);
        const posts = Math.max(1, Math.round(length / 1.8));
        for (let i = 0; i <= posts; i++) {
          const p = a.clone().lerp(b, i / posts);
          parts.rod(p, p.clone().setY(p.y + 1), 0.035, STEEL, 6);
        }
        for (const h of [0.55, 1]) parts.rod(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.035, h === 1 ? WHITE : STEEL, 6);
        break;
      }
      case 'springboard': {
        const { x0, x1, z0, z1, y } = prop;
        const high = 0.42;
        // A wedge rising toward the take-off edge.
        const points = [
          v(x0, y, z1), v(x1, y, z1), v(x1, y + high, z0), v(x0, y + high, z0),
          v(x0, y, z0), v(x1, y, z0),
        ];
        const faces = [0, 1, 2, 0, 2, 3, 0, 3, 4, 1, 5, 2, 4, 3, 2, 4, 2, 5];
        const geometry = new THREE.BufferGeometry().setFromPoints(faces.map((i) => points[i]));
        geometry.computeVertexNormals();
        parts.add(geometry, RED);
        break;
      }
      case 'frame': {
        const { x, y, z, width, height, banner } = prop;
        for (const side of [-width / 2, width / 2]) {
          parts.box(x + side, y + height / 2, z, 0.26, height, 0.26, RED);
          parts.box(x + side, y + 0.08, z, 0.8, 0.16, 0.8, RED);
        }
        parts.box(x, y + height, z, width + 0.26, 0.26, 0.26, RED);
        if (banner) {
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(width - 0.3, (width - 0.3) / 8),
            new THREE.MeshBasicMaterial({ map: bannerTexture(banner), side: THREE.FrontSide }),
          );
          sign.position.set(x, y + height - 0.85, z + 0.14);
          this.group.add(sign);
        }
        break;
      }
    }
  }
}

let puff: THREE.Texture | null = null;

function puffTexture(): THREE.Texture {
  puff ??= canvasTexture(
    64,
    64,
    (g) => {
      const random = seeded(5);
      for (let i = 0; i < 9; i++) {
        const x = 20 + random() * 24;
        const y = 20 + random() * 24;
        const blob = g.createRadialGradient(x, y, 0, x, y, 18);
        blob.addColorStop(0, 'rgba(255,255,255,0.5)');
        blob.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = blob;
        g.fillRect(0, 0, 64, 64);
      }
    },
    { repeat: false },
  );
  return puff;
}

/** A white stone lip around the top of each building. */
function addCoping(boxes: BoxBatcher, b: Block): void {
  const out = 0.09;
  const y0 = b.y1 - 0.45;
  const y1 = b.y1 - 0.015;
  const strip = (x0: number, x1: number, z0: number, z1: number): void =>
    boxes.add({ x0, x1, y0, y1, z0, z1, side: 'white', casts: false });
  strip(b.x0 - out, b.x1 + out, b.z0 - out, b.z0 + 0.02);
  strip(b.x0 - out, b.x1 + out, b.z1 - 0.02, b.z1 + out);
  strip(b.x0 - out, b.x0 + 0.02, b.z0 + 0.02, b.z1 - 0.02);
  strip(b.x1 - 0.02, b.x1 + out, b.z0 + 0.02, b.z1 - 0.02);
}

/**
 * Cheap ambient occlusion: a soft nine-slice shadow on the roof around every
 * object standing on it.
 */
function contactShadows(blocks: Block[]): THREE.Mesh {
  const roofs = blocks.filter((b) => b.top === 'roof');
  const positions: number[] = [];
  const uvs: number[] = [];
  const spread = 0.55;

  for (const b of blocks) {
    if (!b.solid || b.top === 'roof' || b.y1 - b.y0 < 0.25) continue;
    const roof = roofs.find(
      (r) => Math.abs(r.y1 - b.y0) < 0.01 && b.x1 > r.x0 && b.x0 < r.x1 && b.z1 > r.z0 && b.z0 < r.z1,
    );
    if (!roof) continue;
    const xs = [b.x0 - spread, b.x0, b.x1, b.x1 + spread].map((x) => Math.min(roof.x1, Math.max(roof.x0, x)));
    const zs = [b.z0 - spread, b.z0, b.z1, b.z1 + spread].map((z) => Math.min(roof.z1, Math.max(roof.z0, z)));
    const t = [0, 0.25, 0.75, 1];
    const y = roof.y1 + 0.008;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const quad = [
          [i, j], [i, j + 1], [i + 1, j + 1],
          [i, j], [i + 1, j + 1], [i + 1, j],
        ];
        for (const [a, c] of quad) {
          positions.push(xs[a], y, zs[c]);
          uvs.push(t[a], t[c]);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const material = new THREE.MeshBasicMaterial({
    map: contactShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return new THREE.Mesh(geometry, material);
}
