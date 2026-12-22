/**
 * The district around the course: instanced buildings and roof clutter, street level,
 * billboards, flags and steam. Placement comes from cityLayout.ts.
 */
import * as THREE from 'three';
import { BLOCK_PITCH, STREET_WIDTH, planCity, type CityBuilding, type CityLayout, type CityLook, type CityProp } from './cityLayout';
import { createFlags } from './flags';
import { RED, createGlassMaterial } from './materials';
import { MeshBuilder, SIDE_FACES } from './meshBuilder';
import { createRandom } from './random';
import { TILE, billboardTexture, cityRoofTexture, facadeTexture, groundTexture, louvreTexture, puffTexture } from './textures';
import type { LevelData, Vec3 } from './types';

export interface City {
  group: THREE.Group;
  update(time: number, cameraPosition: Vec3): void;
  dispose(): void;
}

/**
 * Instances are unit shapes stretched to size, so the shader rebuilds UVs from each
 * instance's scale: windows keep their real size on every building.
 */
function worldScaledUvs(material: THREE.Material, tile: readonly [number, number], round: boolean): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTile = { value: new THREE.Vector2(tile[0], tile[1]) };
    const across = round
      ? 'atan( position.z, position.x ) * size.x * 0.5'
      : 'abs( normal.x ) > 0.5 ? -local.z * sign( normal.x ) : local.x * sign( normal.z )';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uTile;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vec3 size = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
        vec3 local = position * size;
        if ( normal.y > 0.5 ) {
          vMapUv = local.xz / uTile;
        } else {
          float across = ${across};
          vMapUv = vec2( across, local.y - size.y ) / uTile;
        }`,
      );
  };
  material.customProgramCacheKey = () => `city-uv-${round}`;
}

function unitGeometry(faces: Parameters<MeshBuilder['box']>[1]): THREE.BufferGeometry {
  const builder = new MeshBuilder();
  builder.box({ minX: -0.5, maxX: 0.5, minY: 0, maxY: 1, minZ: -0.5, maxZ: 0.5 }, faces);
  const geometry = builder.build();
  geometry.deleteAttribute('color');
  return geometry;
}

export function createCity(level: LevelData): City {
  const layout = planCity(level);
  const group = new THREE.Group();
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(item: T): T => {
    owned.push(item);
    return item;
  };

  addBuildings(layout, group, own);
  addProps(layout.props, group, own);
  addGround(level, group, own);
  addBillboards(layout, group, own);
  addMasts(layout, group, own);
  const flags = createFlags(layout.flags);
  group.add(flags.group);
  const steam = createSteam(layout.steam.slice(0, 24), group, own);

  return {
    group,
    update(time) {
      flags.update(time);
      steam(time);
    },
    dispose() {
      group.removeFromParent();
      for (const item of owned) item.dispose();
      flags.dispose();
    },
  };
}

type Own = <T extends { dispose(): void }>(item: T) => T;

const matrix = new THREE.Matrix4();
const color = new THREE.Color();

function instances(
  group: THREE.Group,
  own: Own,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  items: readonly { box: CityBuilding['box']; color: number }[],
  castShadow = false,
): THREE.InstancedMesh {
  const mesh = own(new THREE.InstancedMesh(geometry, material, items.length));
  items.forEach(({ box, color: tint }, i) => {
    matrix
      .makeScale(box.maxX - box.minX, box.maxY - box.minY, box.maxZ - box.minZ)
      .setPosition((box.minX + box.maxX) / 2, box.minY, (box.minZ + box.maxZ) / 2);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.set(tint));
  });
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}

function addBuildings(layout: CityLayout, group: THREE.Group, own: Own): void {
  const walls = own(unitGeometry({ faces: SIDE_FACES }));
  const caps = own(unitGeometry({ faces: ['+y'] }));
  const tube = own(new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1, true).translate(0, 0.5, 0));
  const disc = own(new THREE.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2).translate(0, 1, 0));

  const materials = new Map<string, THREE.Material>();
  const wallMaterial = (look: CityLook, round: boolean): THREE.Material => {
    const key = `${look}-${round}`;
    let material = materials.get(key);
    if (!material) {
      material = own(
        look === 'glass' ? createGlassMaterial(0xffffff) : new THREE.MeshLambertMaterial({ map: facadeTexture(look) }),
      );
      (material as THREE.MeshLambertMaterial).vertexColors = false;
      worldScaledUvs(material, look === 'glass' ? TILE.curtain : TILE.facade, round);
      materials.set(key, material);
    }
    return material;
  };

  const groups = new Map<string, CityBuilding[]>();
  for (const building of layout.buildings) {
    const key = `${building.look}|${building.round}|${building.casts}`;
    const list = groups.get(key);
    if (list) list.push(building);
    else groups.set(key, [building]);
  }
  for (const list of groups.values()) {
    const { look, round, casts } = list[0];
    const items = list.map((b) => ({ box: b.box, color: b.tint }));
    instances(group, own, round ? tube : walls, wallMaterial(look, round), items, casts);
  }

  const roofMaterial = own(new THREE.MeshLambertMaterial({ map: cityRoofTexture() }));
  worldScaledUvs(roofMaterial, TILE.cityRoof, false);
  const tones = [0xffffff, 0xf0f4fa, 0xe4e9f1, 0xfaf6ee];
  const random = createRandom(77);
  const roofs = layout.buildings.map((b) => ({ box: b.box, color: random.pick(tones), round: b.round }));
  instances(group, own, caps, roofMaterial, roofs.filter((r) => !r.round));
  const roundCaps = own(new THREE.MeshLambertMaterial({ color: 0xd8dee6 }));
  instances(group, own, disc, roundCaps, roofs.filter((r) => r.round));
}

function addProps(props: readonly CityProp[], group: THREE.Group, own: Own): void {
  const box = own(unitGeometry({ faces: ['+x', '-x', '+y', '+z', '-z'] }));
  const cylinder = own(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0));
  const plain = own(new THREE.MeshLambertMaterial());
  const slatted = own(new THREE.MeshLambertMaterial({ map: louvreTexture() }));
  worldScaledUvs(slatted, [1.2, 0.5], false);
  const kinds = [
    ['box', box, plain],
    ['cylinder', cylinder, plain],
    ['louvre', box, slatted],
  ] as const;
  for (const [shape, geometry, material] of kinds) {
    for (const casts of [true, false]) {
      const items = props.filter((p) => p.shape === shape && p.casts === casts);
      instances(group, own, geometry, material, items, casts);
    }
  }
}

function addGround(level: LevelData, group: THREE.Group, own: Own): void {
  // Sized and centred on whole blocks so the painted streets line up with the lots.
  const blocks = 120;
  const size = blocks * BLOCK_PITCH;
  const middle = level.solids.reduce((sum, s) => sum + s.minX + s.minZ, 0) / level.solids.length / 2;
  const centre = Math.round(middle / BLOCK_PITCH) * BLOCK_PITCH;
  const map = own(groundTexture(BLOCK_PITCH, STREET_WIDTH).clone());
  map.repeat.set(blocks, blocks);
  const geometry = own(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2));
  const ground = new THREE.Mesh(geometry, own(new THREE.MeshLambertMaterial({ map })));
  ground.position.set(centre, -0.05, centre);
  ground.receiveShadow = true;
  group.add(ground);
}

function addBillboards(layout: CityLayout, group: THREE.Group, own: Own): void {
  const frames = new MeshBuilder();
  const materials = new Map<number, THREE.Material>();
  for (const board of layout.billboards) {
    let material = materials.get(board.variant);
    if (!material) {
      const map = billboardTexture(board.variant);
      material = own(new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 }));
      materials.set(board.variant, material);
    }
    const geometry = own(new THREE.PlaneGeometry(board.w, board.h));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(board.x, board.y, board.z);
    mesh.rotation.y = board.yaw;
    group.add(mesh);

    // Backing box and legs behind the face.
    const nx = Math.sin(board.yaw);
    const nz = Math.cos(board.yaw);
    const corner = (across: number, y: number, back: number) => ({
      x: board.x + nz * across - nx * back,
      y,
      z: board.z - nx * across - nz * back,
    });
    for (const y of [board.y - board.h / 2, board.y + board.h / 2]) {
      frames.beam(corner(-board.w / 2, y, 0.12), corner(board.w / 2, y, 0.12), 0.22, 0x39424f);
    }
    for (const across of [-board.w * 0.38, 0, board.w * 0.38]) {
      frames.beam(corner(across, board.y - 4, 0.25), corner(across, board.y + board.h / 2, 0.25), 0.18, 0x8d99a8);
      frames.beam(corner(across, board.y - 4, 1.4), corner(across, board.y, 0.25), 0.12, 0x8d99a8);
    }
  }
  if (frames.empty) return;
  const material = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
  group.add(new THREE.Mesh(own(frames.build()), material));
}

/** Red radio masts that punctuate the skyline. */
function addMasts(layout: CityLayout, group: THREE.Group, own: Own): void {
  if (!layout.masts.length) return;
  const builder = new MeshBuilder();
  for (const mast of layout.masts) {
    const top = mast.baseY + mast.height;
    const foot = 1.6;
    const head = 0.45;
    const corner = (i: number, y: number) => {
      const half = foot + (head - foot) * ((y - mast.baseY) / mast.height);
      return { x: mast.x + (i === 0 || i === 3 ? -half : half), y, z: mast.z + (i < 2 ? -half : half) };
    };
    for (let i = 0; i < 4; i++) builder.beam(corner(i, mast.baseY), corner(i, top), 0.24);
    for (let y = mast.baseY; y < top - 0.5; y += 3) {
      for (let i = 0; i < 4; i++) {
        builder.beam(corner(i, y), corner((i + 1) % 4, Math.min(top, y + 3)), 0.12);
        builder.beam(corner(i, Math.min(top, y + 3)), corner((i + 1) % 4, Math.min(top, y + 3)), 0.12);
      }
    }
    builder.beam({ x: mast.x, y: top, z: mast.z }, { x: mast.x, y: top + 7, z: mast.z }, 0.2);
    for (const y of [top - 1, top - 4]) builder.tube({ x: mast.x, y, z: mast.z }, { x: mast.x, y: y + 0.7, z: mast.z }, 1.3);
  }
  const material = own(new THREE.MeshLambertMaterial({ vertexColors: true, color: RED }));
  group.add(new THREE.Mesh(own(builder.build()), material));
}

const PUFFS = 7;
const RISE = 6;

/** Soft puffs drifting up from roof vents. Returns the per-frame update. */
export function createSteam(
  sources: readonly Vec3[],
  group: THREE.Group,
  own: Own,
  { size = 3.4, opacity = 0.32, rise = RISE, drift = 1 } = {},
): (time: number) => void {
  const geometry = own(new THREE.BufferGeometry());
  const position = new THREE.Float32BufferAttribute(sources.length * PUFFS * 3, 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  const material = own(
    new THREE.PointsMaterial({
      map: puffTexture(),
      color: 0xffffff,
      size,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);
  return (time) => {
    sources.forEach((vent, n) => {
      for (let i = 0; i < PUFFS; i++) {
        const age = (time * 0.16 + i / PUFFS + n * 0.37) % 1;
        position.setXYZ(n * PUFFS + i, vent.x + age * age * 3.2 * drift, vent.y + age * rise, vent.z - age * age * 1.2 * drift);
      }
    });
    position.needsUpdate = true;
  };
}
