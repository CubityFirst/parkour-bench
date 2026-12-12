/**
 * CityGenerator — the non-interactive backdrop: a gradient sky dome with a soft
 * sun, and a dense ring of instanced skyscrapers surrounding the playable
 * corridor to sell the illusion of a huge city far below the rooftops.
 *
 * Everything here is purely visual (no colliders) and built from instanced /
 * shared geometry to keep draw calls low.
 */

import * as THREE from 'three';
import { COLORS, UNIT_BOX } from './Materials';

export interface Backdrop {
  group: THREE.Group;
  dispose(): void;
}

export class CityGenerator {
  /** Build sky dome. Returns a mesh to add to the scene. */
  static createSky(sunDir: THREE.Vector3): THREE.Mesh {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x3f86d4) },
        uMid: { value: new THREE.Color(0x9fc4e8) },
        uHorizon: { value: new THREE.Color(0xeaf3fb) },
        uSun: { value: sunDir.clone().normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSun;
        void main() {
          float h = clamp(vDir.y, -0.1, 1.0);
          // horizon -> mid -> top
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, h));
          col = mix(col, uTop, smoothstep(0.25, 0.75, h));
          // soft sun glow
          float d = max(dot(normalize(vDir), normalize(uSun)), 0.0);
          float glow = pow(d, 180.0) * 0.9 + pow(d, 12.0) * 0.18;
          col += vec3(1.0, 0.96, 0.9) * glow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.name = 'sky';
    sky.frustumCulled = false;
    return sky;
  }

  /**
   * Build the surrounding skyline. `center` is the middle of the play area and
   * `length`/`width` its rough extent; towers are scattered in a wide band
   * around it, avoiding the central corridor.
   */
  static createSkyline(center: THREE.Vector3, length: number): Backdrop {
    const group = new THREE.Group();
    group.name = 'skyline';

    const count = 220;
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.5,
      envMapIntensity: 1.1,
    });
    const mesh = new THREE.InstancedMesh(UNIT_BOX, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    // Bright, cool skyline: mostly white and blue-tinted glass, a few greys.
    const tints = [
      0xe9eff5, 0xf2f6fa, 0xcadeee, 0xb6d0e6, 0xdbe7f1, 0xa9c6e0, 0xeef3f8, 0xc3d4e2,
    ];

    const corridorHalf = 26; // keep the band clear of the playable route (z)
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 20) {
      guard++;
      // Scatter along the route length and out to the sides / ends.
      const x = center.x + (Math.random() - 0.5) * (length + 520);
      let z = center.z + (Math.random() - 0.5) * 760;
      // Push towers out of the central corridor so they frame the level.
      if (Math.abs(z - center.z) < corridorHalf) {
        z += (z >= center.z ? 1 : -1) * corridorHalf;
      }
      const distSide = Math.abs(z - center.z);
      // Taller, denser further out reads as a city skyline.
      const h = 30 + Math.random() * 150 + distSide * 0.08;
      const w = 10 + Math.random() * 26;
      const d = 10 + Math.random() * 26;
      const baseY = -70;

      dummy.position.set(x, baseY + h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = Math.random() * 0.4 - 0.2;
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      color.setHex(tints[(Math.random() * tints.length) | 0]);
      color.offsetHSL(0, 0, (Math.random() - 0.5) * 0.05);
      mesh.setColorAt(placed, color);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);

    // A large hazy plate far below closes off the bottom of the world.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(3000, 3000),
      new THREE.MeshBasicMaterial({ color: COLORS.ground }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, -120, center.z);
    group.add(floor);

    return {
      group,
      dispose() {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        floor.geometry.dispose();
        (floor.material as THREE.Material).dispose();
      },
    };
  }
}
