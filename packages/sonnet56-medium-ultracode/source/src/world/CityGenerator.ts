/**
 * Procedural background city seen from the rooftops. Purely visual, never
 * collides. Everything is seeded so the skyline is identical on every run.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LevelData } from '../types';

const STREET_Y = -80;
/** Block pitch of the street grid; streets run along multiples of this. */
const PITCH = 36;
const STREET_WIDTH = 10;
/** Required horizontal gap to any level box / zipline (spec: 14 m). */
const CLEARANCE = 15;
/** Within this range of the route, buildings stay well below the roofs. */
const NEAR = 60;
const DROP = 8;
/** Head room reserved for roof clutter under a building's height ceiling. */
const CLUTTER = 4;

const VERMILION = 0xd8432b;
const ORANGE = 0xee7a22;

/** Facade shader styles. */
const BANDS = 0;
const PUNCHED = 1;
const GLASS = 2;
const FINS = 3;

type Rng = () => number;

/** mulberry32 */
function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const range = (r: Rng, lo: number, hi: number): number => lo + (hi - lo) * r();
const pick = <T>(r: Rng, items: readonly T[]): T => items[Math.floor(r() * items.length)];

/** Footprint rectangle on the XZ plane with the height of its walkable top. */
interface Obstacle {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  /** World-space base and top. */
  base: number;
  top: number;
  rotY: number;
  style: number;
  color: number;
}

interface Instance {
  matrix: THREE.Matrix4;
  color: number;
}

// ---------------------------------------------------------------------------
// Route exclusion
// ---------------------------------------------------------------------------

function collectObstacles(level: LevelData): Obstacle[] {
  const list: Obstacle[] = level.boxes.map((b) => ({
    x0: b.min[0], x1: b.max[0], z0: b.min[2], z1: b.max[2], top: b.max[1],
  }));
  for (const line of level.ziplines) {
    const len = Math.hypot(line.to[0] - line.from[0], line.to[2] - line.from[2]);
    const steps = Math.max(1, Math.ceil(len / 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = THREE.MathUtils.lerp(line.from[0], line.to[0], t);
      const z = THREE.MathUtils.lerp(line.from[2], line.to[2], t);
      // The rider hangs about 2 m under the cable.
      const top = THREE.MathUtils.lerp(line.from[1], line.to[1], t) - 2;
      list.push({ x0: x, x1: x, z0: z, z1: z, top });
    }
  }
  if (list.length === 0) list.push({ x0: -5, x1: 5, z0: -5, z1: 5, top: 0 });
  return list;
}

interface Site {
  /** Horizontal gap to the closest obstacle. */
  dist: number;
  /** Highest y any geometry on this footprint may reach. */
  ceiling: number;
}

function surveySite(obstacles: Obstacle[], x: number, z: number, hw: number, hd: number): Site {
  let dist = Infinity;
  let closestTop = 0;
  let lowestNearTop = Infinity;
  for (const o of obstacles) {
    const dx = Math.max(0, o.x0 - (x + hw), x - hw - o.x1);
    const dz = Math.max(0, o.z0 - (z + hd), z - hd - o.z1);
    const d = Math.hypot(dx, dz);
    if (d < dist) {
      dist = d;
      closestTop = o.top;
    }
    if (d < NEAR && o.top < lowestNearTop) lowestNearTop = o.top;
  }
  // Beyond NEAR the ceiling rises gently so the view opens into a skyline.
  const ceiling = dist < NEAR ? lowestNearTop - DROP : closestTop - DROP + (dist - NEAR) * 0.3;
  return { dist, ceiling };
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

/** Lambert material with a world-scaled window grid driven by an `aStyle` attribute. */
function makeFacadeMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ fog: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aStyle;
varying float vStyle;
varying vec3 vCityPos;
varying vec3 vCityNormal;
varying vec4 vRoof; // local metres from centre, half size`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vStyle = aStyle;
vCityPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
vCityNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
vec2 size = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
vRoof = vec4(position.xz * size, size * 0.5);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vStyle;
varying vec3 vCityPos;
varying vec3 vCityNormal;
varying vec4 vRoof;

// Box-filtered periodic pulse, on for fract(x) in [a, b]. Avoids moire far away.
float cityPulse(float x, float a, float b) {
  float w = max(fwidth(x), 1e-4);
  float x0 = x - 0.5 * w, x1 = x + 0.5 * w;
  float i0 = floor(x0) * (b - a) + clamp(fract(x0) - a, 0.0, b - a);
  float i1 = floor(x1) * (b - a) + clamp(fract(x1) - a, 0.0, b - a);
  return clamp((i1 - i0) / w, 0.0, 1.0);
}
float cityHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      )
      .replace(
        '#include <color_fragment>',
        `{
  vec3 wall = vColor.rgb;
  vec3 n = normalize(vCityNormal);
  vec3 col;
  if (n.y > 0.5) {
    // Pale roof with a parapet lip and a darker gutter just inside it.
    vec2 edge = vRoof.zw - abs(vRoof.xy);
    float e = min(edge.x, edge.y);
    float aa = max(fwidth(e), 1e-4);
    vec3 roof = mix(vec3(0.66, 0.70, 0.74), wall, 0.2);
    float gutter = smoothstep(0.55 - aa, 0.55 + aa, e) - smoothstep(1.0 - aa, 1.0 + aa, e);
    col = mix(roof, roof * 0.62, gutter);
    col = mix(vec3(0.86, 0.88, 0.9), col, smoothstep(0.55 - aa, 0.55 + aa, e));
  } else {
    float u = dot(vCityPos.xz, normalize(vec2(-n.z, n.x)));
    float v = vCityPos.y;
    // per-building rhythm, seeded by the footprint size
    float seed = cityHash(floor(vRoof.zw * 7.0));
    float uw = u * (0.75 + 0.6 * fract(seed * 7.3));
    float vw = v * (0.85 + 0.35 * fract(seed * 3.1));
    vec3 pane = vec3(0.035, 0.075, 0.14);
    if (vStyle < 0.5) {
      float win = cityPulse(vw / 3.6, 0.28, 0.74) * (1.0 - cityPulse(uw / 2.4, 0.0, 0.07));
      col = mix(wall, pane, win);
    } else if (vStyle < 1.5) {
      float win = cityPulse(vw / 3.4, 0.3, 0.78) * cityPulse(uw / 2.8, 0.22, 0.8);
      float lit = step(0.82, cityHash(floor(vec2(uw / 2.8, vw / 3.4))));
      float detail = 1.0 - smoothstep(0.2, 0.7, fwidth(uw / 2.8) + fwidth(vw / 3.4));
      col = mix(wall, mix(pane, vec3(0.22, 0.36, 0.52), lit * detail), win);
    } else if (vStyle < 2.5) {
      // Curtain wall: sky reflection gradient, broad soft bands, thin mullions.
      vec3 view = normalize(vCityPos - cameraPosition);
      float grazing = pow(1.0 - abs(dot(view, n)), 3.0);
      float bands = 0.5 + 0.5 * sin(u * 0.11 + v * 0.045) * sin(v * 0.021 - u * 0.05);
      col = wall * (0.55 + 0.6 * bands);
      col = mix(col, vec3(0.62, 0.78, 0.95), clamp(grazing * 0.75 + smoothstep(-30.0, 140.0, v) * 0.25, 0.0, 0.85));
      float frame = max(cityPulse(v / 3.6, 0.0, 0.07), cityPulse(u / 1.8, 0.0, 0.05));
      col = mix(col, vec3(0.75, 0.82, 0.9), frame * 0.7);
    } else {
      float slot = cityPulse(u / 1.9, 0.35, 0.92) * (1.0 - cityPulse(v / 11.0, 0.0, 0.12));
      col = mix(wall, pane * 1.6, slot);
    }
    // Solid corner piers and a plain plant floor on some blocks.
    vec2 corner = vRoof.zw - abs(vRoof.xy);
    float along = max(corner.x, corner.y); // distance to the nearest vertical edge
    float aw = max(fwidth(along), 1e-4);
    if (vStyle < 1.5 && seed > 0.45) col = mix(wall * 1.04, col, smoothstep(1.3 - aw, 1.3 + aw, along));
    if (vStyle < 2.5 && fract(seed * 11.0) > 0.5) col = mix(col, wall * 0.82, cityPulse(v / 21.6, 0.0, 0.17));
    // Cornice under the roof line, and blue haze pooling toward the streets.
    col = mix(col, vec3(0.3, 0.46, 0.68), smoothstep(0.0, ${(-STREET_Y).toFixed(1)}, -v) * 0.45);
  }
  diffuseColor.rgb = col;
}`,
      );
  };
  material.customProgramCacheKey = () => 'vermilion-city-facade';
  return material;
}

/** Street plane: asphalt, pavements, dashed centre lines and crossings. */
function makeGround(cx: number, cz: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2);
  const material = new THREE.MeshLambertMaterial({ fog: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCityPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCityPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCityPos;
float cityLine(float d, float halfWidth) {
  float w = max(fwidth(d), 1e-4);
  return clamp((halfWidth - d) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * halfWidth / w);
}`,
      )
      .replace(
        '#include <color_fragment>',
        `{
  const float P = ${PITCH.toFixed(1)};
  vec2 d = abs(mod(vCityPos.xz + 0.5 * P, P) - 0.5 * P); // distance to street centres
  float road = max(cityLine(d.x, ${(STREET_WIDTH / 2 - 1.5).toFixed(1)}), cityLine(d.y, ${(STREET_WIDTH / 2 - 1.5).toFixed(1)}));
  float walk = max(cityLine(d.x, ${(STREET_WIDTH / 2).toFixed(1)}), cityLine(d.y, ${(STREET_WIDTH / 2).toFixed(1)}));
  vec3 col = mix(vec3(0.16, 0.2, 0.27), vec3(0.42, 0.47, 0.55), walk);
  col = mix(col, vec3(0.06, 0.085, 0.13), road);
  float dashX = step(0.5, fract(vCityPos.z / 6.0)), dashZ = step(0.5, fract(vCityPos.x / 6.0));
  float lane = max(cityLine(d.x, 0.14) * dashX * step(5.0, d.y), cityLine(d.y, 0.14) * dashZ * step(5.0, d.x));
  col = mix(col, vec3(0.8), lane);
  diffuseColor.rgb = col;
}`,
      );
  };
  material.customProgramCacheKey = () => 'vermilion-city-ground';
  const mesh = new THREE.Mesh(geometry, material);
  // Snap to the grid only for tidiness; the pattern itself is world-space.
  mesh.position.set(Math.round(cx / PITCH) * PITCH, STREET_Y, Math.round(cz / PITCH) * PITCH);
  mesh.name = 'city-ground';
  return mesh;
}

// ---------------------------------------------------------------------------
// Meshes
// ---------------------------------------------------------------------------

function instanced(
  name: string,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  items: Instance[],
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const color = new THREE.Color();
  items.forEach((item, i) => {
    mesh.setMatrixAt(i, item.matrix);
    mesh.setColorAt(i, color.set(item.color));
  });
  mesh.name = name;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  return mesh;
}

function place(x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(sx, sy, sz),
  );
}

function buildingMesh(name: string, buildings: Building[], material: THREE.Material): THREE.InstancedMesh {
  // Unit box standing on y=0, without the never-seen bottom face.
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const index = Array.from(box.getIndex()!.array);
  index.splice(18, 6); // BoxGeometry face order: +x -x +y -y +z -z
  box.setIndex(index);
  box.clearGroups();
  box.setAttribute('aStyle', new THREE.InstancedBufferAttribute(Float32Array.from(buildings, (b) => b.style), 1));
  return instanced(
    name,
    box,
    material,
    buildings.map((b) => ({ matrix: place(b.x, b.base, b.z, b.w, b.top - b.base, b.d, b.rotY), color: b.color })),
  );
}

/** Collects vertex-coloured static geometry that is merged into one draw call. */
class PropBatch {
  private parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: number): void {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.deleteAttribute('uv');
    const c = new THREE.Color(color);
    const count = flat.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(flat);
  }

  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, rotY = 0): void {
    this.add(new THREE.BoxGeometry(sx, sy, sz).rotateY(rotY).translate(x, y, z), color);
  }

  /** Square-section strut between two points. */
  strut(a: THREE.Vector3, b: THREE.Vector3, thickness: number, color: number): void {
    const dir = b.clone().sub(a);
    const length = dir.length();
    const g = new THREE.BoxGeometry(thickness, length, thickness);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    this.add(g.translate(mid.x, mid.y, mid.z), color);
  }

  flag(x: number, y: number, z: number, height: number, color: number): void {
    this.box(x, y + height / 2, z, 0.14, height, 0.14, 0xb8c0c8);
    const cloth = new THREE.PlaneGeometry(height * 0.42, height * 0.24, 6, 1);
    const pos = cloth.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i) / (height * 0.42) + 0.5; // 0 at the pole
      pos.setZ(i, Math.sin(t * 7) * 0.16 * t * height * 0.2);
      pos.setY(i, pos.getY(i) - t * t * height * 0.05);
    }
    cloth.computeVertexNormals();
    this.add(cloth.translate(x + height * 0.21, y + height * 0.87, z), color);
  }

  /** Lattice tower crane with its jib along `rotY`. */
  crane(x: number, z: number, top: number, jib: number, rotY: number): void {
    const s = 1.3;
    const v = (px: number, py: number, pz: number) => new THREE.Vector3(x + px, py, z + pz);
    for (const [px, pz] of [[-s, -s], [s, -s], [s, s], [-s, s]]) this.strut(v(px, STREET_Y, pz), v(px, top, pz), 0.35, VERMILION);
    for (let y = STREET_Y, i = 0; y + 5 <= top; y += 5, i++) {
      const k = i % 2 ? -s : s;
      this.strut(v(-k, y, s), v(k, y + 5, s), 0.18, VERMILION);
      this.strut(v(-k, y, -s), v(k, y + 5, -s), 0.18, VERMILION);
      this.strut(v(s, y, -k), v(s, y + 5, k), 0.18, VERMILION);
      this.strut(v(-s, y, -k), v(-s, y + 5, k), 0.18, VERMILION);
    }
    const dir = new THREE.Vector3(Math.cos(rotY), 0, -Math.sin(rotY));
    const head = v(0, top + 1, 0);
    const apex = v(0, top + 9, 0);
    const tip = head.clone().addScaledVector(dir, jib);
    const tail = head.clone().addScaledVector(dir, -jib * 0.3);
    this.strut(tail, tip, 0.8, VERMILION);
    this.strut(head, apex, 0.5, VERMILION);
    this.strut(apex, tip, 0.18, 0x39424d);
    this.strut(apex, tail, 0.18, 0x39424d);
    this.box(tail.x, tail.y - 1, tail.z, 4, 2.4, 2.4, 0x8c959e, rotY);
    this.box(x, top + 0.4, z, 3.4, 2, 3.4, 0xe8edf2, rotY);
    const hook = head.clone().addScaledVector(dir, jib * 0.7);
    this.strut(hook, hook.clone().setY(top - 14), 0.1, 0x39424d);
    this.box(hook.x, top - 14.5, hook.z, 1.2, 1, 1.2, ORANGE);
  }

  build(name: string): THREE.Mesh {
    const geometry = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts = [];
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
    mesh.name = name;
    return mesh;
  }
}

// ---------------------------------------------------------------------------
// Billboards (invented brands)
// ---------------------------------------------------------------------------

const BRANDS: ReadonlyArray<readonly [string, string]> = [
  ['SOLSTIQ', 'bottled daylight'],
  ['AEROVANE', 'fly above the noise'],
  ['MERIDIA HOMES', 'live one floor higher'],
  ['TALLOW & FINCH', 'coffee, early and often'],
];

/** One texture atlas, one row per brand. Null without a DOM. */
function makeBillboardAtlas(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256 * BRANDS.length;
  const g = canvas.getContext('2d');
  if (!g) return null;
  BRANDS.forEach(([title, subtitle], i) => {
    const y = i * 256;
    g.fillStyle = '#ee7a22';
    g.fillRect(0, y, 512, 256);
    g.fillStyle = '#fff6ec';
    g.fillRect(16, y + 16, 480, 5);
    g.fillRect(16, y + 235, 480, 5);
    // Simple abstract emblem, different for each brand.
    g.beginPath();
    g.arc(64 + i * 8, y + 72, 30, 0, Math.PI * (2 - i * 0.4));
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 62px sans-serif';
    g.fillText(title, 256, y + 146, 470);
    g.font = 'italic 30px sans-serif';
    g.fillText(subtitle, 256, y + 200, 450);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function billboardPanel(brand: number, x: number, y: number, z: number, width: number, rotY: number): THREE.BufferGeometry {
  const panel = new THREE.PlaneGeometry(width, width / 2);
  const uv = panel.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (brand + 1 - uv.getY(i)) / BRANDS.length);
  return panel.rotateY(rotY).translate(x, y, z);
}

// ---------------------------------------------------------------------------
// City
// ---------------------------------------------------------------------------

export function buildCity(level: LevelData): THREE.Group {
  const rng = makeRng(0x5eed17);
  const obstacles = collectObstacles(level);
  const x0 = Math.min(...obstacles.map((o) => o.x0));
  const x1 = Math.max(...obstacles.map((o) => o.x1));
  const z0 = Math.min(...obstacles.map((o) => o.z0));
  const z1 = Math.max(...obstacles.map((o) => o.z1));
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  /** Horizontal distance from the route's bounding rectangle. */
  const outside = (x: number, z: number) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));

  const inner: Building[] = [];
  const outer: Building[] = [];
  const clutterBoxes: Instance[] = [];
  const cylinders: Instance[] = [];
  const cars: Instance[] = [];
  const props = new PropBatch();
  const panels: THREE.BufferGeometry[] = [];

  const paint = (): { style: number; color: number } => {
    const roll = rng();
    if (roll < 0.06) return { style: pick(rng, [BANDS, PUNCHED]), color: pick(rng, [ORANGE, 0xd9a25a, 0x7d93ad]) };
    if (roll < 0.28) return { style: GLASS, color: pick(rng, [0x4f86bd, 0x396a9e, 0x6fa4cf]) };
    if (roll < 0.36) return { style: FINS, color: pick(rng, [0xe9eef3, 0xc3ccd6]) };
    if (roll < 0.4) return { style: BANDS, color: 0x56616f };
    return { style: pick(rng, [BANDS, BANDS, PUNCHED]), color: pick(rng, [0xf4f6f8, 0xe6ebf0, 0xd7dee6, 0xf1eee8]) };
  };

  /** AC units, plant rooms, tanks and masts, all kept under `limit`. */
  const dressRoof = (b: Building, limit: number, amount: number): void => {
    const room = limit - b.top;
    if (room < 1 || b.w < 8 || b.d < 8) return;
    const spot = (margin: number): [number, number] => [
      b.x + range(rng, -0.5, 0.5) * (b.w - margin),
      b.z + range(rng, -0.5, 0.5) * (b.d - margin),
    ];
    for (let i = 0; i < amount; i++) {
      const [x, z] = spot(7);
      const h = Math.min(room, range(rng, 0.7, i === 0 ? 3.6 : 1.8));
      const sx = range(rng, 1.4, i === 0 ? 6 : 3.2);
      const sz = range(rng, 1.4, i === 0 ? 6 : 3.2);
      const color = rng() < 0.06 ? ORANGE : pick(rng, [0xe6ebf0, 0xbfc8d2, 0x8f9aa6, 0x58636f]);
      clutterBoxes.push({ matrix: place(x, b.top, z, sx, h, sz), color });
      if (rng() < 0.4) cylinders.push({ matrix: place(x, b.top + h, z, sx * 0.55, Math.min(0.3, room - h), sz * 0.55), color: 0x3d4651 });
    }
    if (rng() < 0.3) {
      const [x, z] = spot(6);
      cylinders.push({ matrix: place(x, b.top, z, 3.4, Math.min(room, range(rng, 2.5, 4)), 3.4), color: 0xcdd4dc });
    }
    if (rng() < 0.35) {
      const [x, z] = spot(3);
      const h = Math.min(room, range(rng, 4, 12));
      cylinders.push({ matrix: place(x, b.top, z, 0.18, h, 0.18), color: 0x6a7480 });
    }
  };

  // --- Inner rings: a street grid of blocks around the route --------------
  const reach = 260;
  const maxLot = PITCH - STREET_WIDTH;
  let billboards = 0;
  let billboardCooldown = 0;
  for (let gx = Math.floor((x0 - reach) / PITCH); gx * PITCH < x1 + reach; gx++) {
    for (let gz = Math.floor((z0 - reach) / PITCH); gz * PITCH < z1 + reach; gz++) {
      const mx = (gx + 0.5) * PITCH;
      const mz = (gz + 0.5) * PITCH;

      /** Try to stand a building on a footprint; false if too close to the route. */
      const tryLot = (x: number, z: number, w: number, d: number): boolean => {
        const site = surveySite(obstacles, x, z, w / 2, d / 2);
        if (site.dist < CLEARANCE) return false;
        let top: number;
        if (site.dist < NEAR) {
          top = site.ceiling - CLUTTER - Math.pow(rng(), 1.4) * 30;
        } else {
          top = Math.min(site.ceiling - CLUTTER, range(rng, -46, 30));
          if (site.dist > 120 && rng() < 0.1) top = range(rng, 35, 90);
        }
        top = Math.max(top, STREET_Y + 10);
        // A very low route could push the clamp above the ceiling: drop the lot.
        if (site.dist < NEAR && top > site.ceiling - CLUTTER) return true;
        const b: Building = { x, z, w, d, base: STREET_Y, top, rotY: 0, ...paint() };
        inner.push(b);

        // Setback penthouse tier for variety.
        const limit = site.dist < NEAR ? site.ceiling : Math.max(site.ceiling, top + CLUTTER);
        if (rng() < 0.22 && limit - top > 3.5 && w > 14) {
          const h = Math.min(limit - top - 0.4, range(rng, 3, 7));
          inner.push({ ...b, w: w * 0.55, d: d * 0.6, base: top, top: top + h });
        } else if (site.dist < 190) {
          dressRoof(b, limit, site.dist < 100 ? 4 + Math.floor(rng() * 4) : 2);
          if (billboardCooldown-- <= 0 && billboards < 14 && site.dist > 28 && w > 14 && limit - top > 3.5) {
            // Stand the sign on the roof edge that faces the route.
            const dx = cx - x;
            const dz = THREE.MathUtils.clamp(z, z0, z1) - z;
            const alongX = Math.abs(dx) > Math.abs(dz);
            const rotY = alongX ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : dz > 0 ? 0 : Math.PI;
            const height = Math.min(limit - top - 0.8, 6);
            const width = Math.min(height * 2, (alongX ? d : w) - 2);
            const px = x + Math.sin(rotY) * (w / 2 - 1);
            const pz = z + Math.cos(rotY) * (d / 2 - 1);
            const py = top + 0.6 + width / 4;
            panels.push(billboardPanel(billboards % BRANDS.length, px, py, pz, width, rotY));
            for (const side of [-0.35, 0.35]) {
              const lx = px + Math.cos(rotY) * side * width - Math.sin(rotY) * 0.3;
              const lz = pz - Math.sin(rotY) * side * width - Math.cos(rotY) * 0.3;
              props.box(lx, (top + py) / 2, lz, 0.25, py - top, 0.25, 0x3d4651, rotY);
            }
            props.box(px - Math.sin(rotY) * 0.3, py, pz - Math.cos(rotY) * 0.3, width + 0.4, width / 2 + 0.4, 0.3, 0x3d4651, rotY);
            billboards++;
            billboardCooldown = 7;
          }
        }
        // Orange flags on roof corners; awning stripe on some accent-friendly roofs.
        if (site.dist < 170 && rng() < 0.12) {
          const h = Math.min(6, limit - top);
          if (h > 2.5) {
            for (let i = 0; i < 3; i++) props.flag(x - w / 2 + 1 + i * 3, top, z + d / 2 - 0.8, h, ORANGE);
          }
        }
        if (site.dist < 150 && rng() < 0.1) props.box(x, top - 4.2, z, w + 1.2, 0.7, d + 1.2, ORANGE);
        return true;
      };

      const w = range(rng, 18, maxLot);
      const d = range(rng, 18, maxLot);
      const x = mx + range(rng, -0.5, 0.5) * (maxLot - w);
      const z = mz + range(rng, -0.5, 0.5) * (maxLot - d);
      if (rng() > 0.18 && tryLot(x, z, w, d)) continue;
      // Too close to the route (or a split block): fill the quadrants instead.
      const half = maxLot / 2;
      for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const size = half - range(rng, 0.6, 3);
        tryLot(mx + (qx * half) / 2, mz + (qz * half) / 2, size, half - range(rng, 0.6, 3));
      }
    }
  }

  // --- Far skyline ---------------------------------------------------------
  const spanX = (x1 - x0) / 2;
  const spanZ = (z1 - z0) / 2;
  /** Random point between `lo` and `hi` metres beyond the route. */
  const ringPoint = (lo: number, hi: number): [number, number] => {
    const angle = rng() * Math.PI * 2;
    const r = range(rng, lo, hi);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [cx + c * (spanX + r), cz + s * (spanZ + r)];
  };
  // Downtown clusters read better than uniformly scattered towers.
  const downtowns = Array.from({ length: 7 }, () => ringPoint(380, 650));
  const addFar = (x: number, z: number, w: number, top: number, style: number, color: number): void => {
    // Leave the inner grid (and the route) alone.
    if (x > x0 - reach - 40 && x < x1 + reach + 40 && z > z0 - reach - 40 && z < z1 + reach + 40) return;
    const rotY = rng() < 0.3 ? range(rng, -0.6, 0.6) : 0;
    const d = w * range(rng, 0.6, 1.2);
    outer.push({ x, z, w, d, base: STREET_Y, top, rotY, style, color });
    if (rng() < 0.3 && top > 20) {
      outer.push({ x, z, w: w * 0.6, d: d * 0.6, base: top, top: top + range(rng, 6, 24), rotY, style, color });
    }
  };
  for (let i = 0; i < 1100; i++) {
    const [x, z] = ringPoint(240, 700);
    const look = paint();
    addFar(x, z, range(rng, 20, 44), -40 + Math.pow(rng(), 2.2) * 130, look.style, look.color);
  }
  for (const [dx, dz] of downtowns) {
    for (let i = 0; i < 26; i++) {
      const glass = rng() < 0.6;
      addFar(
        dx + range(rng, -90, 90), dz + range(rng, -90, 90), range(rng, 18, 34), range(rng, 30, 160),
        glass ? GLASS : pick(rng, [BANDS, FINS]), glass ? pick(rng, [0x5b93c6, 0x7fb0da]) : 0xe6ecf2,
      );
    }
  }
  for (let i = 0; i < 260; i++) {
    const [x, z] = ringPoint(700, 900);
    addFar(x, z, range(rng, 30, 60), range(rng, -10, 110), pick(rng, [BANDS, GLASS]), pick(rng, [0xc9d8e8, 0x8fb4d8]));
  }

  // --- Landmarks (the route heads toward -Z) -------------------------------
  const landmark = (x: number, z: number, top: number, w: number, d: number, rotY: number, style: number, color: number, base = STREET_Y) =>
    outer.push({ x, z, w, d, base, top, rotY, style, color });

  // A twisting glass tower: stacked floors, each turned a little further.
  const twist: [number, number] = [x0 - 280, z0 - 320];
  for (let i = 0; i < 14; i++) {
    const w = 46 - i * 1.6;
    landmark(...twist, STREET_Y + (i + 1) * 20, w, w, i * 0.11, GLASS, 0x3f78ad, STREET_Y + i * 20);
  }
  props.box(twist[0], STREET_Y + 300, twist[1], 1.2, 44, 1.2, 0xdfe6ee);

  // Twin white slabs joined by a vermilion sky bridge.
  const twinX = x1 + 330;
  const twinZ = cz - 150;
  landmark(twinX, twinZ - 26, 150, 34, 22, 0, FINS, 0xf2f5f8);
  landmark(twinX, twinZ + 26, 126, 34, 22, 0, FINS, 0xf2f5f8);
  props.box(twinX, 96, twinZ, 12, 8, 32, 0x4f6c8c);

  // A needle with a halo ring, dead ahead beyond the finish.
  const needleX = cx + 70;
  const needleZ = z0 - 460;
  props.add(new THREE.CylinderGeometry(3, 11, 280, 8).translate(needleX, STREET_Y + 140, needleZ), 0xeef2f6);
  props.add(new THREE.TorusGeometry(24, 3, 6, 32).rotateX(Math.PI / 2).translate(needleX, 160, needleZ), 0xdde5ee);
  props.add(new THREE.CylinderGeometry(8, 5, 12, 12).translate(needleX, 160, needleZ), 0x4f86bd);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    props.strut(new THREE.Vector3(needleX, 160, needleZ), new THREE.Vector3(needleX + Math.cos(a) * 23, 160, needleZ + Math.sin(a) * 23), 1, 0xdde5ee);
  }
  props.box(needleX, 224, needleZ, 0.9, 48, 0.9, VERMILION);

  // --- Cranes and antennae -------------------------------------------------
  const craneSpots: Array<[number, number, number]> = [
    [x0 - 120, cz - 40, 44],
    [x1 + 150, z0 - 60, 58],
    [x0 - 90, z0 - 190, 34],
    [x1 + 210, z1 + 60, 40],
  ];
  for (const [x, z, top] of craneSpots) {
    if (surveySite(obstacles, x, z, 40, 40).dist < CLEARANCE) continue;
    props.crane(x, z, top, 34, range(rng, 0, Math.PI * 2));
  }
  for (const b of outer) {
    if (b.top > 60 && outside(b.x, b.z) < 600 && rng() < 0.3) {
      const h = range(rng, 8, 30);
      props.box(b.x, b.top + h / 2, b.z, 0.7, h, 0.7, rng() < 0.5 ? VERMILION : 0x9aa6b4);
    }
  }

  // --- Traffic far below ---------------------------------------------------
  for (let i = 0; i < 700; i++) {
    const alongZ = rng() < 0.5;
    const lane = rng() < 0.5 ? -1.7 : 1.7;
    const street = Math.round(range(rng, (alongZ ? x0 : z0) - 200, (alongZ ? x1 : z1) + 200) / PITCH) * PITCH + lane;
    const run = range(rng, (alongZ ? z0 : x0) - 200, (alongZ ? z1 : x1) + 200);
    const x = alongZ ? street : run;
    const z = alongZ ? run : street;
    const color = rng() < 0.1 ? ORANGE : pick(rng, [0xf2f4f6, 0xc7ced6, 0x2e3a4a, 0x3f6f9f]);
    cars.push({ matrix: place(x, STREET_Y, z, 1.9, 1.4, 4.4, alongZ ? 0 : Math.PI / 2), color });
  }

  // --- Assemble ------------------------------------------------------------
  const city = new THREE.Group();
  city.name = 'city';
  const facade = makeFacadeMaterial();
  const plain = new THREE.MeshLambertMaterial({ fog: true });
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0);
  city.add(
    makeGround(cx, cz),
    buildingMesh('city-near', inner, facade),
    buildingMesh('city-far', outer, facade),
    instanced('city-roof-boxes', unitBox, plain, clutterBoxes),
    instanced('city-roof-cylinders', unitCylinder, plain, cylinders),
    instanced('city-traffic', unitBox, plain, cars),
    props.build('city-props'),
  );
  if (panels.length > 0) {
    const atlas = makeBillboardAtlas();
    const geometry = mergeGeometries(panels);
    for (const p of panels) p.dispose();
    const signs = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ map: atlas, color: atlas ? 0xffffff : ORANGE, fog: true }),
    );
    signs.name = 'city-billboards';
    city.add(signs);
  }

  // The city never moves and never takes part in the shadow pass.
  city.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  return city;
}
