import {
  BoxGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
} from 'three';

/** Small seeded PRNG so the skyline is stable across reloads. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * CityGenerator - builds the background skyline that frames the playable
 * rooftops and sells the "high above a huge city" feeling. Everything is
 * instanced (two InstancedMeshes: matte white towers and blue glass towers) so
 * the whole city is only a couple of draw calls. No colliders: it's scenery.
 *
 * A clear corridor is left around the course so falls drop into clean sky and
 * the distant buildings read as the city below.
 */
export class CityGenerator {
  readonly group = new Object3D();

  private readonly CITY_BASE = -58; // buildings extend down to here

  constructor(scene: Scene) {
    this.generate();
    scene.add(this.group);
  }

  private inCorridor(x: number, z: number, w: number, d: number): boolean {
    // protected play corridor (keep buildings out of it)
    const margin = 4;
    const hx = w / 2 + margin;
    const hz = d / 2 + margin;
    return x - hx < 15 && x + hx > -15 && z - hz < 14 && z + hz > -318;
  }

  private generate() {
    const rand = mulberry32(1337);
    type B = { x: number; z: number; w: number; d: number; top: number; glass: boolean };
    const buildings: B[] = [];

    const tryPush = (x: number, z: number, w: number, d: number, top: number, glass: boolean) => {
      if (this.inCorridor(x, z, w, d)) return;
      buildings.push({ x, z, w, d, top, glass });
    };

    // --- side belts along the whole course ---
    for (let side = -1; side <= 1; side += 2) {
      for (let z = 30; z > -340; z -= 9 + rand() * 7) {
        for (let band = 0; band < 5; band++) {
          const x = side * (18 + band * 14 + rand() * 7);
          const w = 5 + rand() * 7;
          const d = 5 + rand() * 7;
          // nearer buildings tend to be lower (so you look *down* on them),
          // farther ones can spike up into the skyline
          const far = band / 4;
          const low = -14 + rand() * 14; // -14 .. 0
          const high = 6 + rand() * 34; // 6 .. 40
          const top = rand() < 0.55 - far * 0.3 ? low : high * (0.4 + far);
          const glass = rand() < 0.45;
          tryPush(x, z, w, d, top, glass);
        }
      }
    }

    // --- distant backdrop walls of towers (front & back) ---
    for (let i = 0; i < 46; i++) {
      const front = rand() < 0.5;
      const z = front ? -330 - rand() * 120 : 40 + rand() * 120;
      const x = -140 + rand() * 280;
      const w = 8 + rand() * 16;
      const d = 8 + rand() * 16;
      const top = 10 + rand() * 48;
      const glass = rand() < 0.5;
      buildings.push({ x, z, w, d, top, glass });
    }

    // --- a few big hero towers far to the sides ---
    for (let i = 0; i < 10; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      const x = side * (70 + rand() * 70);
      const z = -40 - rand() * 260;
      const w = 12 + rand() * 14;
      const d = 12 + rand() * 14;
      const top = 30 + rand() * 40;
      buildings.push({ x, z, w, d, top, glass: rand() < 0.6 });
    }

    const whites = buildings.filter((b) => !b.glass);
    const glasses = buildings.filter((b) => b.glass);

    this.buildInstanced(whites, new MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.92, metalness: 0.0 }));
    this.buildInstanced(glasses, new MeshStandardMaterial({ color: 0x8fb6dc, roughness: 0.14, metalness: 0.35 }));

    this.addGroundHaze();
  }

  private buildInstanced(buildings: { x: number; z: number; w: number; d: number; top: number }[], mat: MeshStandardMaterial) {
    if (buildings.length === 0) return;
    const geo = new BoxGeometry(1, 1, 1);
    const mesh = new InstancedMesh(geo, mat, buildings.length);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const m = new Matrix4();
    const pos = new Vector3();
    const scl = new Vector3();
    const quat = new Quaternion();
    buildings.forEach((b, i) => {
      const height = b.top - this.CITY_BASE;
      pos.set(b.x, this.CITY_BASE + height / 2, b.z);
      scl.set(b.w, height, b.d);
      m.compose(pos, quat, scl);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  /** A faint pale plane far below to suggest ground haze under the city. */
  private addGroundHaze() {
    const geo = new PlaneGeometry(900, 900);
    const mat = new MeshStandardMaterial({ color: 0xcdddec, roughness: 1 });
    const plane = new Mesh(geo, mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = this.CITY_BASE - 2;
    this.group.add(plane);
  }
}
