/** Small moving things that make the city feel inhabited. */

import * as THREE from 'three';
import { billboard } from '../render/textures.ts';
import type { LevelData } from './Level.ts';
import { random } from './LevelView.ts';

interface Bird {
  radius: number;
  height: number;
  phase: number;
  speed: number;
  centre: THREE.Vector3;
}

const PUFFS_PER_VENT = 14;

export class Ambience {
  readonly group = new THREE.Group();
  private readonly birds: Bird[] = [];
  private readonly wings: THREE.InstancedMesh[] = [];
  private readonly steam: THREE.Points;
  private readonly vents: THREE.Vector3[] = [];
  private readonly steamMaterial: THREE.ShaderMaterial;
  private readonly airship = new THREE.Group();

  constructor(level: LevelData) {
    const rng = random(99);
    for (const [cx, cy, cz, count] of [
      [-20, 16, -90, 9],
      [60, 20, -200, 8],
      [150, 14, -270, 7],
    ] as const) {
      const centre = new THREE.Vector3(cx, cy, cz);
      for (let i = 0; i < count; i++) {
        this.birds.push({
          centre,
          radius: 16 + rng() * 12,
          height: rng() * 5,
          phase: rng() * Math.PI * 2,
          speed: 0.22 + rng() * 0.08,
        });
      }
    }
    const wingMaterial = new THREE.MeshBasicMaterial({ color: 0x3c4a5e, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const wing = new THREE.BufferGeometry();
      wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.14, side * 0.62, 0, 0.1, 0, 0, 0.16], 3));
      const mesh = new THREE.InstancedMesh(wing, wingMaterial, this.birds.length);
      mesh.frustumCulled = false;
      this.wings.push(mesh);
      this.group.add(mesh);
    }

    for (const item of level.decor) if (item.type === 'vent') this.vents.push(new THREE.Vector3(item.x, item.y, item.z));
    const count = this.vents.length * PUFFS_PER_VENT;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aAge', new THREE.Float32BufferAttribute(new Float32Array(count), 1));
    this.steamMaterial = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 500 } },
      vertexShader: /* glsl */ `
        attribute float aAge;
        uniform float uScale;
        varying float vAlpha;
        void main() {
          vec4 view = modelViewMatrix * vec4( position, 1.0 );
          float size = 0.35 + aAge * 1.5;
          gl_PointSize = min( size * uScale / -view.z, 256.0 );
          vAlpha = sin( 3.14159 * sqrt( aAge ) ) * 0.34 * smoothstep( 0.6, 3.0, -view.z );
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float r = length( gl_PointCoord - 0.5 ) * 2.0;
          float soft = 1.0 - smoothstep( 0.25, 1.0, r );
          gl_FragColor = vec4( 0.93, 0.95, 0.98, soft * vAlpha );
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.steam = new THREE.Points(geometry, this.steamMaterial);
    this.steam.frustumCulled = false;
    this.group.add(this.steam);

    this.buildAirship();
    this.group.add(this.airship);
    this.update(0);
  }

  /** `pixelsPerUnit` converts a world size at 1 m into screen pixels. */
  setPointScale(pixelsPerUnit: number): void {
    this.steamMaterial.uniforms.uScale!.value = pixelsPerUnit;
  }

  update(time: number): void {
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);
    this.birds.forEach((bird, i) => {
      const angle = bird.phase + time * bird.speed;
      position.set(
        bird.centre.x + Math.cos(angle) * bird.radius,
        bird.centre.y + bird.height + Math.sin(angle * 2.3) * 1.4,
        bird.centre.z + Math.sin(angle) * bird.radius * 0.7,
      );
      // Heading is the direction of travel around the loop.
      const heading = Math.atan2(Math.sin(angle), -Math.cos(angle) * 0.7);
      const flap = Math.sin(time * 9 + bird.phase * 5) * 0.55 * (Math.sin(time * 0.7 + bird.phase) > -0.2 ? 1 : 0.12);
      this.wings.forEach((mesh, side) => {
        euler.set(0, heading, side === 0 ? -flap : flap, 'YXZ');
        matrix.compose(position, rotation.setFromEuler(euler), scale);
        mesh.setMatrixAt(i, matrix);
      });
    });
    for (const mesh of this.wings) mesh.instanceMatrix.needsUpdate = true;

    const points = this.steam.geometry.getAttribute('position') as THREE.BufferAttribute;
    const ages = this.steam.geometry.getAttribute('aAge') as THREE.BufferAttribute;
    this.vents.forEach((vent, v) => {
      for (let i = 0; i < PUFFS_PER_VENT; i++) {
        const index = v * PUFFS_PER_VENT + i;
        const age = (time * 0.32 + i / PUFFS_PER_VENT + v * 0.37) % 1;
        points.setXYZ(
          index,
          vent.x + age * 1.1 + Math.sin(i * 12.9 + time) * 0.12 * age,
          vent.y + age * 2.6,
          vent.z + Math.cos(i * 7.3 + time * 0.8) * 0.3 * age,
        );
        ages.setX(index, age);
      }
    });
    points.needsUpdate = true;
    ages.needsUpdate = true;

    const orbit = time * 0.009 + 4.1;
    this.airship.position.set(70 + Math.cos(orbit) * 330, 112 + Math.sin(time * 0.21) * 2, -250 + Math.sin(orbit) * 330);
    this.airship.rotation.y = -orbit;
  }

  private buildAirship(): void {
    const skin = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.55 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x1f6fa8, roughness: 0.6 });
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skin);
    hull.scale.set(9, 9, 27);
    this.airship.add(hull);
    for (const [x, y, w, h] of [
      [0, 8, 0.6, 8],
      [0, -8, 0.6, 8],
      [8, 0, 8, 0.6],
      [-8, 0, 8, 0.6],
    ] as const) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), trim);
      fin.position.set(x, y, -21);
      this.airship.add(fin);
    }
    const gondola = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 8), trim);
    gondola.position.set(0, -9.6, 3);
    this.airship.add(gondola);
    const map = billboard(0);
    for (const side of [-1, 1]) {
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 7.6),
        new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.15 }),
      );
      banner.position.set(side * 9.15, 0, 1);
      banner.rotation.y = (side * Math.PI) / 2;
      this.airship.add(banner);
    }
  }
}
