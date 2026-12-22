import * as THREE from 'three';
import type { FlagSpec } from '../world/Section';
import { ATMOSPHERE_GLSL, atmosphereUniforms } from './atmosphere';
import { FAR_SHADOW_GLSL, farShadowUniforms } from './SunShadows';

/** Height of a flag as a share of its length. */
const PROPORTION = 0.62;
/** Mesh cells along the fly and up the hoist: enough for every fold to look curved. */
const CELLS_ALONG = 22;
const CELLS_UP = 8;
/** Turns a flag's own +X, which runs from hoist to fly, downwind: towards (0.6, 0, -0.8). */
const WIND_YAW = Math.atan2(0.8, 0.6);
/** Metres a gust travels in a second. Flags further downwind feel it later. */
const GUST_SPEED = 14;
/** Neighbours are kept out of step by turning through this angle from one flag to the next. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Where a point of the cloth is at this moment, in flag lengths: x downwind from
 * the pole, y up, z sideways. Used for the picture and again for the shadow, so
 * the two always match.
 */
const CLOTH_GLSL = /* glsl */ `
uniform float uFlagTime;
/** Where in its ripple the flag starts, how fast it flutters, and how many seconds late gusts arrive. */
attribute vec3 aFlutter;

vec3 cloth(vec2 at) {
  float t = uFlagTime - aFlutter.z;
  // Gusts are two slow swells that never quite line up. The ripple runs on their sum over
  // time, so it quickens and slackens with them without ever skipping.
  float gust = 0.55 + 0.27 * sin(0.61 * t) + 0.18 * sin(1.43 * t + 1.7);
  float blown = 0.55 * t - 0.443 * cos(0.61 * t) - 0.126 * cos(1.43 * t + 1.7);
  float run = aFlutter.x - aFlutter.y * (3.6 * t + 8.0 * blown);

  float s = at.x;
  float size = mix(0.085, 0.140, gust);
  // Pinned at the pole, free at the fly.
  float swing = size * s * (1.4 - 0.4 * s);
  // Its weight hangs from the top corner of the hoist, so the folds slant down from there.
  float fold = 7.4 * s + 3.4 * at.y + run;
  float side = swing * (sin(fold) + 0.28 * sin(15.5 * s - 5.0 * at.y + 1.9 * run));
  side += s * 0.10 * sin(0.83 * t + aFlutter.x);

  // Cloth does not stretch: the deeper it folds, the closer the fly is drawn to the pole.
  float bend = 7.4 * size;
  float drawnIn = 0.10 * bend * bend * s * s * s + 0.92 * swing * swing * sin(2.0 * fold);
  float sag = mix(0.34, 0.12, gust) * s * (0.4 + 0.6 * s);
  return vec3(s - drawnIn, at.y - sag, side);
}
`;

const VERTEX_DECLARATIONS = /* glsl */ `
${CLOTH_GLSL}
uniform vec3 uSunDirection;
varying vec3 vWorld;
varying vec3 vSunSide;
/** Position on the cloth: hoist to fly, bottom to top, both 0 to 1. */
varying vec2 vCloth;
`;

const VERTEX_NORMAL = /* glsl */ `
vec3 clothHere = cloth(position.xy);
vec3 objectNormal = normalize(cross(
  cloth(position.xy + vec2(0.01, 0.0)) - clothHere,
  cloth(position.xy + vec2(0.0, 0.01)) - clothHere));
`;

const VERTEX_MAIN = /* glsl */ `
vec3 transformed = clothHere;
vCloth = vec2(position.x, position.y / ${PROPORTION.toFixed(2)} + 0.5);
vWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
// Whichever face the sun falls on. Shadows are looked up from there, or the cloth would shade its own back.
vSunSide = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
if (dot(vSunSide, uSunDirection) < 0.0) vSunSide = -vSunSide;
`;

const FRAGMENT_DECLARATIONS = /* glsl */ `
varying vec3 vWorld;
varying vec3 vSunSide;
varying vec2 vCloth;
${ATMOSPHERE_GLSL}

/** Soft-edged step that is always about a pixel wide. */
float edge(float x) {
  return clamp(x / max(fwidth(x), 1e-4) + 0.5, 0.0, 1.0);
}
`;

/** A hem all round, and a strip of white canvas along the pole. */
const FRAGMENT_CLOTH = /* glsl */ `
vec2 fromEdge = min(vCloth, 1.0 - vCloth) * vec2(1.0, ${PROPORTION.toFixed(2)});
float hem = 1.0 - edge(min(fromEdge.x, fromEdge.y) - 0.022);
float canvas = 1.0 - edge(vCloth.x - 0.05);
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.10 * hem), vec3(0.80), canvas);
// How much light gets through: little where the cloth is doubled, less through canvas.
float sheer = 0.95 * (1.0 - 0.45 * max(hem, canvas));
`;

/**
 * Sunlight and skylight coming through from the far side. Threads scatter it, so the glow
 * does not stop dead where a fold turns edge-on to the sun but carries on a little past it.
 */
const FRAGMENT_GLOW = /* glsl */ `
#include <lights_fragment_end>
float through = max(0.0, 0.34 - dot(geometryNormal, directLight.direction)) / 1.34;
vec3 dyed = diffuseColor.rgb * sheer * RECIPROCAL_PI;
reflectedLight.directDiffuse += dyed * directLight.color * through;
reflectedLight.indirectDiffuse += dyed * getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal) * 0.6;
`;

function createFlagMaterials(time: THREE.IUniform<number>): { cloth: THREE.Material; shadow: THREE.Material } {
  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.78, side: THREE.DoubleSide });
  cloth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, atmosphereUniforms, farShadowUniforms, { uFlagTime: time });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_DECLARATIONS}`)
      .replace('#include <beginnormal_vertex>', VERTEX_NORMAL)
      .replace('#include <begin_vertex>', VERTEX_MAIN)
      .replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace(
        'transformNormalByInverseViewMatrix( transformedNormal, viewMatrix )', 'vSunSide',
      ));
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_DECLARATIONS}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${FAR_SHADOW_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_CLOTH}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        `getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vSunSide);`,
      ))
      .replace('#include <lights_fragment_end>', FRAGMENT_GLOW)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`);
  };

  const shadow = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  shadow.onBeforeCompile = (shader) => {
    shader.uniforms.uFlagTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${CLOTH_GLSL}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = cloth(position.xy);');
  };
  return { cloth, shadow };
}

/** Cloth flags that ripple in the wind, moved entirely on the GPU and drawn in one call. */
export function createFlags(flags: readonly FlagSpec[]): { object: THREE.Object3D; update(time: number): void } {
  if (flags.length === 0) return { object: new THREE.Group(), update: () => {} };

  const time = { value: 0 };
  const materials = createFlagMaterials(time);
  const geometry = new THREE.PlaneGeometry(1, PROPORTION, CELLS_ALONG, CELLS_UP).translate(0.5, 0, 0);
  const mesh = new THREE.InstancedMesh(geometry, materials.cloth, flags.length);
  const flutter = new Float32Array(flags.length * 3);

  const placement = new THREE.Object3D();
  const color = new THREE.Color();
  flags.forEach(({ x, y, z, size, color: hex }, i) => {
    const turn = i * GOLDEN_ANGLE;
    placement.position.set(x, y, z);
    placement.rotation.y = WIND_YAW + 0.13 * Math.sin(turn * 3.1);
    placement.scale.setScalar(size);
    placement.updateMatrix();
    mesh.setMatrixAt(i, placement.matrix);
    mesh.setColorAt(i, color.setHex(hex));
    // Big flags flap more slowly.
    const pace = (1.3 / size) * (1 + 0.12 * Math.sin(turn * 1.7));
    flutter.set([turn % (Math.PI * 2), pace, (x * 0.6 - z * 0.8) / GUST_SPEED], i * 3);
  });
  geometry.setAttribute('aFlutter', new THREE.InstancedBufferAttribute(flutter, 3));

  mesh.customDepthMaterial = materials.shadow;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // The flags are spread over the whole course, so some are always in view.
  mesh.frustumCulled = false;
  return {
    object: mesh,
    update: (now) => {
      time.value = now;
    },
  };
}
