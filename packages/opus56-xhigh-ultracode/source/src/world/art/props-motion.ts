import * as THREE from 'three';
import { PALETTE } from '../../render/palette';
import { TAU } from '../../util/math';
import { WIND } from '../wind';
import { lathe } from './props-geometry';
import type { ArtContext } from './types';

/**
 * The two things on the roofs that move: fan blades and flags. Each is a single instanced mesh for
 * the whole course, filled up while the pieces are being built.
 */

/** Upper limits; the course uses less than half. Instances beyond them are left out. */
const MAX_FANS = 96;
const MAX_FLAGS = 32;

const DOWNWIND = new THREE.Vector3(WIND.x, 0, WIND.z);

class FanField {
  private readonly mesh: THREE.InstancedMesh;
  private readonly fans: { matrix: THREE.Matrix4; speed: number; phase: number }[] = [];
  private readonly spin = new THREE.Matrix4();
  private readonly pose = new THREE.Matrix4();

  constructor({ group, materials, onUpdate }: ArtContext) {
    this.mesh = new THREE.InstancedMesh(fanBlades(), materials.paint, MAX_FANS);
    this.mesh.count = 0;
    this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    freeWithGeometry(this.mesh);
    group.add(this.mesh);
    onUpdate((time) => this.update(time));
  }

  /** `matrix` maps the unit fan (radius 1, axis +Z) into the world. */
  add(matrix: THREE.Matrix4): void {
    const index = this.fans.length;
    if (index >= MAX_FANS) return;
    // Every third fan idles, so the machines do not look synchronised.
    this.fans.push({ matrix, speed: index % 3 === 1 ? 1.1 : 3.2 + (index % 4) * 0.6, phase: index * 1.7 });
    this.mesh.count = this.fans.length;
    this.mesh.setMatrixAt(index, matrix);
  }

  private update(time: number): void {
    this.fans.forEach(({ matrix, speed, phase }, i) => {
      this.spin.makeRotationZ((phase - time * speed) % TAU);
      this.mesh.setMatrixAt(i, this.pose.multiplyMatrices(matrix, this.spin));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

class FlagField {
  private readonly mesh: THREE.InstancedMesh;

  constructor({ group, materials, onUpdate }: ArtContext) {
    const cloth = new THREE.PlaneGeometry(1, 1, 18, 6).translate(0.5, -0.5, 0);
    const time = { value: 0 };
    const material = materials.own(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }));
    material.onBeforeCompile = bendCloth(time);
    // Shadows wave as well: the depth pass has to bend the cloth in the same way.
    const depth = materials.own(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));
    depth.onBeforeCompile = bendDepth(time);
    this.mesh = new THREE.InstancedMesh(cloth, material, MAX_FLAGS);
    this.mesh.customDepthMaterial = depth;
    this.mesh.count = 0;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    freeWithGeometry(this.mesh);
    group.add(this.mesh);
    onUpdate((now) => (time.value = now));
  }

  /** `hoist` is the upper corner of the cloth at the pole, in world space. */
  add(hoist: THREE.Vector3, length: number, height: number, color: number): void {
    const index = this.mesh.count;
    if (index >= MAX_FLAGS) return;
    this.mesh.count = index + 1;
    const x = DOWNWIND.clone().multiplyScalar(length);
    const y = new THREE.Vector3(0, height, 0);
    const z = new THREE.Vector3().crossVectors(DOWNWIND, new THREE.Vector3(0, 1, 0));
    this.mesh.setMatrixAt(index, new THREE.Matrix4().makeBasis(x, y, z).setPosition(hoist));
    this.mesh.setColorAt(index, new THREE.Color(color));
  }
}

/** One field per level, found again through the group all its meshes live in. */
const fanFields = new WeakMap<THREE.Group, FanField>();
const flagFields = new WeakMap<THREE.Group, FlagField>();

export function addFan(context: ArtContext, matrix: THREE.Matrix4): void {
  let field = fanFields.get(context.group);
  if (!field) fanFields.set(context.group, (field = new FanField(context)));
  field.add(matrix);
}

export function addFlag(context: ArtContext, hoist: THREE.Vector3, length: number, height: number, color: number): void {
  let field = flagFields.get(context.group);
  if (!field) flagFields.set(context.group, (field = new FlagField(context)));
  field.add(hoist, length, height, color);
}

/** The level only disposes geometries; the instance buffers go with them. */
function freeWithGeometry(mesh: THREE.InstancedMesh): void {
  mesh.geometry.addEventListener('dispose', () => mesh.dispose());
}

/** Five pitched blades and a domed hub, radius 1, facing +Z. */
function fanBlades(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const blade = new THREE.Color(PALETTE.midGray);
  const edge = new THREE.Color(PALETTE.offWhite);
  const point = (radius: number, angle: number, z: number): number[] => [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
  const radii = [0.2, 0.6, 0.95];
  for (let i = 0; i < 5; i++) {
    const start = (i / 5) * TAU;
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 3; k++) {
        // The blade sweeps back towards the tip and rises from its trailing to its leading edge.
        const corner = (ri: number, ki: number): number[] =>
          point(radii[ri], start + ri * 0.12 + ki * 0.27, -0.12 + ki * 0.075);
        const [a, b, c, d] = [corner(r, k), corner(r + 1, k), corner(r + 1, k + 1), corner(r, k + 1)];
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
        const tint = k === 2 ? edge : blade;
        for (let n = 0; n < 6; n++) colors.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const hub = lathe([[0.26, -0.1], [0.24, 0.02], [0.12, 0.1], [0, 0.12]], { segments: 12, crease: 60 })
    .rotateX(Math.PI / 2)
    .toNonIndexed();
  const hubPositions = hub.getAttribute('position');
  const dark = new THREE.Color(PALETTE.darkGray);
  for (let i = 0; i < hubPositions.count; i++) {
    positions.push(hubPositions.getX(i), hubPositions.getY(i), hubPositions.getZ(i));
    colors.push(dark.r, dark.g, dark.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Travelling wave on a unit cloth that hangs from (0, 0) and spans x 0..1, y 0..-1. It grows towards
 * the free end. Returns the offset and its two slopes, which give the exact normal for the shading.
 */
const FLAG_WAVE = /* glsl */ `
uniform float uTime;
vec3 flagWave( vec2 p, mat4 placement ) {
  float phase = placement[ 3 ].x * 0.7 + placement[ 3 ].z * 0.45;
  float k = 3.7 * length( placement[ 0 ].xyz );
  float a = p.x * k - uTime * 6.4 + p.y * 0.9 + phase;
  float b = p.x * 11.0 - uTime * 9.7 - p.y * 2.1 + phase * 2.0;
  float reach = p.x * ( 1.6 - 0.6 * p.x );
  float offset = 0.17 * sin( a ) + 0.05 * sin( b );
  return vec3(
    reach * offset,
    ( 1.6 - 1.2 * p.x ) * offset + reach * ( 0.17 * k * cos( a ) + 0.55 * cos( b ) ),
    reach * ( 0.153 * cos( a ) - 0.105 * cos( b ) )
  );
}
#include <common>`;

const FLAG_POSITION = /* glsl */ `
  // The free end sags a little.
  vec3 transformed = vec3( position.x, position.y - 0.1 * position.x * position.x, flagWave( position.xy, instanceMatrix ).x );`;

type ShaderPatch = THREE.Material['onBeforeCompile'];

function bendDepth(time: { value: number }): ShaderPatch {
  return (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', FLAG_WAVE)
      .replace('#include <begin_vertex>', FLAG_POSITION);
  };
}

/** Bends the cloth, prints the white chevrons of the route signs on it and lets light shine through. */
function bendCloth(time: { value: number }): ShaderPatch {
  return (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `${FLAG_WAVE}\nvarying vec3 vEmblem;`)
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 objectNormal = normalize( vec3( - flagWave( position.xy, instanceMatrix ).yz, 1.0 ) );',
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `${FLAG_POSITION}
  vec2 clothSize = vec2( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ) );
  // Metres from the middle of the cloth, and the half width of the print.
  vEmblem = vec3( ( position.xy - vec2( 0.5, -0.5 ) ) * clothSize, 0.3 * min( clothSize.x, clothSize.y ) );`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEmblem;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
  float across = abs( vEmblem.x );
  // Two chevrons: bands of constant height above a line that falls off to both sides.
  float rise = ( vEmblem.y + across * 0.55 ) / vEmblem.z - 0.28;
  float band = max( abs( abs( rise ) - 0.42 ) - 0.2, across / vEmblem.z - 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93 ), 1.0 - smoothstep( 0.0, max( fwidth( band ), 1e-4 ), band ) );`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.17;',
      );
  };
}
