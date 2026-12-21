/**
 * Procedural materials. Surface detail is computed from world position in small
 * shader patches, so scale stays consistent across differently sized boxes.
 * Nothing here touches the DOM at import time.
 */
import * as THREE from 'three';

export const VERMILION = new THREE.Color(0xf0300f);

/** Common GLSL for the fragment side of every patched material. */
const FRAG_COMMON = /* glsl */ `
varying vec3 vWPos;
varying vec3 vWNormal;
varying float vStyle;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
// Anti-aliased repeating band covering [lo, hi] of each unit of x. Fades to its
// average coverage when it gets smaller than a pixel, which avoids shimmer.
float band(float x, float lo, float hi) {
  float w = max(fwidth(x), 1e-5);
  float f = fract(x);
  float v = smoothstep(lo - w, lo + w, f) - smoothstep(hi - w, hi + w, f);
  return mix(v, hi - lo, clamp(w * 2.0 - 0.3, 0.0, 1.0));
}
`;

interface Patch {
  /** Modifies diffuseColor; may set gGloss (0..1 = how glass-like). */
  color: string;
  roughness?: string;
  metalness?: string;
  emissive?: string;
}

function patch(material: THREE.MeshStandardMaterial, key: string, p: Patch): void {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float fstyle;\nvarying vec3 vWPos;\nvarying vec3 vWNormal;\nvarying float vStyle;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWPos = (modelMatrix * wp).xyz;
        vWNormal = normalize(mat3(modelMatrix) * normal);
        vStyle = fstyle;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat gGloss = 0.0;\n${p.color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${p.roughness ?? ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${p.metalness ?? ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${p.emissive ?? ''}`);
  };
  material.customProgramCacheKey = () => `vermilion-${key}`;
}

/** Office facade with window bands. fstyle 0 = ribbon windows, 1 = punched, 2 = fins. */
export function createFacadeMaterial(vertexColors = true): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.82, metalness: 0 });
  patch(m, 'facade', {
    color: /* glsl */ `
      if (abs(vWNormal.y) < 0.5) {
        float u = abs(vWNormal.x) > 0.5 ? vWPos.z : vWPos.x;
        float fy = vWPos.y / 3.2;
        float win;
        if (vStyle < 0.5) win = band(fy, 0.28, 0.74) * (1.0 - 0.8 * band(u / 1.6, 0.0, 0.07));
        else if (vStyle < 1.5) win = band(fy, 0.25, 0.72) * band(u / 2.2, 0.2, 0.82);
        else win = band(fy, 0.08, 0.92) * band(u / 1.3, 0.3, 1.0);
        float lit = hash21(floor(vec2(u / 1.6, fy)));
        float detail = 1.0 - clamp(fwidth(fy) * 1.5, 0.0, 1.0);
        vec3 glass = mix(vec3(0.022, 0.07, 0.16), vec3(0.09, 0.22, 0.42), 0.35 + (lit - 0.5) * detail);
        // sill shadow line under each window band
        diffuseColor.rgb *= 1.0 - 0.3 * band(fy, 0.22, 0.28);
        diffuseColor.rgb = mix(diffuseColor.rgb, glass, win);
        gGloss = win;
      }
    `,
    roughness: 'roughnessFactor = mix(roughnessFactor, 0.12, gGloss);',
    metalness: 'metalnessFactor = mix(metalnessFactor, 0.45, gGloss);',
  });
  return m;
}

/** Blue curtain wall with a cheap analytic sky reflection. */
export function createGlassMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.7 });
  patch(m, 'glass', {
    color: /* glsl */ `
      float gu = abs(vWNormal.x) > 0.5 ? vWPos.z : vWPos.x;
      float gy = vWPos.y / 3.5;
      float frame = max(band(gu / 1.5, 0.0, 0.05), band(gy, 0.0, 0.05));
      float spandrel = band(gy, 0.05, 0.22);
      diffuseColor.rgb *= 0.85 + 0.3 * hash21(floor(vec2(gu / 1.5, gy))) * (1.0 - clamp(fwidth(gy), 0.0, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, spandrel);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.75), frame);
      gGloss = 1.0 - frame;
    `,
    roughness: 'roughnessFactor = mix(0.6, roughnessFactor, gGloss);',
    emissive: /* glsl */ `
      {
        vec3 view = normalize(vWPos - cameraPosition);
        vec3 r = reflect(view, normalize(vWNormal));
        vec3 sky = mix(vec3(0.55, 0.72, 0.9), vec3(0.05, 0.22, 0.6), clamp(r.y * 2.0, 0.0, 1.0));
        if (r.y < 0.0) sky = mix(vec3(0.55, 0.72, 0.9), vec3(0.03, 0.08, 0.17), clamp(-r.y * 3.0, 0.0, 1.0));
        float cloud = smoothstep(0.55, 0.8, vnoise(r.xz * 5.0 + r.y * 9.0));
        sky = mix(sky, vec3(0.85), cloud * 0.6 * step(0.0, r.y));
        float fres = 0.22 + 0.6 * pow(1.0 - abs(dot(view, normalize(vWNormal))), 3.0);
        totalEmissiveRadiance += sky * fres * gGloss;
      }
    `,
  });
  return m;
}

/** Off-white roof membrane with panel seams and faint grime. */
export function createRoofMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  patch(m, 'roof', {
    color: /* glsl */ `
      vec2 q = vWPos.xz;
      float seam = max(band(q.x / 3.0, 0.0, 0.014), band(q.y / 4.5, 0.0, 0.01));
      // broad, hard-edged patches of older membrane break up the flat white
      float patchTone = step(0.72, hash21(floor(q / vec2(6.0, 9.0) + 3.7)));
      diffuseColor.rgb *= 1.0 - 0.075 * patchTone;
      float mottled = vnoise(q * 0.35) * 0.6 + vnoise(q * 2.3) * 0.3 + vnoise(q * 11.0) * 0.1;
      diffuseColor.rgb *= 0.9 + 0.18 * mottled;
      diffuseColor.rgb *= 0.95 + 0.07 * hash21(floor(q / vec2(3.0, 4.5)));
      diffuseColor.rgb *= 1.0 - 0.28 * seam;
    `,
  });
  return m;
}

/** Painted render / concrete with very subtle noise. */
export function createPaintMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  patch(m, 'paint', {
    color: /* glsl */ `
      vec2 q = abs(vWNormal.y) > 0.5 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y);
      diffuseColor.rgb *= 0.95 + 0.07 * vnoise(q * 1.7) + 0.03 * vnoise(q * 9.0);
    `,
  });
  return m;
}

export interface LevelMaterials {
  facade: THREE.Material;
  glass: THREE.Material;
  roof: THREE.Material;
  paint: THREE.Material;
  red: THREE.Material;
  metal: THREE.Material;
  dark: THREE.Material;
  /** Flat floor markings. */
  decal: THREE.Material;
  /** Thin lines that must not cast shadows. */
  wire: THREE.Material;
  flag: THREE.Material;
  glow: THREE.Material;
  beam: THREE.Material;
}

export function createLevelMaterials(time: { value: number }): LevelMaterials {
  // Not tone mapped so the guidance colour stays saturated in full sun.
  // The self-light keeps shaded faces vermilion instead of maroon.
  const red = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, toneMapped: false });
  red.color.setScalar(0.66);
  red.emissive.copy(VERMILION).multiplyScalar(0.42);

  const flag = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, toneMapped: false,
  });
  flag.emissive.setRGB(0.06, 0.015, 0);
  flag.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float wave;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ph = wave * 6.0 - uTime * 7.0 + position.x * 0.7 + position.z * 0.5;
        transformed.z += sin(ph) * 0.17 * wave;
        transformed.y += sin(ph * 0.6 + 1.3) * 0.06 * wave - 0.1 * wave * wave;`,
      );
  };
  flag.customProgramCacheKey = () => 'vermilion-flag';

  return {
    facade: createFacadeMaterial(),
    glass: createGlassMaterial(),
    roof: createRoofMaterial(),
    paint: createPaintMaterial(),
    red,
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.65 }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }),
    decal: new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.8, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }),
    wire: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }),
    flag,
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    beam: new THREE.MeshBasicMaterial({
      color: 0xff4020, transparent: true, opacity: 0.22, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    }),
  };
}

const PALETTES = {
  orange: { bg: '#f08a1d', accent: '#ffb347', text: '#ffffff' },
  blue: { bg: '#1671c8', accent: '#3fa0ee', text: '#ffffff' },
  red: { bg: '#e42c14', accent: '#ff6a3d', text: '#ffffff' },
};

/** Canvas-drawn advert. Returns a plain coloured material outside the browser. */
export function createBillboardMaterial(
  title: string,
  subtitle: string,
  palette: keyof typeof PALETTES,
  aspect: number,
): THREE.MeshStandardMaterial {
  const colors = PALETTES[palette];
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: colors.bg });

  const w = 1024;
  const h = Math.round(THREE.MathUtils.clamp(w / aspect, 128, 1024));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return new THREE.MeshStandardMaterial({ color: colors.bg });

  g.fillStyle = colors.bg;
  g.fillRect(0, 0, w, h);
  // abstract swoosh graphic on the right
  g.fillStyle = colors.accent;
  for (let i = 0; i < 3; i++) {
    const x = w * (0.68 + i * 0.11);
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + h * 0.55, 0);
    g.lineTo(x + h * 0.55 + w * 0.05, 0);
    g.lineTo(x + w * 0.05, h);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = Math.max(4, h * 0.02);
  g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);

  g.fillStyle = colors.text;
  g.textBaseline = 'middle';
  const margin = w * 0.07;
  g.font = `900 ${Math.round(Math.min(h * 0.4, w * 0.17))}px "Arial Black", "Segoe UI", Arial, sans-serif`;
  g.fillText(title, margin, h * 0.41, w - margin * 2);
  g.fillRect(margin, h * 0.63, w * 0.16, Math.max(4, h * 0.022));
  g.font = `600 ${Math.round(Math.min(h * 0.14, w * 0.06))}px "Segoe UI", Arial, sans-serif`;
  g.fillText(subtitle, margin, h * 0.76, w - margin * 2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.6, toneMapped: false,
    color: 0xbbbbbb,
  });
}
