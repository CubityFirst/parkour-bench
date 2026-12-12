import * as THREE from "three";
import { MAT, BOX } from "./Materials";

/**
 * Builds the distant, non-interactive skyline that surrounds the playable
 * rooftops, giving the illusion of a huge city. Uses InstancedMesh so the
 * hundreds of background buildings cost only a few draw calls.
 */
export class CityGenerator {
  readonly group = new THREE.Group();

  constructor(seed = 1) {
    const rand = mulberry32(seed);

    const whiteCount = 180;
    const glassCount = 90;

    const whiteMesh = new THREE.InstancedMesh(BOX, MAT.whiteDim, whiteCount);
    const glassMesh = new THREE.InstancedMesh(BOX, MAT.glassDark, glassCount);
    whiteMesh.castShadow = false;
    whiteMesh.receiveShadow = false;
    glassMesh.castShadow = false;

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    const place = (
      mesh: THREE.InstancedMesh,
      i: number,
      innerR: number,
      outerR: number
    ) => {
      // Ring distribution around the play area, biased outward.
      const ang = rand() * Math.PI * 2;
      const rad = innerR + rand() * (outerR - innerR);
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad - 120; // shift with the level's -Z progression
      const w = 10 + rand() * 26;
      const d = 10 + rand() * 26;
      // Taller the further out, to build a skyline.
      const h = 20 + rand() * (40 + (rad - innerR) * 0.7);
      pos.set(x, h / 2 - 20, z);
      scl.set(w, h, d);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
    };

    for (let i = 0; i < whiteCount; i++) place(whiteMesh, i, 120, 520);
    for (let i = 0; i < glassCount; i++) place(glassMesh, i, 150, 480);

    whiteMesh.instanceMatrix.needsUpdate = true;
    glassMesh.instanceMatrix.needsUpdate = true;
    this.group.add(whiteMesh, glassMesh);

    // A flat hazy "ground" far below to close off the bottom of the world.
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ color: 0xcdd6e0, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -40, -120);
    this.group.add(ground);
  }
}

/** Small deterministic PRNG so the skyline is stable across reloads. */
function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
