import * as THREE from 'three';
import type { DecorSpec, LevelLayout, SolidSpec, Vec3Tuple } from './LevelLayout.js';
import { TEXTURE_TILE_METRES, type MaterialSet } from '../render/Materials.js';

/** A floating red chevron that marks the next launch point (Runner Vision). */
export interface RouteMarker {
  mesh: THREE.Mesh;
  x: number;
  baseY: number;
}

export interface BuiltLevel {
  group: THREE.Group;
  /** Sorted by x, so the nearest markers come first. */
  markers: RouteMarker[];
}

/**
 * Box geometry whose UVs are scaled so textures keep a constant world size on every face.
 * BoxGeometry emits four vertices per face, in the order +x, -x, +y, -y, +z, -z.
 */
export function makeBox(min: Vec3Tuple, max: Vec3Tuple, sideTile: number, topTile: number): THREE.BoxGeometry {
  const w = max[0] - min[0];
  const h = max[1] - min[1];
  const d = max[2] - min[2];
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const faces: Array<[number, number, number]> = [
    [d, h, sideTile],
    [d, h, sideTile],
    [w, d, topTile],
    [w, d, topTile],
    [w, h, sideTile],
    [w, h, sideTile],
  ];
  for (let face = 0; face < 6; face++) {
    const [sizeU, sizeV, tile] = faces[face];
    for (let corner = 0; corner < 4; corner++) {
      const i = face * 4 + corner;
      uv.setXY(i, (uv.getX(i) * sizeU) / tile, (uv.getY(i) * sizeV) / tile);
    }
  }
  uv.needsUpdate = true;
  geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return geometry;
}

function solidMesh(spec: SolidSpec, mats: MaterialSet): THREE.Mesh {
  const topKey = spec.top ?? spec.material;
  const side = mats[spec.material];
  const top = mats[topKey];
  const geometry = makeBox(spec.min, spec.max, TEXTURE_TILE_METRES[spec.material], TEXTURE_TILE_METRES[topKey]);
  // Material slots follow BoxGeometry's group order: +x, -x, +y (top), -y, +z, -z.
  const mesh = new THREE.Mesh(geometry, [side, side, top, side, side, side]);
  mesh.name = spec.name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function decorMesh(spec: DecorSpec, mats: MaterialSet): THREE.Mesh {
  const tile = TEXTURE_TILE_METRES[spec.material];
  const mesh = new THREE.Mesh(makeBox(spec.min, spec.max, tile, tile), mats[spec.material]);
  mesh.name = spec.name;
  mesh.receiveShadow = true;
  return mesh;
}

/** Turns the pure level layout into meshes. Every solid and decor entry becomes exactly one mesh. */
export function buildLevel(layout: LevelLayout, mats: MaterialSet): BuiltLevel {
  const group = new THREE.Group();
  group.name = 'level';
  for (const solid of layout.solids) group.add(solidMesh(solid, mats));

  const markers: RouteMarker[] = [];
  const markerGeometry = new THREE.OctahedronGeometry(0.45);
  for (const decor of layout.decor) {
    group.add(decorMesh(decor, mats));
    if (!decor.name.startsWith('Launch pad')) continue;
    const x = (decor.min[0] + decor.max[0]) / 2;
    const baseY = decor.max[1] + 2.6;
    const mesh = new THREE.Mesh(markerGeometry, mats.decal);
    mesh.name = `${decor.name} marker`;
    mesh.scale.set(1, 1.6, 1);
    mesh.position.set(x, baseY, 0);
    mesh.visible = false;
    group.add(mesh);
    markers.push({ mesh, x, baseY });
  }
  markers.sort((a, b) => a.x - b.x);
  return { group, markers };
}

/**
 * Runner Vision: only the next two launch markers ahead of the player are visible, so the route
 * stays readable without painting every surface red.
 */
export function updateRunnerVision(markers: readonly RouteMarker[], playerX: number, time: number): void {
  const VISIBLE_AHEAD = 60;
  let shown = 0;
  for (const marker of markers) {
    const ahead = marker.x - playerX;
    const visible = ahead > -1.5 && ahead < VISIBLE_AHEAD && shown < 2;
    marker.mesh.visible = visible;
    if (!visible) continue;
    shown++;
    marker.mesh.position.y = marker.baseY + Math.sin(time * 2.6 + marker.x) * 0.12;
    marker.mesh.rotation.y = time * 1.4;
  }
}
