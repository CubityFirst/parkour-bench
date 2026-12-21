/**
 * Everything that is scenery: the street far below, the blocks around the
 * course, the instanced skyline and a couple of landmarks. None of it is
 * collidable because none of it can be reached: nearby roofs sit below the
 * height that triggers a respawn.
 */
import * as THREE from 'three';
import { BoxBatcher } from '../render/BoxBatcher.ts';
import { RED, ORANGE, type Surfaces } from '../render/materials.ts';
import { billboardTexture, seeded, streetTexture } from '../render/textures.ts';
import { GROUND_Y, type Level, type Surface } from './Level.ts';
import { PartBatcher } from './LevelMeshes.ts';

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const gap = (a: Rect, b: Rect): number =>
  Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));

export class CityGenerator {
  readonly group = new THREE.Group();

  constructor(level: Level, surfaces: Surfaces, sky: THREE.CubeTexture) {
    const route: Rect[] = level.blocks.filter((b) => b.top === 'roof' || b.runnable);
    this.addStreet();
    this.addNeighbours(route, surfaces);
    this.addSkyline(route, sky);
    this.addLandmarks(route);
  }

  private addStreet(): void {
    const map = streetTexture();
    map.repeat.set(30, 30);
    const street = new THREE.Mesh(
      new THREE.PlaneGeometry(3600, 3600),
      new THREE.MeshLambertMaterial({ map }),
    );
    street.rotation.x = -Math.PI / 2;
    street.position.set(20, GROUND_Y, -280);
    this.group.add(street);
  }

  /** Textured mid-distance blocks, laid out on a jittered grid. */
  private addNeighbours(route: Rect[], surfaces: Surfaces): void {
    const boxes = new BoxBatcher(surfaces);
    const clutter = new PartBatcher();
    const random = seeded(4211);
    const sides: Surface[] = ['facade', 'facade', 'facadeWarm', 'glass', 'facade', 'glass'];
    const cell = 27;

    for (let gx = -8; gx <= 10; gx++) {
      for (let gz = -30; gz <= 8; gz++) {
        const w = 13 + random() * 9;
        const d = 13 + random() * 9;
        const x = gx * cell + 6 + (random() - 0.5) * 5;
        const z = gz * cell + (random() - 0.5) * 5;
        const heightRoll = random();
        const sideRoll = random();
        const detail = random();
        const rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
        const distance = Math.min(...route.map((r) => gap(rect, r)));
        if (distance < 8 || distance > 120) continue;

        // Close in, the city drops away; farther out it may rise above.
        let top: number;
        if (distance < 26) top = -52 + heightRoll * 25;
        else if (distance < 55) top = -48 + heightRoll * 46;
        else top = -40 + heightRoll * heightRoll * 92;

        const side = sides[Math.floor(sideRoll * sides.length)];
        boxes.add({ ...rect, y0: GROUND_Y, y1: top, side, top: 'roof' });
        boxes.add({ x0: rect.x0 - 0.15, x1: rect.x1 + 0.15, z0: rect.z0 - 0.15, z1: rect.z1 + 0.15, y0: top - 0.2, y1: top + 0.35, side: 'white', top: 'roof', casts: false });

        const roof = top + 0.35;
        const units = 1 + Math.floor(detail * 4);
        for (let i = 0; i < units; i++) {
          const ux = rect.x0 + 2 + random() * (w - 4);
          const uz = rect.z0 + 2 + random() * (d - 4);
          clutter.box(ux, roof + 0.55, uz, 1.6 + random() * 2.4, 1.1, 1.4 + random() * 2, i % 3 === 0 ? 0xd5dce5 : 0xaab4c2);
        }
        if (detail > 0.82) {
          // A stepped penthouse.
          boxes.add({ x0: x - w * 0.24, x1: x + w * 0.24, z0: z - d * 0.24, z1: z + d * 0.24, y0: roof, y1: roof + 5, side: 'white', top: 'roof' });
        } else if (detail < 0.16) {
          boxes.add({ x0: rect.x0 - 0.3, x1: rect.x1 + 0.3, z0: rect.z0 - 0.3, z1: rect.z1 + 0.3, y0: top - 7, y1: top - 5.8, side: 'orange', casts: false });
        }
      }
    }
    const built = boxes.build();
    // Scenery never casts into the course; that keeps the shadow pass small.
    built.traverse((o) => (o.castShadow = false));
    const roofClutter = clutter.build();
    roofClutter.castShadow = false;
    this.group.add(built, roofClutter);
  }

  /** Hundreds of far towers in a single draw call, with windows from a shader. */
  private addSkyline(route: Rect[], sky: THREE.CubeTexture): void {
    const random = seeded(977);
    const material = new THREE.MeshLambertMaterial({ envMap: sky, combine: THREE.MixOperation, reflectivity: 0.18 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCityPos;\nvarying vec3 vCityNormal;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vCityPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vCityNormal = normal;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCityPos;\nvarying vec3 vCityNormal;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (abs(vCityNormal.y) < 0.5) {
            float along = abs(vCityNormal.x) > 0.5 ? vCityPos.z : vCityPos.x;
            // Fade the grid into its average with distance to stop shimmering.
            float fadeV = clamp(fwidth(vCityPos.y / 3.8) * 1.6, 0.0, 1.0);
            float fadeU = clamp(fwidth(along / 3.0) * 1.6, 0.0, 1.0);
            float floorBand = mix(step(0.45, fract(vCityPos.y / 3.8)), 0.55, fadeV);
            float column = mix(step(0.12, fract(along / 3.0)), 0.88, fadeU);
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.28, 0.42, 0.62), floorBand * column);
            diffuseColor.rgb *= 0.62 + 0.38 * clamp((vCityPos.y + 80.0) / 70.0, 0.0, 1.0);
          }`,
        );
    };

    const count = 900;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, count);
    const matrix = new THREE.Matrix4();
    const tints = [0xf4f6f9, 0xdde5ee, 0xc4d2e3, 0x8fb0d4, 0xeae6de, 0x6f97c4];
    const color = new THREE.Color();
    let placed = 0;
    for (let attempt = 0; attempt < 6000 && placed < count; attempt++) {
      const angle = random() * Math.PI * 2;
      const radius = 110 + Math.pow(random(), 0.8) * 720;
      const x = 20 + Math.cos(angle) * radius;
      const z = -285 + Math.sin(angle) * radius * 1.15;
      const w = 14 + random() * 28;
      const d = 14 + random() * 28;
      const rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
      const distance = Math.min(...route.map((r) => gap(rect, r)));
      if (distance < 112) continue;
      const tall = random() > 0.9 ? 90 + random() * 110 : 22 + random() * random() * 110;
      matrix.makeScale(w, tall, d).setPosition(x, GROUND_Y + tall / 2, z);
      mesh.setMatrixAt(placed, matrix);
      mesh.setColorAt(placed, color.setHex(tints[Math.floor(random() * tints.length)]));
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    this.group.add(mesh);
  }

  /** A broadcast tower, two cranes and large signs to orient by. */
  private addLandmarks(route: Rect[]): void {
    const parts = new PartBatcher();
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

    // Red and white broadcast tower, straight ahead from the start.
    const tower = { x: -46, z: -330 };
    for (let i = 0; i < 12; i++) {
      const y = GROUND_Y + i * 12;
      const r = 6 - i * 0.42;
      const color = i % 2 === 0 ? RED : 0xf2f4f7;
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        parts.rod(v(tower.x + sx * r, y, tower.z + sz * r), v(tower.x + sx * (r - 0.42), y + 12, tower.z + sz * (r - 0.42)), 0.42, color, 5);
      }
      for (const s of [1, -1]) {
        parts.box(tower.x, y + 12, tower.z + s * (r - 0.42), (r - 0.42) * 2, 0.35, 0.35, color);
        parts.box(tower.x + s * (r - 0.42), y + 12, tower.z, 0.35, 0.35, (r - 0.42) * 2, color);
        parts.rod(v(tower.x - r, y, tower.z + s * r), v(tower.x + r - 0.42, y + 12, tower.z + s * (r - 0.42)), 0.16, color, 4);
      }
    }
    parts.rod(v(tower.x, GROUND_Y + 144, tower.z), v(tower.x, GROUND_Y + 170, tower.z), 0.4, RED, 6);

    for (const crane of [
      { x: 108, z: -120, top: 34, arm: -38 },
      { x: -70, z: -520, top: 42, arm: 44 },
    ]) {
      parts.box(crane.x, (GROUND_Y + crane.top) / 2, crane.z, 1.6, crane.top - GROUND_Y, 1.6, ORANGE);
      parts.box(crane.x + crane.arm / 2, crane.top + 0.8, crane.z, Math.abs(crane.arm), 1, 1, ORANGE);
      parts.box(crane.x - Math.sign(crane.arm) * 6, crane.top + 0.8, crane.z, 12, 1, 1, ORANGE);
      parts.box(crane.x - Math.sign(crane.arm) * 10, crane.top - 0.6, crane.z, 4, 2.2, 2.2, 0x8a95a6);
      parts.rod(v(crane.x, crane.top + 9, crane.z), v(crane.x + crane.arm, crane.top + 1.3, crane.z), 0.09, 0x2e3644, 4);
      parts.box(crane.x, crane.top + 5, crane.z, 1, 8.4, 1, ORANGE);
    }
    const mesh = parts.build();
    mesh.castShadow = false;
    this.group.add(mesh);

    const signs = [
      { x: -52, y: 6, z: -150, yaw: Math.PI / 2, art: 1, w: 22 },
      { x: 92, y: 10, z: -300, yaw: -Math.PI / 2, art: 0, w: 26 },
      { x: -18, y: -4, z: -255, yaw: 0.35, art: 2, w: 20 },
    ];
    for (const sign of signs) {
      const h = sign.w / 3;
      const rect = { x0: sign.x - 9, x1: sign.x + 9, z0: sign.z - 9, z1: sign.z + 9 };
      if (route.some((r) => gap(rect, r) < 6)) continue;
      // Each sign stands on its own tower.
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(sign.w * 0.9, sign.y - h / 2 - GROUND_Y, 5),
        new THREE.MeshLambertMaterial({ color: 0xcfd8e4 }),
      );
      block.position.set(sign.x, (GROUND_Y + sign.y - h / 2) / 2, sign.z);
      block.rotation.y = sign.yaw;
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(sign.w, h),
        new THREE.MeshBasicMaterial({ map: billboardTexture(sign.art) }),
      );
      face.position.set(sign.x + Math.sin(sign.yaw) * 2.7, sign.y, sign.z + Math.cos(sign.yaw) * 2.7);
      face.rotation.y = sign.yaw;
      this.group.add(block, face);
    }
  }
}
