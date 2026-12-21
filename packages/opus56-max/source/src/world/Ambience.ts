import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color as ThreeColor,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type IUniform,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../core/math.ts';
import { SKY_GLSL } from './atmosphere.ts';
import type { CityData } from './CityGenerator.ts';
import { STREET, type FlagSpec } from './LevelKit.ts';

/** Cars drive back and forth across this many metres of street. */
const TRAFFIC_LENGTH = 920;
const PUFFS_PER_VENT = 9;

type Time = IUniform<number>;

/**
 * Adds code to a material's vertex shader before positions are transformed.
 * `sheer` is how much sunlight on the far side of a surface shines through.
 */
function animate(material: Material, key: string, time: Time, declarations: string, code: string, sheer = 0): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms['time'] = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float time;\n${declarations}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${code}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = moved;');
    if (sheer === 0) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      /* glsl */ `#include <lights_fragment_end>
      {
        DirectionalLight sun = directionalLights[ 0 ];
        float behind = max(-dot(normal, sun.direction), 0.0);
        reflectedLight.directDiffuse += behind * sun.color * BRDF_Lambert(diffuseColor.rgb) * ${sheer.toFixed(2)};
      }`,
    );
  };
  material.customProgramCacheKey = () => key;
}

function createFlags(flags: readonly FlagSpec[], time: Time): InstancedMesh {
  const geometry = new PlaneGeometry(1, 1, 12, 4).translate(0.5, -0.5, 0);
  const material = new MeshLambertMaterial({ side: DoubleSide });
  animate(
    material,
    'flag',
    time,
    'attribute float phase;',
    /* glsl */ `
      // Ripples travel away from the pole and grow towards the free end.
      float along = position.x;
      float ripple = along * 7.5 - time * 7.0 + phase + position.y * 1.4;
      float swing = 0.16 * along;
      vec3 moved = position;
      moved.z += sin(ripple) * swing + sin(ripple * 0.47 + phase) * swing * 0.8;
      moved.y -= along * along * (0.16 + 0.05 * sin(time * 1.3 + phase));
      moved.x *= 0.95;
      float slope = cos(ripple) * 7.5 * swing + sin(ripple) * 0.16;
      objectNormal = normalize(vec3(-slope, 0.0, 1.0));
    `,
    0.6,
  );
  const mesh = new InstancedMesh(geometry, material, flags.length);
  const matrix = new Matrix4();
  const color = new ThreeColor();
  const phase = new Float32Array(flags.length);
  flags.forEach((flag, i) => {
    // The wind blows from the west and shifts a little from roof to roof.
    const yaw = 0.35 + 0.5 * Math.sin(flag.x * 0.13 + flag.z * 0.07);
    matrix.makeRotationY(yaw).scale(new Vector3(flag.width, flag.height, flag.width)).setPosition(flag.x, flag.y, flag.z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(flag.color));
    phase[i] = (i * 2.399) % 6.283;
  });
  geometry.setAttribute('phase', new InstancedBufferAttribute(phase, 1));
  mesh.name = 'flags';
  mesh.frustumCulled = false;
  return mesh;
}

/** A saloon car in three boxes, enough for something seen from forty floors up. */
function carGeometry(): BufferGeometry {
  const paintAll = (geometry: BufferGeometry, shade: number): BufferGeometry => {
    const count = geometry.getAttribute('position').count;
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(shade), 3));
    return geometry;
  };
  return mergeGeometries([
    paintAll(new BoxGeometry(1.9, 0.75, 4.5).translate(0, 0.72, 0), 1),
    paintAll(new BoxGeometry(1.66, 0.5, 2.5).translate(0, 1.32, -0.2), 0.16),
    paintAll(new BoxGeometry(1.5, 0.08, 1.7).translate(0, 1.6, -0.2), 1),
  ]);
}

function createTraffic(cars: CityData['cars'], time: Time): InstancedMesh {
  const geometry = carGeometry();
  const material = new MeshLambertMaterial({ vertexColors: true });
  animate(
    material,
    'traffic',
    time,
    'attribute vec2 journey;',
    /* glsl */ `
      vec3 moved = position;
      float length_ = ${TRAFFIC_LENGTH.toFixed(1)};
      moved.z += mod(journey.x + journey.y * time, length_) - 0.5 * length_;
    `,
  );
  const mesh = new InstancedMesh(geometry, material, cars.length);
  const matrix = new Matrix4();
  const color = new ThreeColor();
  const journey = new Float32Array(cars.length * 2);
  cars.forEach((car, i) => {
    // Each car drives along its own local Z, so turn that along the street.
    const forwards = car.speed > 0;
    const heading = car.alongX ? Math.PI / 2 : 0;
    matrix.makeRotationY(forwards ? heading : heading + Math.PI);
    matrix.setPosition(car.alongX ? 30 : car.x, STREET, car.alongX ? car.z : -200);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(car.color));
    journey[i * 2] = (car.alongX ? car.x : car.z) + TRAFFIC_LENGTH;
    journey[i * 2 + 1] = Math.abs(car.speed);
  });
  geometry.setAttribute('journey', new InstancedBufferAttribute(journey, 2));
  mesh.name = 'traffic';
  mesh.frustumCulled = false;
  return mesh;
}

/** Quads that share one instanced draw call; `attributes` are per quad. */
function instancedQuads(count: number, attributes: Record<string, [Float32Array, number]>): InstancedBufferGeometry {
  const plane = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  for (const [name, [data, size]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
  }
  geometry.instanceCount = count;
  return geometry;
}

function createSteam(vents: readonly Vector3[], time: Time): Mesh {
  const count = vents.length * PUFFS_PER_VENT;
  const origin = new Float32Array(count * 4);
  vents.forEach((vent, v) => {
    for (let p = 0; p < PUFFS_PER_VENT; p++) {
      origin.set([vent.x, vent.y, vent.z, v * 0.37 + p / PUFFS_PER_VENT], (v * PUFFS_PER_VENT + p) * 4);
    }
  });
  const uniforms = UniformsUtils.merge([UniformsLib.fog]);
  uniforms['time'] = time;
  const mesh = new Mesh(
    instancedQuads(count, { origin: [origin, 4] }),
    new ShaderMaterial({
      uniforms,
      fog: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
        uniform float time;
        attribute vec4 origin;
        varying vec2 vAt;
        varying float vAge;
        varying float vSeed;
        void main() {
          float cycle = time * 0.16 + origin.w;
          vAge = fract(cycle);
          vSeed = fract(origin.w * 7.31) + floor(cycle) * 0.37;
          float turn = vSeed * 6.283 + vAge * 1.2;
          float size = mix(0.28, 1.75, sqrt(vAge));
          vec3 at = origin.xyz;
          at.y += vAge * 5.2;
          at.xz += vec2(2.6, -0.7) * vAge * vAge + vec2(sin(cycle * 9.0 + origin.w), cos(cycle * 7.0)) * 0.22 * vAge;
          vec2 corner = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * size;
          vAt = position.xy;
          vec4 seen = viewMatrix * vec4(at, 1.0);
          seen.xy += corner;
          gl_Position = projectionMatrix * seen;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vAge;
        varying float vSeed;
        void main() {
          float r = length(vAt);
          float wisps = sin(vAt.x * 4.1 + vSeed * 17.0) * sin(vAt.y * 3.7 - vSeed * 11.0) * 0.32;
          float body = 1.0 - smoothstep(0.1, 1.0, r + wisps * r);
          float alpha = body * smoothstep(0.0, 0.12, vAge) * pow(1.0 - vAge, 1.6) * 0.34;
          if (alpha < 0.003) discard;
          gl_FragColor = vec4(vec3(0.96, 1.0, 1.05), alpha);
        }
      `,
    }),
  );
  mesh.name = 'steam';
  mesh.frustumCulled = false;
  mesh.renderOrder = 120;
  return mesh;
}

/** A few loose flocks of gulls, circling above the harbour side of the course. */
function createGulls(time: Time): Mesh {
  const random = createRandom(516);
  const flocks = [
    { x: -40, y: 26, z: -150, radius: 46, birds: 9 },
    { x: 150, y: 34, z: -300, radius: 58, birds: 8 },
    { x: -120, y: 4, z: -330, radius: 52, birds: 10 },
  ];
  const count = flocks.reduce((sum, flock) => sum + flock.birds, 0);
  const orbit = new Float32Array(count * 4);
  const traits = new Float32Array(count * 4);
  let i = 0;
  for (const flock of flocks) {
    const start = random() * Math.PI * 2;
    for (let b = 0; b < flock.birds; b++, i++) {
      orbit.set([flock.x, flock.y + (random() - 0.5) * 9, flock.z, flock.radius + (random() - 0.5) * 16], i * 4);
      traits.set([start + (random() - 0.5) * 1.1, 0.13 + random() * 0.03, random() * 6.283, 0.55 + random() * 0.15], i * 4);
    }
  }
  const uniforms = UniformsUtils.merge([UniformsLib.fog]);
  uniforms['time'] = time;
  const wing = new BufferGeometry();
  // Two wings, each an inner and an outer panel. x = span, y = chord.
  wing.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([0, 0.2, 0, 0, -0.18, 0, 0.5, 0.24, 0, 0.5, -0.06, 0, 1, -0.02, 0, 0, 0.2, 0, 0, -0.18, 0, -0.5, 0.24, 0, -0.5, -0.06, 0, -1, -0.02, 0]),
      3,
    ),
  );
  wing.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 5, 7, 6, 7, 8, 6, 7, 9, 8]);
  const geometry = new InstancedBufferGeometry();
  geometry.index = wing.index;
  geometry.setAttribute('position', wing.getAttribute('position'));
  geometry.setAttribute('orbit', new InstancedBufferAttribute(orbit, 4));
  geometry.setAttribute('traits', new InstancedBufferAttribute(traits, 4));
  geometry.instanceCount = count;
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      fog: true,
      side: DoubleSide,
      toneMapped: false,
      vertexShader: /* glsl */ `
        uniform float time;
        attribute vec4 orbit;
        attribute vec4 traits;
        varying vec3 vEyeOffset;
        varying float vTip;
        void main() {
          float angle = traits.x + time * traits.y;
          // Beat for a while, then glide for a while.
          float beating = smoothstep(-0.2, 0.5, sin(time * 0.6 + traits.z));
          float beat = sin(time * 9.0 + traits.z * 3.0) * beating;
          float span = position.x * traits.w;
          float lift = abs(span) * (0.22 + 0.75 * beat) - span * span * 0.5;
          vec3 outward = vec3(cos(angle), 0.0, sin(angle));
          vec3 ahead = vec3(-outward.z, 0.0, outward.x);
          vec3 up = normalize(vec3(-outward.x * 0.45, 1.0, -outward.z * 0.45));
          vec3 world = orbit.xyz + outward * orbit.w + ahead * position.y * traits.w * 1.5 + cross(up, ahead) * span + up * lift;
          world.y += sin(time * 0.5 + traits.z) * 1.6;
          vTip = abs(position.x);
          vEyeOffset = world - cameraPosition;
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vEyeOffset;
        varying float vTip;
        ${SKY_GLSL}
        void main() {
          vec3 feathers = mix(vec3(0.92, 0.96, 1.0), vec3(0.12, 0.16, 0.22), smoothstep(0.72, 0.8, vTip));
          float away = length(vEyeOffset);
          vec3 haze = hazeColor(vEyeOffset / away, cameraPosition.y + vEyeOffset.y);
          gl_FragColor = vec4(mix(feathers, haze, hazeAmount(away, cameraPosition.y + vEyeOffset.y)), 1.0);
        }
      `,
    }),
  );
  mesh.name = 'gulls';
  mesh.frustumCulled = false;
  return mesh;
}

/** Everything in the city that moves on its own. All of it runs on the GPU. */
export class Ambience {
  readonly group = new Group();
  private readonly time: Time = { value: 0 };

  constructor(flags: readonly FlagSpec[], vents: readonly Vector3[], cars: CityData['cars']) {
    this.group.name = 'ambience';
    this.group.add(createFlags(flags, this.time));
    this.group.add(createTraffic(cars, this.time));
    this.group.add(createSteam(vents, this.time));
    this.group.add(createGulls(this.time));
  }

  update(time: number): void {
    this.time.value = time;
  }
}
