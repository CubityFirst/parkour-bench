import * as THREE from 'three';
import { COLOR } from '../world/palette';
import type { SignSpec } from '../world/Section';
import { ATMOSPHERE_GLSL, atmosphereUniforms } from './atmosphere';
import { ARTWORK, type Artwork, type ArtName } from './signs/artwork';
import { BLANK_POINT, printSheet, sheetPoint } from './signs/sheet';
import { FAR_SHADOW_GLSL, farShadowUniforms } from './SunShadows';

/**
 * Advertising artwork for invented companies, by name, with the width-to-height
 * ratio each was designed for. Any `SignSpec.art` must be one of these or one of
 * the course's own boards ("halyard", "finish").
 */
export const BILLBOARD_ART = {
  orbital: 7 / 3,
  lumenor: 7 / 3,
  nordvik: 7 / 3,
  pallas: 7 / 3,
  solvane: 7 / 3,
  tidewater: 7 / 3,
  kestrel: 1 / 2,
  atelier: 1 / 2,
  meridian: 1 / 2,
} as const;

/** Thickness of a board, in metres. */
const DEPTH = 0.07;
/** Metal edging: how wide it is and how far it stands in front of the print. */
const FRAME_WIDTH = 0.045;
const FRAME_LIP = 0.02;
/** Rails across the back, which carry the board on whatever holds it up. */
const RAIL_HEIGHT = 0.1;
const RAIL_DEPTH = 0.2;

/** Merges all boards into one geometry. */
class BoardGeometry {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  private readonly color: number[] = [];
  private readonly print: number[] = [];
  private readonly index: number[] = [];
  private readonly tint = new THREE.Color();

  add(sign: SignSpec): void {
    const art = findArt(sign);
    const { edge }: Artwork = ARTWORK[art];
    const { width, height } = sign;
    const [w, h] = [width / 2, height / 2];
    this.face(sign, [-w, h, 0], [-w, -h, 0], [w, -h, 0], [w, h, 0], 0xffffff, art);
    this.box(sign, [-w, w], [-h, h], [-DEPTH, 0], edge ? new THREE.Color(edge).getHex() : COLOR.steel, false);
    if (!edge) {
      const [outerW, outerH] = [w + FRAME_WIDTH, h + FRAME_WIDTH];
      for (const side of [-1, 1]) {
        this.box(sign, [-outerW, outerW], side < 0 ? [-outerH, -h] : [h, outerH], [-DEPTH, FRAME_LIP], COLOR.chalk);
        this.box(sign, side < 0 ? [-outerW, -w] : [w, outerW], [-h, h], [-DEPTH, FRAME_LIP], COLOR.chalk);
      }
    }
    const rails = Math.max(2, Math.round(height / 1.4));
    for (let i = 0; i < rails; i++) {
      const at = height * ((i + 0.5) / rails - 0.5);
      this.box(sign, [-w + 0.12, w - 0.12], [at - RAIL_HEIGHT / 2, at + RAIL_HEIGHT / 2], [-DEPTH - RAIL_DEPTH, -DEPTH], COLOR.mist);
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    geometry.setAttribute('aPrint', new THREE.Float32BufferAttribute(this.print, 4));
    geometry.setIndex(this.index);
    return geometry;
  }

  /** A painted block in a sign's own axes. `front` says whether to draw the side facing the viewer. */
  private box(sign: SignSpec, across: Range, up: Range, out: Range, color: number, front = true): void {
    const [l, r] = across;
    const [b, t] = up;
    const [far, near] = out;
    if (front) this.face(sign, [l, t, near], [l, b, near], [r, b, near], [r, t, near], color);
    this.face(sign, [r, t, far], [r, b, far], [l, b, far], [l, t, far], color);
    this.face(sign, [l, t, far], [l, b, far], [l, b, near], [l, t, near], color);
    this.face(sign, [r, t, near], [r, b, near], [r, b, far], [r, t, far], color);
    this.face(sign, [l, t, far], [l, t, near], [r, t, near], [r, t, far], color);
    this.face(sign, [l, b, near], [l, b, far], [r, b, far], [r, b, near], color);
  }

  /**
   * A flat face. Corners are given as metres to the viewer's right, up, and out
   * towards the viewer, starting top left and going down first.
   */
  private face(sign: SignSpec, a: Corner, b: Corner, c: Corner, d: Corner, color: number, art?: ArtName): void {
    const base = this.position.length / 3;
    const cos = Math.cos(sign.yaw);
    const sin = Math.sin(sign.yaw);
    const corners = [a, b, c, d];
    for (const [right, up, out] of corners) {
      this.position.push(sign.x - cos * right - sin * out, sign.y + up, sign.z + sin * right - cos * out);
    }
    // Both edges leave the corner b, so their cross product points out of the face.
    const [ux, uy, uz] = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const [vx, vy, vz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const across = uy * vz - uz * vy;
    const up = uz * vx - ux * vz;
    const out = ux * vy - uy * vx;
    const length = Math.hypot(across, up, out);
    this.tint.setHex(color);
    const points = art ? corners.map(([right, height]) => printedAt(sign, art, right, height)) : corners.map(() => BLANK_POINT);
    const us = points.map(([u]) => u);
    const vs = points.map(([, v]) => v);
    for (const [u, v] of points) {
      this.normal.push((-cos * across - sin * out) / length, up / length, (sin * across - cos * out) / length);
      this.uv.push(u, v);
      this.color.push(this.tint.r, this.tint.g, this.tint.b);
      this.print.push(Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs));
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

type Corner = readonly [right: number, up: number, out: number];
type Range = readonly [number, number];

/** Texture coordinates of a point on a sign. Art of another shape is cropped to fit, never stretched. */
function printedAt(sign: SignSpec, art: ArtName, right: number, up: number): readonly [number, number] {
  const { width, height }: Artwork = ARTWORK[art];
  const scale = Math.min(width / sign.width, height / sign.height);
  return sheetPoint(art, width / 2 + right * scale, height / 2 - up * scale);
}

/** The artwork a sign asks for. If there is none of that name, an advert of about the right shape. */
function findArt({ art, width, height }: SignSpec): ArtName {
  if (Object.hasOwn(ARTWORK, art)) return art as ArtName;
  const names = Object.keys(BILLBOARD_ART) as (keyof typeof BILLBOARD_ART)[];
  const fitting = names.filter((name) => BILLBOARD_ART[name] > 1 === width > height);
  const pick = [...art].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return fitting[pick % fitting.length]!;
}

const VERTEX_DECLARATIONS = /* glsl */ `
attribute vec4 aPrint;
varying vec3 vWorld;
flat varying vec3 vFaceNormal;
/** Corners of the part of the sheet this face may show. */
flat varying vec4 vPrint;
`;

const VERTEX_MAIN = /* glsl */ `
vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vFaceNormal = normal;
vPrint = aPrint;
`;

const FRAGMENT_DECLARATIONS = /* glsl */ `
varying vec3 vWorld;
flat varying vec3 vFaceNormal;
flat varying vec4 vPrint;
${ATMOSPHERE_GLSL}
`;

/** Stops half a pixel short of the edge of the print, or distant signs would pick up their neighbours on the sheet. */
const FRAGMENT_PRINT = /* glsl */ `
vec2 alongX = dFdx(vMapUv);
vec2 alongY = dFdy(vMapUv);
vec2 halfPixel = min(0.5 * max(abs(alongX), abs(alongY)), 0.5 * (vPrint.zw - vPrint.xy));
diffuseColor *= textureGrad(map, clamp(vMapUv, vPrint.xy + halfPixel, vPrint.zw - halfPixel), alongX, alongY);
`;

/** Painted boards: lit, shaded and hazed exactly like the buildings around them. */
function createSignMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map: printSheet(), vertexColors: true, roughness: 0.62, shadowSide: THREE.FrontSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, atmosphereUniforms, farShadowUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_DECLARATIONS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_DECLARATIONS}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${FAR_SHADOW_GLSL}`)
      .replace('#include <map_fragment>', FRAGMENT_PRINT)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        `getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vFaceNormal);`,
      ))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Little sky reaches the bottom of a street.
        reflectedLight.indirectDiffuse *= mix(0.30, 1.0, smoothstep(-94.0, -6.0, vWorld.y));`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`);
  };
  return material;
}

/** Printed boards. All artwork shares one texture, so every sign in the city is a single draw call. */
export function createSigns(signs: readonly SignSpec[]): THREE.Object3D {
  if (signs.length === 0) return new THREE.Group();
  const boards = new BoardGeometry();
  for (const sign of signs) boards.add(sign);
  const mesh = new THREE.Mesh(boards.build(), createSignMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
