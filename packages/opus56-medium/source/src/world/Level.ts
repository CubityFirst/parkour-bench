import * as THREE from 'three';
import { buildCity } from './CityGenerator.ts';
import { CollisionWorld } from './CollisionWorld.ts';
import { Course, PAINT, YAW_OF } from './Course.ts';
import type { Sign } from './Course.ts';
import { createArchitectureMaterial, createContactShadeMaterial } from './Materials.ts';
import { buildPieceMeshes } from './PieceMeshes.ts';
import { createSky, HAZE, SUN_DIRECTION } from './Sky.ts';

const SHADOW_RANGE = 46;
const SHADOW_SIZE = 2048;

/** Billboards on neighbouring rooftops, all for invented companies. */
const BILLBOARDS: Sign[] = [
  { x: -34, y: 5, z: -70, w: 16, h: 7, ry: 0.5, text: 'NORRA AIR', bg: '#f47a12', fg: '#ffffff' },
  { x: 40, y: 6, z: -84, w: 18, h: 7, ry: -0.5, text: 'HALDEN', bg: '#1f63c9', fg: '#ffffff' },
  { x: 90, y: 6, z: -152, w: 16, h: 7, ry: 0, text: 'MIRO + SON', bg: '#ffffff', fg: '#f47a12' },
  { x: 160, y: 7, z: -196, w: 18, h: 8, ry: -0.8, text: 'OKTAV', bg: '#1f63c9', fg: '#ffffff' },
  { x: 82, y: 2, z: -268, w: 18, h: 7, ry: 0.6, text: 'TIDEWATER', bg: '#f47a12', fg: '#ffffff' },
  { x: 40, y: 2, z: -402, w: 18, h: 7, ry: 0.15, text: 'LUNDE GLASS', bg: '#1f63c9', fg: '#ffffff' },
];

/** Owns everything visible in the world plus its collision data. */
export class Level {
  readonly course = new Course();
  readonly collision = new CollisionWorld(this.course.colliders);
  readonly scene = new THREE.Scene();
  private readonly sun = new THREE.DirectionalLight(0xffedd2, 4.1);
  private readonly time = { value: 0 };

  constructor(renderer: THREE.WebGLRenderer) {
    const { scene, course } = this;
    createSky(renderer, scene);
    scene.environmentIntensity = 0.55;
    scene.fog = new THREE.FogExp2(HAZE.getHex(), 0.0021);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -SHADOW_RANGE;
    cam.right = cam.top = SHADOW_RANGE;
    cam.near = 1;
    cam.far = 220;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.09;
    this.sun.shadow.radius = 2.5;
    scene.add(this.sun, this.sun.target);
    scene.add(new THREE.HemisphereLight(0xe6f0fa, 0xa9b8c6, 0.5));

    const architecture = createArchitectureMaterial();
    scene.add(buildCity(course, architecture));
    scene.add(...buildPieceMeshes(course.pieces, architecture, true));
    this.addContactShade();
    this.addRamps();
    this.addCables();
    this.addFlags();
    for (const sign of [...course.signs, ...BILLBOARDS]) this.addSign(sign, BILLBOARDS.includes(sign));

    scene.traverse((o) => {
      if (o.name === 'moving') return;
      o.updateMatrix();
      o.matrixAutoUpdate = o === this.sun || o === this.sun.target;
    });
  }

  /** Keep the shadow window centred near the viewer, locked to whole texels. */
  update(focus: THREE.Vector3, elapsed: number): void {
    this.time.value = elapsed;
    const texel = (SHADOW_RANGE * 2) / SHADOW_SIZE;
    const right = _right.crossVectors(UP, SUN_DIRECTION).normalize();
    const up = _up.crossVectors(SUN_DIRECTION, right);
    const a = Math.round(focus.dot(right) / texel) * texel;
    const b = Math.round(focus.dot(up) / texel) * texel;
    const c = focus.dot(SUN_DIRECTION);
    this.sun.target.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(SUN_DIRECTION, c);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN_DIRECTION, 100);
  }

  private addContactShade(): void {
    const list = this.course.pieces.filter((p) => p.on);
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const bounds = new Float32Array(list.length * 4);
    const mesh = new THREE.InstancedMesh(geometry, createContactShadeMaterial(), list.length);
    const m = new THREE.Matrix4();
    const reach = 1.1;
    list.forEach((p, i) => {
      const r = p.on!;
      const x0 = Math.max(r.x0, p.x - p.sx / 2 - reach), x1 = Math.min(r.x1, p.x + p.sx / 2 + reach);
      const z0 = Math.max(r.z0, p.z - p.sz / 2 - reach), z1 = Math.min(r.z1, p.z + p.sz / 2 + reach);
      m.makeScale(x1 - x0, 1, z1 - z0).setPosition((x0 + x1) / 2, r.y + 0.006, (z0 + z1) / 2);
      mesh.setMatrixAt(i, m);
      bounds.set([p.x, p.z, p.sx / 2, p.sz / 2], i * 4);
    });
    geometry.setAttribute('aBounds', new THREE.InstancedBufferAttribute(bounds, 4));
    mesh.renderOrder = 1;
    this.scene.add(mesh);
  }

  private addRamps(): void {
    const material = new THREE.MeshStandardMaterial({ color: PAINT.red, roughness: 0.5, emissive: PAINT.red, emissiveIntensity: 0.2 });
    for (const r of this.course.ramps) {
      // Wedge pointing north, turned to face its heading.
      const profile = new THREE.Shape([
        new THREE.Vector2(0, 0), new THREE.Vector2(r.length, 0),
        new THREE.Vector2(r.length, r.height), new THREE.Vector2(0, 0.03),
      ]);
      const geometry = new THREE.ExtrudeGeometry(profile, { depth: r.width, bevelEnabled: false });
      geometry.translate(0, 0, -r.width / 2).rotateY(Math.PI / 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(r.x, r.y, r.z);
      mesh.rotation.y = YAW_OF[r.dir];
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  private addCables(): void {
    const material = new THREE.MeshStandardMaterial({ color: PAINT.red, roughness: 0.4, emissive: PAINT.red, emissiveIntensity: 0.35 });
    for (const { a, b } of this.course.lines) {
      const curve = new THREE.LineCurve3(a, b);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.035, 8), material);
      mesh.castShadow = true;
      this.scene.add(mesh);
    }
  }

  private addFlags(): void {
    const geometry = new THREE.PlaneGeometry(1.7, 1.05, 10, 3).translate(0.87, 0, 0);
    const material = new THREE.MeshStandardMaterial({ color: PAINT.orange, side: THREE.DoubleSide, roughness: 0.8, emissive: PAINT.orange, emissiveIntensity: 0.25 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
          float ph = instanceMatrix[3].x + instanceMatrix[3].z;
          transformed.z += sin(position.x * 4.0 - uTime * 7.0 + ph) * 0.16 * position.x;
          transformed.y += sin(position.x * 2.5 - uTime * 5.0 + ph) * 0.06 * position.x - position.x * 0.07;`);
    };
    const flags = this.course.flags;
    const mesh = new THREE.InstancedMesh(geometry, material, flags.length);
    const m = new THREE.Matrix4();
    flags.forEach((f, i) => mesh.setMatrixAt(i, m.makeRotationY(0.5).setPosition(f.x, f.y, f.z)));
    this.scene.add(mesh);
  }

  private addSign(s: Sign, standing: boolean): void {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round((1024 * s.h) / s.w);
    const g = canvas.getContext('2d')!;
    g.fillStyle = s.bg;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = s.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = canvas.height * (standing ? 0.42 : 0.8);
    const font = (): string => `700 ${size}px Bahnschrift, "Arial Narrow", Arial, sans-serif`;
    g.font = font();
    size *= Math.min(1, (canvas.width * 0.84) / g.measureText(s.text).width);
    g.font = font();
    g.fillText(s.text, canvas.width / 2, canvas.height * (standing ? 0.44 : 0.54));
    if (standing) g.fillRect(canvas.width * 0.08, canvas.height * 0.8, canvas.width * 0.84, canvas.height * 0.035);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 }));
    face.position.set(s.x, s.y, s.z);
    face.rotation.y = s.ry;
    this.scene.add(face);
    if (!standing) return;
    // A frame and long posts carry it down to whatever roof lies below.
    const frame = new THREE.MeshStandardMaterial({ color: PAINT.grey, roughness: 0.7 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.4, s.h + 0.4, 0.4), frame);
    back.position.z = -0.25;
    face.add(back);
    for (const side of [-0.35, 0.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 110, 0.5), frame);
      post.position.set(s.w * side, -s.h / 2 - 55, -0.4);
      face.add(post);
    }
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
