import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DepthTexture, DirectionalLight,
  FogExp2, FrontSide, Group, InstancedBufferAttribute, InstancedMesh, LessEqualCompare, LinearFilter, Matrix4, Mesh,
  MeshDepthMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, PlaneGeometry, Quaternion, Scene,
  UnsignedIntType, Vector3, WebGLRenderTarget,
} from 'three';
import type { WebGLRenderer } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUN_COLOR, SUN_DIRECTION, installAtmosphere, shared } from './Atmosphere.ts';
import { CityGenerator, STREETS } from './CityGenerator.ts';
import { buildLevel } from './Level.ts';
import type { Level } from './Level.ts';
import type { LevelBuilder, SignSpec } from './LevelBuilder.ts';
import { STREET_LEVEL } from './LevelBuilder.ts';
import { MaterialLibrary, extendMaterial, streetMaterial } from './Materials.ts';
import { bakeSky, bakeSurroundings, nextFrame, skyEnvironment } from './Sky.ts';
import { POSTER_COLUMNS, POSTER_ROWS, seededRandom } from './Textures.ts';

const UP = new Vector3(0, 1, 0);

/** Everything visible except the runner: scene graph, sun, sky and moving bits. */
export class World {
  readonly scene = new Scene();
  readonly level: Level;
  readonly sun = new DirectionalLight(SUN_COLOR, 5.2);
  private readonly materials: MaterialLibrary;
  private readonly statics = new Group();
  private fans: InstancedMesh | null = null;
  private fanSpots: { matrix: Matrix4; speed: number }[] = [];
  private readonly finishRing: Mesh;
  private readonly checkpointLights: Mesh[] = [];
  private finishGlow = 0;

  constructor() {
    installAtmosphere();
    this.materials = new MaterialLibrary();
    this.level = buildLevel();
    this.scene.fog = new FogExp2(0xffffff, 1 / 2300);
    this.scene.add(this.statics, this.sun, this.sun.target);
    // A whisper of flat light keeps the deepest corners readable.
    this.scene.add(new AmbientLight(0x7fb0ff, 0.06));
    this.finishRing = this.buildFinishGlow();
    this.sun.castShadow = true;
  }

  /** Builds geometry and bakes sky and shadows, reporting progress from 0 to 1. */
  async load(renderer: WebGLRenderer, shadowSize: number, onProgress: (done: number, label: string) => void): Promise<void> {
    onProgress(0.05, 'Pouring concrete');
    await nextFrame();
    this.addBuilder(this.level.builder);
    onProgress(0.18, 'Raising the city');
    await nextFrame();
    const city = new CityGenerator(this.level.builder.towers, this.level.builder.world).generate();
    this.addBuilder(city);
    this.addStreet();
    this.addTraffic();
    onProgress(0.34, 'Hanging flags');
    await nextFrame();
    this.addAnimated();
    this.addCheckpointLights();
    this.addBirds();

    onProgress(0.4, 'Rolling in clouds');
    await nextFrame();
    const sky = await bakeSky(renderer, 1024, (d) => onProgress(0.4 + d * 0.35, 'Rolling in clouds'));
    this.scene.background = sky.background;
    this.scene.environment = skyEnvironment(renderer, sky.background);

    onProgress(0.8, 'Waiting for the sun');
    await nextFrame();
    this.setupSun(shadowSize);
    this.bakeFarShadows(renderer);
    await nextFrame();
    // Reflections of the finished city replace the bare-sky ones.
    this.followSun(new Vector3(60, 0, -180));
    const bare = this.scene.environment;
    this.scene.environment = bakeSurroundings(renderer, this.scene, new Vector3(62, 26, -215));
    bare.dispose();
    this.scene.environmentIntensity = 0.44;
    onProgress(0.9, 'Lacing up');
    await nextFrame();
  }

  // ------------------------------------------------------------ static world

  private addBuilder(builder: LevelBuilder): void {
    for (const { layer, geometry } of builder.batch.build()) {
      const material = this.materials.layers[layer];
      if (!material) throw new Error(`No material for layer ${layer}`);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.statics.add(mesh);
    }
    if (builder.signs.length > 0) this.statics.add(this.buildSigns(builder.signs));
  }

  private buildSigns(signs: readonly SignSpec[]): Mesh {
    const parts = signs.map((s) => {
      const g = new PlaneGeometry(s.width, s.height);
      const uv = g.getAttribute('uv') as BufferAttribute;
      const col = s.poster % POSTER_COLUMNS;
      const row = Math.floor(s.poster / POSTER_COLUMNS);
      // Crop the sheet cell to the board's proportions so nothing is stretched.
      const aspect = s.width / s.height;
      const cropV = Math.min(1, 1024 / 448 / aspect);
      for (let i = 0; i < uv.count; i++) {
        const v = 0.5 + (uv.getY(i) - 0.5) * (s.poster === 7 ? 0.86 : cropV);
        uv.setXY(i, (col + uv.getX(i)) / POSTER_COLUMNS, 1 - (row + 1 - v) / POSTER_ROWS);
      }
      return g.applyMatrix4(new Matrix4().makeRotationY(s.yaw).setPosition(s.x, s.y, s.z));
    });
    const mesh = new Mesh(mergeGeometries(parts), this.materials.poster);
    for (const p of parts) p.dispose();
    mesh.receiveShadow = true;
    return mesh;
  }

  private addStreet(): void {
    const g = new PlaneGeometry(9000, 9000, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new Mesh(g, streetMaterial(STREETS));
    mesh.position.set(45, STREET_LEVEL, -190);
    mesh.receiveShadow = true;
    this.statics.add(mesh);
  }

  /** Cars and trees far below. Cars are moved by the vertex shader. */
  private addTraffic(): void {
    const random = seededRandom(77);
    const body = new BoxGeometry(4.4, 0.9, 1.9).translate(0, 0.75, 0);
    const cabin = new BoxGeometry(2.3, 0.65, 1.7).translate(-0.2, 1.5, 0);
    const car = mergeGeometries([body, cabin]);
    const count = 420;
    const material = extendMaterial(new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), 'car', (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 lane;\nuniform float uTime;')
        // lane: start offset, speed, length of the loop.
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.x += mod(lane.x + lane.y * uTime, lane.z) - 0.5 * lane.z;`);
      // Fog declares uTime for fragments only, so vertex and fragment agree on type.
    });
    const cars = new InstancedMesh(car, material, count);
    const lanes = new Float32Array(count * 3);
    const m = new Matrix4();
    const tint = new Color();
    const colors = [0xf2f4f5, 0xf2f4f5, 0xd3d9dd, 0x2b3239, 0x8e99a1, 0xe4040f, 0xffa61f, 0x2a6fb8];
    const { avenue, offset, pitch } = STREETS;
    const mid = (avenue.x + avenue.y) / 2;
    for (let i = 0; i < count; i++) {
      const dir = random() < 0.5 ? 1 : -1;
      if (i < 230) {
        const lane = 5.9 + Math.floor(random() * 5) * 3.7;
        m.makeRotationY(dir > 0 ? 0 : Math.PI).setPosition(45, STREET_LEVEL, mid + dir * lane);
        lanes.set([random() * 1800, 10 + random() * 7, 1800], i * 3);
      } else {
        const k = Math.floor(random() * 13) - 6;
        if (random() < 0.5) {
          m.makeRotationY(dir > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(offset.x + k * pitch + dir * 3.4, STREET_LEVEL, -190);
        } else {
          m.makeRotationY(dir > 0 ? 0 : Math.PI).setPosition(45, STREET_LEVEL, offset.y + k * pitch - 3 * pitch + dir * 3.4);
        }
        lanes.set([random() * 1000, 7 + random() * 6, 1000], i * 3);
      }
      cars.setMatrixAt(i, m);
      cars.setColorAt(i, tint.set(colors[Math.floor(random() * colors.length)]!));
    }
    car.setAttribute('lane', new InstancedBufferAttribute(lanes, 3));
    cars.frustumCulled = false;
    cars.receiveShadow = true;
    this.scene.add(cars);

    const crown = new CylinderGeometry(0.4, 1.9, 3.4, 7).translate(0, 4.4, 0);
    const dome = new CylinderGeometry(1.7, 1.9, 2.2, 7).translate(0, 3, 0);
    const trunk = new CylinderGeometry(0.16, 0.2, 2.4, 5).translate(0, 1.2, 0);
    const tree = mergeGeometries([crown, dome, trunk]);
    const trees = new InstancedMesh(tree, extendMaterial(new MeshStandardMaterial({ roughness: 0.9 }), 'tree'), 260);
    for (let i = 0; i < 260; i++) {
      const s = 1 + random() * 0.7;
      const x = 45 - 900 + (i / 260) * 1800 + random() * 3;
      m.makeScale(s, s, s).setPosition(x, STREET_LEVEL, mid + (random() - 0.5) * 3);
      trees.setMatrixAt(i, m);
      trees.setColorAt(i, tint.setHSL(0.27 + random() * 0.06, 0.45, 0.16 + random() * 0.1));
    }
    trees.castShadow = true;
    trees.receiveShadow = true;
    this.scene.add(trees);
  }

  // ------------------------------------------------------------ moving parts

  private addAnimated(): void {
    const { animated } = this.level.builder;
    const fans = animated.filter((a) => a.kind === 'fan');
    const blade = new BoxGeometry(0.92, 0.02, 0.24).rotateX(0.35).translate(0.5, 0, 0);
    const blades = mergeGeometries([0, 1, 2, 3, 4].map((i) => blade.clone().rotateY((i / 5) * Math.PI * 2)));
    const mesh = new InstancedMesh(blades, extendMaterial(new MeshStandardMaterial({ color: 0x59656f, roughness: 0.5 }), 'fan'), fans.length);
    this.fanSpots = fans.map((f, i) => ({
      matrix: new Matrix4().makeScale(f.size, f.size, f.size).setPosition(f.x, f.y - 0.06, f.z),
      speed: 3 + ((i * 7) % 5) * 1.6,
    }));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.fans = mesh;
    this.scene.add(mesh);
    this.updateFans(0);

    // Wind socks: a tapering tube whose far end the vertex shader blows about.
    const socks = animated.filter((a) => a.kind === 'sock');
    const rings = 9;
    const around = 10;
    const position: number[] = [];
    const normal: number[] = [];
    const color: number[] = [];
    const index: number[] = [];
    const red = new Color(0xe4040f);
    const white = new Color(0xf5f6f4);
    for (let i = 0; i < rings; i++) {
      for (let band = 0; band < 2; band++) {
        const t = (i + band) / rings;
        const r = 0.26 - t * 0.13;
        const c = i % 4 === 3 ? white : red;
        for (let k = 0; k <= around; k++) {
          const a = (k / around) * Math.PI * 2;
          position.push(t * 1.9, Math.cos(a) * r, Math.sin(a) * r);
          normal.push(0.07, Math.cos(a), Math.sin(a));
          color.push(c.r, c.g, c.b);
        }
      }
      const o = i * 2 * (around + 1);
      for (let k = 0; k < around; k++) {
        index.push(o + k, o + k + 1, o + k + around + 1, o + k + 1, o + k + around + 2, o + k + around + 1);
      }
    }
    const sock = new BufferGeometry();
    sock.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    sock.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
    sock.setAttribute('color', new BufferAttribute(new Float32Array(color), 3));
    sock.setIndex(index);
    const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: 2 });
    const sway = `
      float gust = 0.6 + 0.4 * sin(uTime * 0.9 + instanceMatrix[3].x * 0.7);
      float reach = position.x;
      transformed.y += -0.10 * reach * reach * (1.5 - gust) + 0.07 * reach * sin(uTime * 5.2 - reach * 3.1 + instanceMatrix[3].z);
      transformed.z += 0.11 * reach * sin(uTime * 3.7 - reach * 2.3 + instanceMatrix[3].z);`;
    extendMaterial(cloth, 'sock', (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway}`);
    });
    const flock = new InstancedMesh(sock, cloth, socks.length);
    const m = new Matrix4();
    socks.forEach((s, i) => flock.setMatrixAt(i, m.makeRotationY(0.55).setPosition(s.x, s.y, s.z)));
    flock.castShadow = true;
    flock.frustumCulled = false;
    this.scene.add(flock);
  }

  private updateFans(time: number): void {
    if (!this.fans) return;
    const spin = new Matrix4();
    const m = new Matrix4();
    this.fanSpots.forEach((f, i) => {
      this.fans!.setMatrixAt(i, m.multiplyMatrices(f.matrix, spin.makeRotationY(time * f.speed)));
    });
    this.fans.instanceMatrix.needsUpdate = true;
  }

  /** A light on each checkpoint post: red until reached, then white. */
  private addCheckpointLights(): void {
    for (const c of this.level.checkpoints) {
      const geometry = c.gate
        ? mergeGeometries([-1, 1].map((s) => new BoxGeometry(0.17, 0.34, 0.17).translate((s * c.gate!.width) / 2, 1.78, 0)))
        : new BufferGeometry();
      const mesh = new Mesh(geometry, extendMaterial(new MeshStandardMaterial({ color: 0xe4040f, roughness: 0.4 }), 'light'));
      if (c.gate) {
        mesh.position.set(c.gate.x, c.gate.y, c.gate.z);
        mesh.rotation.y = c.gate.yaw;
        this.scene.add(mesh);
      }
      this.checkpointLights.push(mesh);
    }
  }

  /** Lights up every checkpoint that has been reached. */
  showProgress(current: number): void {
    this.checkpointLights.forEach((light, i) => {
      const material = light.material as MeshStandardMaterial;
      const reached = i <= current && current > 0;
      material.color.set(reached ? 0xffffff : 0xe4040f);
      material.emissive.set(reached ? 0xbfe4ff : 0xe4040f);
      material.emissiveIntensity = reached ? 1.6 : 0.5;
    });
  }

  /** A sheet of light across the finish gate. */
  private buildFinishGlow(): Mesh {
    const { finishGate: g } = this.level;
    const material = new MeshStandardMaterial({
      color: 0x000000, emissive: 0xff1a20, emissiveIntensity: 1, transparent: true, opacity: 0.16, depthWrite: false, side: 2,
    });
    const mesh = new Mesh(new PlaneGeometry(g.width - 1.1, g.height), extendMaterial(material, 'glow'));
    mesh.position.set(g.x, g.y + g.height / 2, g.z);
    mesh.rotation.y = g.yaw;
    this.scene.add(mesh);
    return mesh;
  }

  celebrate(): void {
    this.finishGlow = 1;
  }

  /** A few gulls wheeling between the towers. */
  private addBirds(): void {
    const wing = new BufferGeometry();
    // Two wings, two triangles each; x is the span and drives the flapping.
    wing.setAttribute('position', new BufferAttribute(new Float32Array([
      0, 0, -0.28, 0.55, 0, 0.02, 0, 0, 0.3, 0.55, 0, 0.02, 1.15, 0, 0.3, 0.3, 0, 0.16,
      0, 0, -0.28, 0, 0, 0.3, -0.55, 0, 0.02, -0.55, 0, 0.02, -0.3, 0, 0.16, -1.15, 0, 0.3,
    ]), 3));
    wing.computeVertexNormals();
    const count = 26;
    const orbit = new Float32Array(count * 4);
    const random = seededRandom(5);
    const birds = new InstancedMesh(wing, extendMaterial(new MeshStandardMaterial({ color: 0xf6f8f9, roughness: 0.9, side: 2 }), 'bird', (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 orbit;\nuniform float uTime;')
        .replace('#include <begin_vertex>', `
          // orbit: radius, phase, angular speed, flap rate
          vec3 transformed = position;
          float flap = sin(uTime * orbit.w + orbit.y * 9.0) * smoothstep(-0.4, 0.5, sin(uTime * 0.5 + orbit.y * 5.0));
          transformed.y += abs(position.x) * (0.25 + 0.55 * flap);
          float a = orbit.y + uTime * orbit.z;
          float turn = -a - (orbit.z > 0.0 ? 0.0 : 3.14159);
          transformed.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * transformed.xz;
          transformed += vec3(cos(a) * orbit.x, 2.0 * sin(a * 2.3 + orbit.y), sin(a) * orbit.x);`);
    }), count);
    const m = new Matrix4();
    const flocks = [new Vector3(-30, 9, -95), new Vector3(70, 16, -255), new Vector3(95, -3, -345), new Vector3(10, 0, -430)];
    for (let i = 0; i < count; i++) {
      const home = flocks[i % flocks.length]!;
      m.setPosition(home.x + (random() - 0.5) * 24, home.y + random() * 9, home.z + (random() - 0.5) * 24);
      birds.setMatrixAt(i, m);
      orbit.set([14 + random() * 22, random() * 6.28, (0.22 + random() * 0.16) * (i % 2 ? 1 : -1), 7 + random() * 4], i * 4);
    }
    wing.setAttribute('orbit', new InstancedBufferAttribute(orbit, 4));
    birds.frustumCulled = false;
    this.scene.add(birds);
  }

  // -------------------------------------------------------------- sun, shadow

  private setupSun(size: number): void {
    const { shadow } = this.sun;
    shadow.mapSize.set(size, size);
    const reach = 46;
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.0004;
    shadow.normalBias = 0.035;
    shadow.radius = 1.5;
  }

  setShadowSize(size: number): void {
    if (this.sun.shadow.mapSize.x === size) return;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.depthTexture?.dispose();
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  private readonly lightView = new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(SUN_DIRECTION, new Vector3(), UP),
  );
  private readonly lightViewInverse = this.lightView.clone().invert();
  private readonly snap = new Vector3();

  /**
   * Centres the detailed shadow map on a point. The centre moves in whole
   * texels, otherwise shadow edges would crawl as the runner moves.
   */
  followSun(centre: Vector3): void {
    const texel = 92 / this.sun.shadow.mapSize.x;
    const p = this.snap.copy(centre).applyQuaternion(this.lightViewInverse);
    p.x = Math.round(p.x / texel) * texel;
    p.y = Math.round(p.y / texel) * texel;
    p.applyQuaternion(this.lightView);
    this.sun.target.position.copy(p);
    this.sun.position.copy(p).addScaledVector(SUN_DIRECTION, 130);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  /** Two shadow maps that never change: one for the course, one for the city. */
  private bakeFarShadows(renderer: WebGLRenderer): void {
    const size = Math.min(4096, renderer.capabilities.maxTextureSize);
    shared.uFarTexel.value.set(1 / size, 1 / size);
    const bake = (centre: Vector3, reach: number, depthRange: number): { target: WebGLRenderTarget; matrix: Matrix4 } => {
      const camera = new OrthographicCamera(-reach, reach, reach, -reach, 1, depthRange * 2);
      camera.position.copy(centre).addScaledVector(SUN_DIRECTION, depthRange);
      camera.up.copy(UP);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
      const depth = new DepthTexture(size, size, UnsignedIntType);
      depth.compareFunction = LessEqualCompare;
      depth.minFilter = depth.magFilter = LinearFilter;
      const target = new WebGLRenderTarget(size, size, { depthTexture: depth });
      const background = this.scene.background;
      this.scene.background = null;
      this.scene.overrideMaterial = new MeshDepthMaterial({ side: FrontSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
      const shadows = renderer.shadowMap.enabled;
      renderer.shadowMap.enabled = false;
      const hidden: Object3D[] = this.scene.children.filter((o) => o !== this.statics && o.visible);
      for (const o of hidden) o.visible = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(this.scene, camera);
      renderer.setRenderTarget(null);
      for (const o of hidden) o.visible = true;
      renderer.shadowMap.enabled = shadows;
      this.scene.overrideMaterial.dispose();
      this.scene.overrideMaterial = null;
      this.scene.background = background;
      const matrix = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      matrix.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      return { target, matrix };
    };
    const course = bake(new Vector3(40, -20, -195), 270, 600);
    shared.uCourseShadow.value = course.target.depthTexture;
    shared.uCourseMatrix.value.copy(course.matrix);
    const city = bake(new Vector3(45, -20, -250), 1250, 1900);
    shared.uCityShadow.value = city.target.depthTexture;
    shared.uCityMatrix.value.copy(city.matrix);
  }

  // ----------------------------------------------------------------- per frame

  update(time: number, dt: number, focus: Vector3): void {
    shared.uTime.value = time;
    this.updateFans(time);
    this.followSun(focus);
    this.finishGlow = Math.max(0, this.finishGlow - dt * 0.6);
    const material = this.finishRing.material as MeshStandardMaterial;
    material.opacity = 0.05 + 0.02 * Math.sin(time * 2.2) + this.finishGlow * 0.5;
  }

  dispose(): void {
    this.scene.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.materials.dispose();
    this.scene.environment?.dispose();
  }
}
