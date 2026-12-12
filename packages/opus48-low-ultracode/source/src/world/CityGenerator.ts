import * as THREE from 'three';

/**
 * Builds the non-interactive backdrop: gradient sky, sun, and a dense ring of
 * distant skyscrapers (instanced for cheap draw calls) that sell the illusion
 * of a huge city around the playable rooftops.
 */
export class CityGenerator {
  constructor(private scene: THREE.Scene) {}

  build() {
    this.buildSky();
    this.buildSkyline();
  }

  private buildSky() {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x2e7fd6) },
        mid: { value: new THREE.Color(0x8ec5ef) },
        bottom: { value: new THREE.Color(0xeaf4fb) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        uniform vec3 top; uniform vec3 mid; uniform vec3 bottom;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = h > 0.0
            ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.7))
            : mix(mid, bottom, clamp(-h*2.0,0.0,1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.frustumCulled = false;
    this.scene.add(sky);
  }

  private buildSkyline() {
    // A couple of palettes: white concrete and blue glass.
    const glass = new THREE.MeshStandardMaterial({
      color: 0x9bc3e6,
      roughness: 0.25,
      metalness: 0.1,
    });
    const concrete = new THREE.MeshStandardMaterial({
      color: 0xdfe6ec,
      roughness: 0.9,
    });

    const box = new THREE.BoxGeometry(1, 1, 1);

    const makeRing = (
      mat: THREE.Material,
      count: number,
      rMin: number,
      rMax: number,
      hMin: number,
      hMax: number,
      seedBase: number
    ) => {
      const inst = new THREE.InstancedMesh(box, mat, count);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      const p = new THREE.Vector3();
      let seed = seedBase;
      const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      for (let i = 0; i < count; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = rMin + rand() * (rMax - rMin);
        const h = hMin + rand() * (hMax - hMin);
        const w = 12 + rand() * 26;
        const d = 12 + rand() * 26;
        p.set(Math.cos(ang) * rad, h / 2 - 40, Math.sin(ang) * rad);
        s.set(w, h, d);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 0.4);
        m.compose(p, q, s);
        inst.setMatrixAt(i, m);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = false;
      this.scene.add(inst);
    };

    makeRing(glass, 90, 140, 420, 60, 240, 12345);
    makeRing(concrete, 70, 120, 360, 40, 160, 6789);
  }
}
