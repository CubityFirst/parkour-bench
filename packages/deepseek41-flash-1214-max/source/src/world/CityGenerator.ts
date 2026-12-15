import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import { ROOFS } from './LevelData';
import { mulberry32, type FacadeStyle, type MaterialLibrary } from './Materials';

/** Fixed direction toward the sun; shared by lighting, sky glow and shadows. */
export const SUN_DIRECTION = new Vector3(-0.46, 0.72, 0.52).normalize();

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

interface PendingBuilding {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: FacadeStyle;
  tier: 0 | 1 | 2;
  tint: Color;
}

const HERO_EXCLUSIONS: Rect[] = [
  { x0: -128, x1: -84, z0: -278, z1: -234 },
  { x0: 86, x1: 126, z0: -172, z1: -128 },
  { x0: 44, x1: 82, z0: -486, z1: -444 },
  { x0: -172, x1: -132, z0: -96, z1: -52 },
  { x0: 126, x1: 172, z0: -104, z1: -56 },
];

function overlaps(a: Rect, b: Rect): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
}

function makeGroundTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6f8496';
  ctx.fillRect(0, 0, 256, 256);
  // City block pads
  ctx.fillStyle = '#627789';
  ctx.fillRect(18, 18, 220, 220);
  // Sidewalk edges
  ctx.strokeStyle = '#8d9eab';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 228);
  // Road markings
  ctx.strokeStyle = 'rgba(240, 244, 247, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 14]);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 14);
  ctx.moveTo(128, 242);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(14, 128);
  ctx.moveTo(242, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();
  ctx.setLineDash([]);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(64, 64);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function addBlock(
  group: Group,
  mats: MaterialLibrary,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  baseY: number,
  style: FacadeStyle,
  edgeMat: MeshStandardMaterial,
): void {
  const facade = mats.createFacadeMaterial(style, Math.max(w, d), h);
  const dark = new MeshStandardMaterial({ color: 0x435466, roughness: 0.9 });
  const mesh = new Mesh(new BoxGeometry(w, h, d), [facade, facade, edgeMat, dark, facade, facade]);
  mesh.position.set(x, baseY + h / 2, z);
  group.add(mesh);
}

function addHeroTowers(group: Group, mats: MaterialLibrary): void {
  const roofEdge = new MeshStandardMaterial({ color: 0xf1f4f6, roughness: 0.72, metalness: 0.05 });
  const glassEdge = new MeshStandardMaterial({ color: 0xd3e4f2, roughness: 0.4, metalness: 0.2 });

  // 1. Aether Spire — stepped blue glass tower with a red-and-white mast (left of the finish).
  {
    const x = -106;
    const z = -256;
    addBlock(group, mats, x, z, 34, 34, 128, 0, 'glass', glassEdge);
    addBlock(group, mats, x, z, 23, 23, 32, 128, 'glass', glassEdge);
    addBlock(group, mats, x, z, 13, 13, 10, 160, 'white', roofEdge);
    const mast = new Mesh(new CylinderGeometry(0.55, 1.2, 34, 8), mats.steelMat);
    mast.position.set(x, 187, z);
    group.add(mast);
    const beacon = new Mesh(new CylinderGeometry(0.8, 0.8, 2.2, 8), mats.redLampMat);
    beacon.position.set(x, 204.2, z);
    group.add(beacon);
  }

  // 2. White terraced tower — bright stacked volumes (right of the middle section).
  {
    const x = 106;
    const z = -150;
    const steps: Array<[number, number, number, FacadeStyle]> = [
      [32, 32, 92, 'white'],
      [25, 25, 28, 'white'],
      [19, 19, 24, 'gray'],
      [13, 13, 20, 'white'],
      [7, 7, 12, 'gray'],
    ];
    let y = 0;
    for (const [w, d, h, style] of steps) {
      addBlock(group, mats, x, z, w, d, h, y, style, roofEdge);
      y += h;
    }
    const cap = new Mesh(new CylinderGeometry(0.25, 0.7, 26, 6), mats.steelMat);
    cap.position.set(x, y + 13, z);
    group.add(cap);
  }

  // 3. Red Beacon — far communication mast in the haze.
  {
    const x = 62;
    const z = -465;
    addBlock(group, mats, x, z, 30, 30, 58, 0, 'gray', roofEdge);
    const shaft = new Mesh(new CylinderGeometry(1.6, 3.6, 128, 8), mats.whiteTrimMat);
    shaft.position.set(x, 58 + 64, z);
    group.add(shaft);
    for (let i = 0; i < 5; i++) {
      const ring = new Mesh(new CylinderGeometry(3.3 - i * 0.35, 3.3 - i * 0.35, 5.2, 8), mats.redMat);
      ring.position.set(x, 84 + i * 25, z);
      group.add(ring);
    }
    const tip = new Mesh(new CylinderGeometry(0.25, 0.55, 26, 6), mats.redMat);
    tip.position.set(x, 58 + 128 + 13, z);
    group.add(tip);
  }

  // 4. Two tall glass slabs framing the midtown skyline.
  addBlock(group, mats, -150, -72, 34, 24, 122, 0, 'glass', glassEdge);
  addBlock(group, mats, -150, -72, 18, 18, 22, 122, 'white', roofEdge);
  addBlock(group, mats, 148, -80, 28, 22, 134, 0, 'glass', glassEdge);
  addBlock(group, mats, 148, -80, 12, 12, 16, 134, 'white', roofEdge);
  const spire = new Mesh(new CylinderGeometry(0.35, 0.9, 22, 6), mats.steelMat);
  spire.position.set(148, 161, -80);
  group.add(spire);
}

/**
 * Generates the non-playable background metropolis. Buildings are instanced per
 * facade style + height tier, giving a dense skyline for only a handful of draw calls.
 */
export function buildBackgroundCity(scene: Scene, mats: MaterialLibrary): Group {
  const group = new Group();
  group.name = 'background-city';
  const rng = mulberry32(20261215);

  // Ground / street grid far below the rooftops
  const groundMat = new MeshStandardMaterial({
    map: makeGroundTexture(mats.anisotropy),
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
  });
  const ground = new Mesh(new PlaneGeometry(2600, 2600), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -200);
  group.add(ground);

  // Exclusion rectangles around the playable roofs (expanded so gaps stay clear).
  const routeExclusions: Rect[] = ROOFS.map((r) => ({
    x0: r.x0 - 7,
    x1: r.x1 + 7,
    z0: r.z0 - 7,
    z1: r.z1 + 7,
  }));
  const exclusions = [...routeExclusions, ...HERO_EXCLUSIONS.map((r) => ({ ...r }))];

  const buckets = new Map<string, PendingBuilding[]>();
  const capTransforms: Array<{ x: number; y: number; z: number; w: number; d: number; color: Color }> = [];
  const mechTransforms: Array<{ x: number; y: number; z: number; s: number }> = [];

  const cellX = 40;
  const cellZ = 44;
  const lotW = 15.4;
  const lotD = 17.0;

  for (let ix = -9; ix <= 9; ix++) {
    for (let iz = -11; iz <= 5; iz++) {
      const cellCenterX = ix * cellX;
      const cellCenterZ = iz * cellZ - 80;

      for (let lx = 0; lx < 2; lx++) {
        for (let lz = 0; lz < 2; lz++) {
          if (rng() < 0.13) continue;
          const lotCenterX = cellCenterX + (lx === 0 ? -lotW / 2 - 1.6 : lotW / 2 + 1.6);
          const lotCenterZ = cellCenterZ + (lz === 0 ? -lotD / 2 - 1.8 : lotD / 2 + 1.8);

          const w = 9.6 + rng() * 4.2;
          const d = 10.4 + rng() * 5.0;
          const x = lotCenterX + (rng() - 0.5) * (lotW - w);
          const z = lotCenterZ + (rng() - 0.5) * (lotD - d);
          const footprint: Rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
          if (exclusions.some((r) => overlaps(footprint, r))) continue;

          const xDist = Math.max(0, Math.abs(x) - 11);
          const zDist = Math.max(0, z - 16, -270 - z);
          const routeDist = Math.hypot(xDist, zDist);

          let h: number;
          if (routeDist < 34) {
            h = 18 + rng() * 35;
          } else if (routeDist < 88) {
            h = 22 + Math.pow(rng(), 1.35) * 64;
          } else {
            h = 26 + Math.pow(rng(), 1.65) * 132;
          }

          const styleRoll = rng();
          let style: FacadeStyle;
          if (routeDist < 70) {
            style = styleRoll < 0.34 ? 'glass' : styleRoll < 0.8 ? 'white' : 'gray';
          } else {
            style = styleRoll < 0.48 ? 'glass' : styleRoll < 0.82 ? 'white' : 'gray';
          }
          const tier: 0 | 1 | 2 = h < 36 ? 0 : h < 78 ? 1 : 2;

          const tint = new Color(1, 1, 1);
          if (style === 'glass') {
            const b = 0.86 + rng() * 0.14;
            tint.setRGB(b * 0.92, b * 0.97, b);
          } else if (style === 'white') {
            const b = 0.9 + rng() * 0.1;
            tint.setRGB(b, b, Math.min(1, b * 1.01));
          } else {
            const b = 0.84 + rng() * 0.14;
            tint.setRGB(b * 0.96, b * 0.98, b);
          }

          const key = `${style}-${tier}`;
          const list = buckets.get(key) ?? [];
          list.push({ x, z, w, d, h, style, tier, tint });
          buckets.set(key, list);

          // White roof crown for a clean silhouette, plus small mechanical boxes on some.
          if (style === 'glass' || rng() > 0.3) {
            capTransforms.push({
              x,
              y: h + 0.5,
              z,
              w: w + 0.7,
              d: d + 0.7,
              color: new Color(0.92 + rng() * 0.08, 0.94 + rng() * 0.06, 0.97),
            });
          }
          if (h > 44 && rng() < 0.55) {
            mechTransforms.push({
              x: x + (rng() - 0.5) * w * 0.4,
              y: h + 1.2 + 1.6,
              z: z + (rng() - 0.5) * d * 0.4,
              s: 2.2 + rng() * 3.0,
            });
          }
        }
      }
    }
  }

  const unitBox = new BoxGeometry(1, 1, 1);
  const dummy = new Object3D();
  const matrix = new Matrix4();
  const tierRepeatY = [1.5, 3.6, 7.2];

  let totalBuildings = 0;
  for (const style of ['glass', 'white', 'gray'] as FacadeStyle[]) {
    for (let tier = 0; tier < 3; tier++) {
      const list = buckets.get(`${style}-${tier}`);
      if (!list || list.length === 0) continue;
      totalBuildings += list.length;
      const map = mats.facadeBases[style].clone();
      map.needsUpdate = true;
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.repeat.set(1.5, tierRepeatY[tier]);
      const material = new MeshStandardMaterial({
        map,
        color: 0xffffff,
        roughness: style === 'glass' ? 0.22 : 0.82,
        metalness: style === 'glass' ? 0.2 : 0.02,
      });
      const mesh = new InstancedMesh(unitBox, material, list.length);
      mesh.name = `city-${style}-${tier}`;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        dummy.position.set(b.x, b.h / 2, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, b.tint);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    }
  }

  // Instanced white rooftop crowns
  if (capTransforms.length > 0) {
    const capMat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.03 });
    const caps = new InstancedMesh(unitBox, capMat, capTransforms.length);
    for (let i = 0; i < capTransforms.length; i++) {
      const c = capTransforms[i];
      matrix.compose(
        new Vector3(c.x, c.y, c.z),
        new Quaternion(),
        new Vector3(c.w, 1.0, c.d),
      );
      caps.setMatrixAt(i, matrix);
      caps.setColorAt(i, c.color);
    }
    caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    caps.computeBoundingSphere();
    group.add(caps);
  }

  // Instanced gray mechanical penthouses
  if (mechTransforms.length > 0) {
    const mechMat = new MeshStandardMaterial({ color: 0xbfc9d2, roughness: 0.85, metalness: 0.04 });
    const mechs = new InstancedMesh(unitBox, mechMat, mechTransforms.length);
    for (let i = 0; i < mechTransforms.length; i++) {
      const m = mechTransforms[i];
      matrix.compose(new Vector3(m.x, m.y, m.z), new Quaternion(), new Vector3(m.s, 3.2, m.s * 0.8));
      mechs.setMatrixAt(i, matrix);
    }
    mechs.instanceMatrix.needsUpdate = true;
    mechs.computeBoundingSphere();
    group.add(mechs);
  }

  addHeroTowers(group, mats);
  group.userData.buildingCount = totalBuildings;
  scene.add(group);
  return group;
}

/** Large unlit gradient sky dome that follows the camera. */
export function createSkyDome(texture: CanvasTexture): Mesh {
  const dome = new Mesh(
    new SphereGeometry(1500, 32, 20),
    new MeshBasicMaterial({
      map: texture,
      side: BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return dome;
}
