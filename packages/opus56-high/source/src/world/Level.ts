import * as THREE from 'three';
import { cablePoint } from '../player/ParkourSystem';
import type { Cable } from '../player/PlayerState';
import { createSky, SUN_DIRECTION } from '../render/Atmosphere';
import { createFacadeMaterial, createNoiseTexture, createPropMaterial, type WorldUniforms } from '../render/Materials';
import { PropGeometry } from '../render/PropGeometry';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { Checkpoints } from './Checkpoints';
import { generateCity, type CityData } from './CityGenerator';
import { CollisionWorld } from './CollisionWorld';
import { createCourse } from './Course';
import { STREET_Y, type BuildingSpec, type CourseData } from './CourseBuilder';

/** Owns the course data, its collision, and everything drawn in the world. */
export class Level {
  readonly scene = new THREE.Scene();
  readonly collision = new CollisionWorld();
  readonly course: CourseData = createCourse();
  readonly checkpoints: Checkpoints;
  readonly sun = new SunLight(0xfff1dc, 4.4);
  private readonly traffic: THREE.InstancedMesh;
  private readonly time = { value: 0 };
  private readonly disposables: { dispose(): void }[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    const { scene, course } = this;
    const city = generateCity(course);
    for (const solid of course.solids) this.collision.add(solid);
    for (const solid of city.solids) this.collision.add(solid);

    const sky = createSky(renderer);
    scene.add(sky.dome);
    scene.environment = sky.environment;
    scene.environmentIntensity = 0.75;
    scene.fog = new THREE.FogExp2(0xffffff, 0.0029);

    this.sun.position.copy(SUN_DIRECTION);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.far = 230;
    this.sun.shadow.radius = 1.6;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.bias = -0.0004;
    scene.add(this.sun);
    scene.add(new THREE.HemisphereLight(0x9cc6ff, 0xb4c4d8, 0.55));

    const shared: WorldUniforms = { ...bakeHeightMap(course), noiseMap: { value: createNoiseTexture() } };
    const facade = createFacadeMaterial(shared);
    const prop = createPropMaterial(shared);
    this.disposables.push(facade, prop, shared.heightMap.value, shared.noiseMap.value, sky.environment);

    this.addBuildings(course.buildings, facade, true);
    this.addBuildings(city.buildings, facade, false);
    this.addProps(course, city, prop);
    this.addCables(course.cables);
    this.addStreets(shared);
    this.traffic = this.addTraffic();

    this.checkpoints = new Checkpoints(course.checkpoints);
    scene.add(this.checkpoints.group);
  }

  update(dt: number): void {
    this.time.value += dt;
    this.checkpoints.animate(this.time.value);
  }

  private addBuildings(list: readonly BuildingSpec[], material: THREE.Material, onCourse: boolean): void {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const look = new Float32Array(list.length * 4);
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    const matrix = new THREE.Matrix4();
    list.forEach((b, i) => {
      matrix.makeScale(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ);
      matrix.setPosition((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2);
      mesh.setMatrixAt(i, matrix);
      look.set([b.style, b.seed, b.shade, onCourse ? 1 : 0], i * 4);
    });
    geometry.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.disposables.push(geometry, mesh);
  }

  private addProps(course: CourseData, city: CityData, material: THREE.Material): void {
    for (const parts of [course.parts, city.parts]) {
      const builder = new PropGeometry(parts === course.parts);
      parts.forEach((p) => builder.add(p));
      const mesh = new THREE.Mesh(builder.build(), material);
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.disposables.push(mesh.geometry);
    }
  }

  private addCables(cables: readonly Cable[]): void {
    const material = new THREE.MeshStandardMaterial({ color: 0xe0140f, roughness: 0.4 });
    for (const cable of cables) {
      const points = Array.from({ length: 41 }, (_, i) => {
        const p = cablePoint(cable, i / 40);
        return new THREE.Vector3(p.x, p.y, p.z);
      });
      const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, 0.045, 8);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.disposables.push(geometry);
    }
    this.disposables.push(material);
  }

  private addStreets(shared: WorldUniforms): void {
    const material = new THREE.MeshStandardMaterial({ color: 0x5d6b7c, roughness: 0.95 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.noiseMap = shared.noiseMap;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nuniform sampler2D noiseMap;')
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          // Avenues every fourth lot; matches the traffic lanes in Level.addTraffic.
          vec2 cell = abs(fract((vGround - vec2(32.5, -187.5)) / 100.0 + 0.5) - 0.5) * 100.0;
          float road = 1.0 - smoothstep(6.0, 6.4, min(cell.x, cell.y));
          float centre = 1.0 - smoothstep(0.1, 0.3, min(cell.x, cell.y));
          float block = texture2D(noiseMap, vGround * 0.004).r;
          diffuseColor.rgb = mix(vec3(0.34, 0.40, 0.47) * (0.7 + 0.6 * block), vec3(0.10, 0.13, 0.17), road);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6), centre * step(0.45, fract((vGround.x + vGround.y) / 6.0)) * road);`,
        );
    };
    const geometry = new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(20, STREET_Y, -200);
    this.scene.add(mesh);
    this.disposables.push(geometry, material);
  }

  /** Cars on the avenues, moved entirely in the vertex shader. */
  private addTraffic(): THREE.InstancedMesh {
    const count = 460;
    const geometry = new THREE.BoxGeometry(1.9, 1.5, 4.4).translate(0, 0.75, 0);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.4 });
    const time = this.time;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 lane;\nuniform float time;')
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          // lane: fixed coordinate, starting offset, signed speed, 1 when driving along x
          float along = mod(lane.y + lane.z * time + 500.0, 1000.0) - 500.0;
          vec3 transformed = lane.w > 0.5
            ? vec3(20.0 + along, position.y, lane.x) + vec3(position.z, 0.0, position.x)
            : vec3(lane.x, position.y, -200.0 + along) + vec3(position.x, 0.0, position.z);`,
        );
    };
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const lane = new Float32Array(count * 4);
    const paint = [0xf2f4f6, 0xd5dae0, 0x20262e, 0x8795a5, 0x2a66b8, 0xe8a51c];
    const matrix = new THREE.Matrix4().makeTranslation(0, STREET_Y, 0);
    for (let i = 0; i < count; i++) {
      const alongX = i % 2;
      const road = Math.floor(((i * 0.618) % 1) * 9) - 4;
      const direction = i % 4 < 2 ? 1 : -1;
      const base = alongX ? -187.5 : 32.5;
      lane.set([base + road * 100 + direction * 3, ((i * 0.7548) % 1) * 1000, direction * (9 + (i % 7)), alongX], i * 4);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new THREE.Color(paint[(i * 7) % paint.length]));
    }
    geometry.setAttribute('lane', new THREE.InstancedBufferAttribute(lane, 4));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.disposables.push(geometry, material, mesh);
    return mesh;
  }

  /** Traffic is only visible from the rooftops as movement; low quality hides it. */
  set trafficVisible(visible: boolean) {
    this.traffic.visible = visible;
  }

  dispose(): void {
    this.checkpoints.dispose();
    this.sun.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}

/** Rasterises the course from above into a height texture for contact shading. */
function bakeHeightMap(course: CourseData): Pick<WorldUniforms, 'heightMap' | 'heightArea'> {
  const cell = 0.22;
  const pad = 4;
  const roofs = course.buildings;
  const x0 = Math.min(...roofs.map((b) => b.minX)) - pad;
  const x1 = Math.max(...roofs.map((b) => b.maxX)) + pad;
  const z0 = Math.min(...roofs.map((b) => b.minZ)) - pad;
  const z1 = Math.max(...roofs.map((b) => b.maxZ)) + pad;
  const width = Math.ceil((x1 - x0) / cell);
  const depth = Math.ceil((z1 - z0) / cell);
  const heights = new Float32Array(width * depth).fill(STREET_Y);

  const stamp = (minX: number, maxX: number, minZ: number, maxZ: number, height: (x: number, z: number) => number) => {
    const i0 = Math.max(0, Math.round((minX - x0) / cell));
    const i1 = Math.min(width, Math.round((maxX - x0) / cell));
    const j0 = Math.max(0, Math.round((minZ - z0) / cell));
    const j1 = Math.min(depth, Math.round((maxZ - z0) / cell));
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) {
        const h = height(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell);
        const k = j * width + i;
        if (h > heights[k]) heights[k] = h;
      }
    }
  };
  for (const s of course.solids) {
    // Thin posts, wires and high beams would only smudge the result.
    if (Math.min(s.maxX - s.minX, s.maxZ - s.minZ) < 0.3) continue;
    stamp(s.minX, s.maxX, s.minZ, s.maxZ, (x, z) => CollisionWorld.topAt(s, x, z));
  }

  const data = new Uint16Array(heights.length);
  for (let i = 0; i < heights.length; i++) data[i] = THREE.DataUtils.toHalfFloat(heights[i]);
  const texture = new THREE.DataTexture(data, width, depth, THREE.RedFormat, THREE.HalfFloatType);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return {
    heightMap: { value: texture },
    heightArea: { value: new THREE.Vector4(x0, z0, 1 / (width * cell), 1 / (depth * cell)) },
  };
}
