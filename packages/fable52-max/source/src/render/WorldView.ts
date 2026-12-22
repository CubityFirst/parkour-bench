/**
 * Builds the visible world from level data: sky, sun, haze, the course, the background
 * city, the zip line, the finish beacon and the checkpoint lines.
 */
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import type { LevelData, MaterialId, ZipLine } from '../world/LevelTypes.ts';
import { zipLength, zipPoint } from '../world/LevelTypes.ts';
import type { CityData } from '../world/CityGenerator.ts';
import { BUILDING_BOTTOM } from '../world/LevelBuilder.ts';
import { DecalAtlas } from './DecalAtlas.ts';
import { installHeightFog } from './Fog.ts';
import { createDecalMaterial, createMaterials, TILE_SIZES } from './Materials.ts';
import type { MaterialSet } from './Materials.ts';
import { MeshBuilder } from './MeshBuilder.ts';
import { ENV_INTENSITY, FILL_INTENSITY, PALETTE, SUN_INTENSITY } from './Palette.ts';
import { CourseSunShadow, installCascadeNormalBias } from './Shadows.ts';
import { Sky } from './Sky.ts';
import { createTextures } from './Textures.ts';

const LINE_PENDING = new THREE.Color(2.6, 0.22, 0.18);
const LINE_DONE = new THREE.Color(0.86, 0.9, 0.95);

interface LineMarker {
  index: number;
  material: THREE.MeshBasicMaterial;
}

export class WorldView {
  readonly scene = new THREE.Scene();
  readonly sky: Sky;
  readonly sun: SunLight;
  readonly sunDir: THREE.Vector3;
  readonly materials: MaterialSet;
  /** Rides along the cable with the player. */
  readonly trolley: THREE.Group;

  private readonly shadow: CourseSunShadow;
  private readonly lines: LineMarker[] = [];
  private readonly beaconMaterials: THREE.ShaderMaterial[] = [];
  private readonly level: LevelData;
  private checkpoint = 0;
  private readonly tmp = { x: 0, y: 0, z: 0 };

  constructor(renderer: THREE.WebGLRenderer, level: LevelData, city: CityData) {
    this.level = level;
    this.sunDir = new THREE.Vector3(level.sunDir[0], level.sunDir[1], level.sunDir[2]).normalize();

    // Both shader changes have to be in place before the first material compiles.
    installCascadeNormalBias();
    installHeightFog({
      density: 0.0008,
      lowDensity: 0.005,
      baseY: -45,
      falloff: 0.07,
      sunDir: this.sunDir,
      sunColor: PALETTE.sunGlow,
    });
    this.scene.fog = new THREE.FogExp2(PALETTE.haze, 0.0008);

    // --- sky and image based lighting
    this.sky = new Sky(this.sunDir);
    this.scene.add(this.sky.mesh);
    this.scene.environment = this.sky.createEnvironment(renderer);
    this.scene.environmentIntensity = ENV_INTENSITY;

    // --- sun
    this.sun = new SunLight(PALETTE.sun, SUN_INTENSITY);
    this.sun.position.copy(this.sunDir).multiplyScalar(100);
    this.sun.shadow.dispose();
    this.shadow = new CourseSunShadow();
    this.sun.shadow = this.shadow;
    this.sun.castShadow = true;
    this.shadow.camera.near = 0.5;
    this.shadow.camera.far = 130;
    this.shadow.mapSize.set(2048, 2048);
    // Shadow casters are drawn with their back faces, so lit surfaces need next to no bias.
    this.shadow.bias = 0;
    this.shadow.radius = 1.5;
    this.scene.add(this.sun);
    // A city of white roofs throws a lot of light back up: without this fill the shadows
    // would take on the full saturation of the sky.
    this.scene.add(new THREE.HemisphereLight(PALETTE.fillSky, PALETTE.fillGround, FILL_INTENSITY));

    // --- surfaces
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    this.materials = createMaterials(createTextures(anisotropy));
    const builder = new MeshBuilder(TILE_SIZES);
    builder.add(level.visuals);
    city.buildings.forEach((b, i) => {
      builder.addBox({
        kind: 'box',
        mat: b.style,
        minX: b.x0,
        minY: BUILDING_BOTTOM,
        minZ: b.z0,
        maxX: b.x1,
        maxY: b.top,
        maxZ: b.z1,
        topMat: i % 3 === 0 ? 'roofGray' : 'roof',
        noBottom: true,
        facade: true,
        tint: b.tint,
      });
    });
    for (const r of city.roofBoxes) {
      builder.addBox({ kind: 'box', mat: r.mat, minX: r.x0, minY: r.y0, minZ: r.z0, maxX: r.x1, maxY: r.y1, maxZ: r.z1, noBottom: r.mat !== 'solar' });
    }
    for (const [mat, geometry] of builder.buildSurfaces()) {
      const mesh = new THREE.Mesh(geometry, this.materials[mat as MaterialId]);
      mesh.name = `surface:${mat}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.scene.add(mesh);
    }

    const atlas = new DecalAtlas(builder.decalKeys(), anisotropy);
    const decals = new THREE.Mesh(builder.buildDecals(atlas), createDecalMaterial(atlas));
    decals.name = 'decals';
    decals.receiveShadow = true;
    decals.matrixAutoUpdate = false;
    decals.renderOrder = 2;
    this.scene.add(decals);

    this.scene.add(this.createSkyline(city));
    for (const line of level.ziplines) this.scene.add(this.createCable(line));
    this.trolley = this.createTrolley();
    this.scene.add(this.trolley);
    this.parkTrolley();
    this.createBeacons();
    this.createCheckpointLines();
  }

  // ----------------------------------------------------------------------- background

  /** Distant towers: one instanced box, dissolving into the haze. */
  private createSkyline(city: CityData): THREE.InstancedMesh {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    const mesh = new THREE.InstancedMesh(geometry, material, city.far.length);
    mesh.name = 'skyline';
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    const bottom = BUILDING_BOTTOM;
    city.far.forEach((t, i) => {
      const h = t.top - bottom;
      p.set(t.x, bottom + h / 2, t.z);
      s.set(t.w, h, t.d);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      // Alternate between pale glass-blue and white so the skyline is not one flat tone.
      const glassy = (i * 7) % 5 < 2;
      const l = 0.66 + 0.2 * t.shade + ((i * 13) % 7) * 0.012;
      if (glassy) c.setRGB(l * 0.74, l * 0.86, l * 1.02);
      else c.setRGB(l * 1.05, l * 1.06, l * 1.07);
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  // -------------------------------------------------------------------------- zip line

  private createCable(line: ZipLine): THREE.Mesh {
    const points: THREE.Vector3[] = [];
    const n = 40;
    for (let i = 0; i <= n; i++) {
      zipPoint(line, i / n, this.tmp);
      points.push(new THREE.Vector3(this.tmp.x, this.tmp.y, this.tmp.z));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(curve, 96, 0.011, 6, false);
    const mesh = new THREE.Mesh(geometry, this.materials.dark);
    mesh.name = 'zip-cable';
    // The surface materials expect vertex colours.
    const count = geometry.attributes.position.count;
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  private createTrolley(): THREE.Group {
    const g = new THREE.Group();
    g.name = 'zip-trolley';
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
      const count = geo.attributes.position.count;
      geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      g.add(mesh);
      return mesh;
    };
    // Local +Z runs along the cable. Wheels above the cable, a hanger, a handle bar.
    add(new THREE.BoxGeometry(0.07, 0.1, 0.3), this.materials.dark, 0, 0.03, 0);
    add(new THREE.BoxGeometry(0.03, 0.2, 0.05), this.materials.metal, 0, -0.1, 0);
    const bar = add(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), this.materials.red, 0, -0.2, 0);
    bar.rotation.z = Math.PI / 2;
    return g;
  }

  /** Puts the trolley at a distance along a cable (or back at the top when idle). */
  placeTrolley(line: ZipLine, distance: number): void {
    const len = zipLength(line);
    const t = Math.max(0, Math.min(1, distance / len));
    zipPoint(line, t, this.tmp);
    this.trolley.position.set(this.tmp.x, this.tmp.y, this.tmp.z);
    const ax = this.tmp.x;
    const ay = this.tmp.y;
    const az = this.tmp.z;
    zipPoint(line, Math.min(1, t + 0.01), this.tmp);
    this.trolley.lookAt(this.tmp.x + (this.tmp.x - ax) * 50, this.tmp.y + (this.tmp.y - ay) * 50, this.tmp.z + (this.tmp.z - az) * 50);
  }

  /** World positions of the two handles of the trolley bar (rider's left, rider's right). */
  getGrips(left: THREE.Vector3, right: THREE.Vector3): void {
    this.trolley.updateMatrixWorld();
    // The trolley's +Z runs down the cable, so its +X is the rider's left.
    this.trolley.localToWorld(left.set(0.19, -0.2, 0));
    this.trolley.localToWorld(right.set(-0.19, -0.2, 0));
  }

  parkTrolley(): void {
    const line = this.level.ziplines[0];
    if (!line) {
      this.trolley.visible = false;
      return;
    }
    this.placeTrolley(line, 0.4);
  }

  // ------------------------------------------------------------------- finish beacon

  private createBeacons(): void {
    for (const b of this.level.beacons) {
      for (const [radius, strength] of [
        [b.radius, 1],
        [b.radius * 3.2, 0.28],
      ]) {
        const material = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.FrontSide,
          fog: false,
          uniforms: { uTime: { value: 0 }, uStrength: { value: strength } },
          vertexShader: /* glsl */ `
            varying float vH;
            varying float vFacing;
            void main() {
              vH = uv.y;
              // How squarely this side of the column faces the viewer, measured in the
              // horizontal plane (the column is upright and never rotated).
              vec4 world = modelMatrix * vec4( position, 1.0 );
              vec2 toEye = cameraPosition.xz - world.xz;
              float dist = length( toEye );
              vec2 n = normal.xz / max( length( normal.xz ), 1e-4 );
              vFacing = dist > 1e-3 ? abs( dot( n, toEye / dist ) ) : 1.0;
              gl_Position = projectionMatrix * viewMatrix * world;
            }`,
          fragmentShader: /* glsl */ `
            varying float vH;
            varying float vFacing;
            uniform float uTime;
            uniform float uStrength;
            void main() {
              // Varyings can overshoot slightly at multisampled silhouettes: clamp before pow().
              float facing = clamp( vFacing, 0.0, 1.0 );
              float fade = pow( clamp( 1.0 - vH, 0.0, 1.0 ), 1.6 ) * smoothstep( 0.0, 0.95, facing ) * facing;
              float pulse = 0.82 + 0.18 * sin( uTime * 2.4 - vH * 26.0 );
              gl_FragColor = vec4( vec3( 2.3, 0.2, 0.17 ) * pulse, fade * 0.62 * uStrength );
            }`,
        });
        const geometry = new THREE.CylinderGeometry(radius * 0.55, radius, b.height, 20, 1, true);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = 'beacon';
        mesh.position.set(b.x, b.y + b.height / 2, b.z);
        mesh.renderOrder = 5;
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        this.scene.add(mesh);
        this.beaconMaterials.push(material);
      }
    }
  }

  // ---------------------------------------------------------------- checkpoint lines

  private createCheckpointLines(): void {
    for (const l of this.level.checkpointLines) {
      const dx = l.x1 - l.x0;
      const dz = l.z1 - l.z0;
      const length = Math.hypot(dx, dz);
      const alongX = Math.abs(dx) > Math.abs(dz);
      const geometry = new THREE.BoxGeometry(alongX ? length : 0.14, 0.02, alongX ? 0.14 : length);
      const material = new THREE.MeshBasicMaterial({ color: LINE_PENDING.clone() });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `checkpoint-line:${l.index}`;
      mesh.position.set((l.x0 + l.x1) / 2, l.y + 0.016, (l.z0 + l.z1) / 2);
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      this.scene.add(mesh);
      this.lines.push({ index: l.index, material });
    }
  }

  /** Tells the view which checkpoint is active, so reached lines can go quiet. */
  setCheckpoint(index: number): void {
    this.checkpoint = index;
  }

  // --------------------------------------------------------------------------- frame

  update(time: number): void {
    this.sky.update(time);
    for (const m of this.beaconMaterials) m.uniforms.uTime.value = time;
    for (const l of this.lines) {
      if (l.index <= this.checkpoint) {
        l.material.color.copy(LINE_DONE);
      } else {
        // The next line breathes; later ones glow steadily.
        const pulse = l.index === this.checkpoint + 1 ? 0.72 + 0.28 * Math.sin(time * 5) : 0.8;
        l.material.color.copy(LINE_PENDING).multiplyScalar(pulse);
      }
    }
  }

  /** Shadow resolution per cascade, and the field of view the cascades are fitted to. */
  configureShadows(mapSize: number, fitFov: number): void {
    this.shadow.fitFov = fitFov;
    // Fewer texels: hand over to the far cascade a little earlier to keep them small.
    this.shadow.split = mapSize >= 2048 ? 24 : mapSize >= 1536 ? 20 : 16;
    if (this.shadow.mapSize.x !== mapSize) {
      this.shadow.mapSize.set(mapSize, mapSize);
      if (this.shadow.map) {
        this.shadow.map.dispose();
        this.shadow.map = null;
      }
    }
  }
}
