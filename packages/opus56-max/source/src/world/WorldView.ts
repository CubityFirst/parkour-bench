import {
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  PMREMGenerator,
  Quaternion,
  Scene,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { Ambience } from './Ambience.ts';
import { SUN_DIRECTION } from './atmosphere.ts';
import { CheckpointMarkers } from './Checkpoints.ts';
import { generateCity } from './CityGenerator.ts';
import { createGround } from './Ground.ts';
import { CHECKPOINT_POST, type Level } from './Level.ts';
import type { PropInstance } from './LevelKit.ts';
import { createContactShades, createWorldMaterials, disposeMaterials, type WorldMaterials } from './materials.ts';
import { paint } from './palette.ts';
import { buildProp, PROP_KINDS, type PropKind } from './props.ts';
import { createSigns } from './signArt.ts';
import { Sky } from './Sky.ts';

/** Half-width of the sharp shadow map that travels with the player. */
const NEAR_SHADOW_REACH = 42;
const NEAR_SHADOW_SIZE = 3072;
/** The wide one covers the whole course and is drawn a single time. */
const FAR_SHADOW_REACH = 245;
const FAR_SHADOW_SIZE = 4096;
const COURSE_CENTER = new Vector3(16, -20, -150);

/**
 * Everything you see, built from the level description and the generated city.
 * It reads the level but never changes it: the simulation runs without this.
 */
export class WorldView {
  readonly scene = new Scene();
  readonly markers: CheckpointMarkers;
  private readonly sky = new Sky();
  private readonly materials: WorldMaterials;
  private readonly ambience: Ambience;
  private readonly time = { value: 0 };
  private readonly nearSun: DirectionalLight;
  private readonly farSun: DirectionalLight;
  /** Objects too far from the route to matter to the travelling shadow map. */
  private readonly distantCasters: Object3D[] = [];
  private readonly sunFrame = new Quaternion();
  private readonly intoSunFrame = new Quaternion();
  private readonly shadowCenter = new Vector3();
  private environment: Texture | null = null;

  constructor(level: Level) {
    const { scene } = this;
    const { kit } = level;
    const city = generateCity(level);
    this.materials = createWorldMaterials();
    const { matte, gloss, decal, facade } = this.materials;

    for (const { line, floor } of level.checkpoints) {
      const half = CHECKPOINT_POST.width / 2;
      for (const [x, z] of [
        [line[0], line[1]],
        [line[2], line[3]],
      ] as const) {
        kit.trim([x - half, x + half, z - half, z + half], floor, floor + CHECKPOINT_POST.height, paint.trim, { bevel: 0.02 });
        kit.trim([x - 0.22, x + 0.22, z - 0.22, z + 0.22], floor, floor + 0.05, paint.steel);
      }
    }

    this.addMesh('course', kit.matte.build(), matte);
    this.addMesh('course metal', kit.gloss.build(), gloss);
    this.addMesh('course facades', kit.facades.build(), facade);
    this.addMesh('course paint', kit.decals.build(), decal).castShadow = false;
    this.addMesh('city roofs', city.roofs.build(), matte);
    this.addMesh('city facades', city.facades.build(), facade);
    for (const kind of PROP_KINDS) {
      const geometry = buildProp(kind).build();
      this.addProps(kind, geometry, [...kit.props[kind], ...city.nearProps[kind]]);
      const distant = this.addProps(kind, geometry, city.farProps[kind]);
      if (distant) this.distantCasters.push(distant);
    }
    scene.add(createSigns([...kit.signs, ...city.signs]));
    scene.add(createContactShades([...kit.contacts, ...city.contacts]));

    this.ambience = new Ambience([...kit.flags, ...city.flags], kit.steam, city.cars);
    scene.add(this.ambience.group);
    this.markers = new CheckpointMarkers(level);
    scene.add(this.markers.group);
    scene.add(createGround(this.time));
    scene.add(this.sky.mesh);

    // The shaders take their haze from the sky; this only switches it on.
    scene.fog = new Fog(0xffffff);

    // Order matters: the shader treats the first light as the sharp one.
    this.nearSun = this.addSun(NEAR_SHADOW_REACH, NEAR_SHADOW_SIZE);
    this.farSun = this.addSun(FAR_SHADOW_REACH, FAR_SHADOW_SIZE);
    this.farSun.shadow.autoUpdate = false;
    this.farSun.shadow.needsUpdate = true;
    this.aimSun(this.farSun, COURSE_CENTER);
    this.sunFrame.setFromRotationMatrix(new Matrix4().lookAt(SUN_DIRECTION, new Vector3(), new Vector3(0, 1, 0)));
    this.intoSunFrame.copy(this.sunFrame).invert();
    // Shade is lit by the sky alone, which is what makes it blue.
    scene.add(new HemisphereLight(0x79a5ee, 0x7f9cc0, 0.95));
  }

  /**
   * Work that needs the graphics chip, in small steps so the page can show
   * progress: paint the clouds, then photograph the sky and the skyline for
   * reflections in glass.
   */
  *prepare(renderer: WebGLRenderer): Generator<number> {
    for (const progress of this.sky.paintClouds(renderer)) yield progress * 0.9;
    const generator = new PMREMGenerator(renderer);
    // First pass: sky only, which lights the glass in the second pass.
    const skyOnly = this.sky.createEnvironment(renderer);
    this.setReflections(skyOnly);
    yield 0.94;
    const { texture } = generator.fromScene(this.scene, 0, 1, 3000, {
      size: 256,
      position: new Vector3(24, 34, -190),
    });
    this.setReflections(texture);
    this.environment = texture;
    generator.dispose();
    skyOnly.dispose();
    // The static shadow map now holds the whole city.
    for (const object of this.distantCasters) object.castShadow = false;
    yield 1;
  }

  /** Only glass and metal mirror the city; dry surfaces have no use for it. */
  private setReflections(map: Texture): void {
    this.materials.gloss.envMap = map;
    this.materials.facade.envMap = map;
  }

  /** @param focus where to spend the sharp shadows, usually ahead of the player */
  update(dt: number, time: number, focus: Vector3): void {
    this.time.value = time;
    this.ambience.update(time);
    this.markers.update(dt, time);
    this.sky.update(time);

    // Move the shadow map in whole texels, or its edges would crawl.
    const texel = (NEAR_SHADOW_REACH * 2) / NEAR_SHADOW_SIZE;
    const local = this.shadowCenter.copy(focus).applyQuaternion(this.intoSunFrame);
    local.x = Math.round(local.x / texel) * texel;
    local.y = Math.round(local.y / texel) * texel;
    this.aimSun(this.nearSun, local.applyQuaternion(this.sunFrame));
  }

  private addMesh(name: string, geometry: BufferGeometry, material: Material): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  private addProps(kind: PropKind, geometry: BufferGeometry, instances: readonly PropInstance[]): InstancedMesh | null {
    if (instances.length === 0) return null;
    const mesh = new InstancedMesh(geometry, this.materials.gloss, instances.length);
    const matrix = new Matrix4();
    instances.forEach(({ x, y, z, yaw, scale }, i) => {
      matrix.makeRotationY(yaw).scale(new Vector3(scale, scale, scale)).setPosition(x, y, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = kind;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
    return mesh;
  }

  private addSun(reach: number, size: number): DirectionalLight {
    const light = new DirectionalLight(0xfff0dc, 5.4);
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    const camera = light.shadow.camera;
    camera.left = -reach;
    camera.right = reach;
    camera.top = reach;
    camera.bottom = -reach;
    camera.near = 1;
    camera.far = 700;
    // The filter reads two and a half texels to each side. Lifting the lookup
    // off the surface by about that much stops a surface shading itself, and
    // unlike a depth offset it keeps shadows attached to feet.
    const texel = (reach * 2) / size;
    light.shadow.normalBias = texel * 1.8;
    light.shadow.bias = -(texel * 0.8) / (camera.far - camera.near);
    this.scene.add(light, light.target);
    return light;
  }

  private aimSun(light: DirectionalLight, at: Vector3): void {
    light.target.position.copy(at);
    light.position.copy(at).addScaledVector(SUN_DIRECTION, 330);
    light.target.updateMatrixWorld();
    light.updateMatrixWorld();
  }

  dispose(): void {
    this.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const list: Material[] = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) material.dispose();
      if (object instanceof InstancedMesh) object.dispose();
    });
    disposeMaterials(this.materials);
    this.environment?.dispose();
    this.nearSun.dispose();
    this.farSun.dispose();
    this.sky.dispose();
  }
}
