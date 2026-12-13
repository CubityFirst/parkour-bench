import * as THREE from 'three';
import { makeWindowTexture, makeConcreteTexture, makeCloudTexture } from './ProceduralTextures';

/**
 * Procedural background city: instanced glass and concrete towers ringing
 * the playable route, a few "hero" glass towers close to the action, an
 * orange-flag accent pass, soft cloud billboards and a street-level plane.
 *
 * None of it has colliders — it exists purely for the skyline illusion.
 * Towers taller than 13 m are kept out of the play corridor so they never
 * intersect the route or the falling player.
 */
export function buildCity(scene: THREE.Scene): void {
  const group = new THREE.Group();
  group.name = 'city';

  // ---------------------------------------------------------------- towers
  const windowTex = makeWindowTexture();
  const concreteTex = makeConcreteTexture(3, 6);

  const matGlass = new THREE.MeshPhongMaterial({
    map: windowTex,
    color: 0xd9e8f7,
    shininess: 60,
    specular: 0x445566,
  });
  const matConcrete = new THREE.MeshLambertMaterial({
    map: concreteTex,
    color: 0xe8ecef,
  });

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  // Corridor the route runs through (x -35..235, z -18..14). Tall towers
  // must stay out of it.
  const inCorridor = (x: number, z: number, top: number): boolean =>
    top > 13 && x > -35 && x < 235 && z > -18 && z < 14;

  interface Placement {
    x: number;
    z: number;
    w: number;
    d: number;
    top: number;
  }

  const glass: Placement[] = [];
  const concrete: Placement[] = [];

  let seed = 1234567;
  const rand = (): number => {
    // deterministic LCG so the skyline is stable between runs
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Scatter ~260 towers over a wide area around the level.
  for (let i = 0; i < 260; i++) {
    const x = -140 + rand() * 500; // -140..360
    const z = -190 + rand() * 380; // -190..190
    const distFromCorridor = Math.abs(z - (-2));
    // taller towers cluster just outside the corridor for a dense skyline
    let top: number;
    const r = rand();
    if (distFromCorridor < 55) {
      top = 18 + r * 52; // 18..70
    } else if (distFromCorridor < 120) {
      top = 14 + r * 40;
    } else {
      top = 12 + r * 55;
    }
    // keep a clearing right around the route
    if (inCorridor(x, z, top)) {
      top = 6 + rand() * 7; // low street-level block only
    }
    const w = 9 + rand() * 14;
    const d = 9 + rand() * 14;
    (rand() < 0.62 ? glass : concrete).push({ x, z, w, d, top });
  }

  // A handful of big hero towers hugging the route for close-up glass.
  const heroes: Placement[] = [
    { x: 55, z: -48, w: 22, d: 20, top: 62 },
    { x: 105, z: 42, w: 24, d: 18, top: 70 },
    { x: 168, z: -44, w: 20, d: 22, top: 55 },
    { x: 218, z: 40, w: 22, d: 20, top: 66 },
    { x: -25, z: 44, w: 20, d: 20, top: 58 },
    { x: 255, z: -40, w: 24, d: 22, top: 60 },
  ];
  heroes.forEach((h) => glass.push(h));

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();

  const buildInstanced = (list: Placement[], mat: THREE.Material): void => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(boxGeo, mat, list.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    list.forEach((p, i) => {
      pos.set(p.x, p.top / 2, p.z);
      scl.set(p.w, p.top, p.d);
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  buildInstanced(glass, matGlass);
  buildInstanced(concrete, matConcrete);

  // ------------------------------------------------------------- flags
  // Orange flags on a few rooftops near the route (decorative echo of the art).
  const matOrange = new THREE.MeshLambertMaterial({
    color: 0xf28c28,
    side: THREE.DoubleSide,
  });
  const matPole = new THREE.MeshLambertMaterial({ color: 0xf1f3f5 });
  const flagGeo = new THREE.PlaneGeometry(1.1, 0.7);
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6);
  const flagSpots: Array<[number, number, number]> = [
    [40, -30, 34],
    [88, 30, 38],
    [130, -34, 30],
    [176, 32, 36],
    [205, -30, 42],
    [-5, 32, 33],
  ];
  for (const [fx, fz, fy] of flagSpots) {
    const pole = new THREE.Mesh(poleGeo, matPole);
    pole.position.set(fx, fy + 1.3, fz);
    group.add(pole);
    const cloth = new THREE.Mesh(flagGeo, matOrange);
    cloth.position.set(fx + 0.58, fy + 2.2, fz);
    group.add(cloth);
  }

  // -------------------------------------------------------------- clouds
  const cloudTex = makeCloudTexture();
  const matCloud = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const cloudGeo = new THREE.PlaneGeometry(1, 0.5);
  const cloudSpots: Array<[number, number, number, number]> = [
    [-150, 150, -260, 220],
    [80, 175, -320, 260],
    [260, 140, -240, 200],
    [420, 165, -120, 240],
    [-260, 155, 120, 230],
    [150, 185, 300, 280],
    [380, 150, 220, 210],
    [-80, 170, 330, 250],
  ];
  for (const [cx, cy, cz, s] of cloudSpots) {
    const cloud = new THREE.Mesh(cloudGeo, matCloud);
    cloud.position.set(cx, cy, cz);
    cloud.scale.set(s, s, 1);
    cloud.renderOrder = -1;
    group.add(cloud);
  }

  // ---------------------------------------------------------- ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshLambertMaterial({ color: 0x93a7bc })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(110, 0, 0);
  ground.receiveShadow = false;
  group.add(ground);

  scene.add(group);
}