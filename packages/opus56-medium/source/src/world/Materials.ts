import * as THREE from 'three';

/**
 * One material draws every building, duct and prop. The look is picked per
 * instance and patterns are computed from world position, so boxes of any size
 * get evenly spaced windows and the whole city costs a handful of draw calls.
 */
export function createArchitectureMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        attribute float aStyle;
        flat varying float vStyle;
        flat varying float vSeed;
        varying vec3 vWorld;
        varying vec3 vFace;`)
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vStyle = aStyle;
        vWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vFace = normalize(mat3(instanceMatrix) * normal);
        vSeed = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.291);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        flat varying float vStyle;
        flat varying float vSeed;
        varying vec3 vWorld;
        varying vec3 vFace;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float noise2(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
                     mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
        }
        // Repeating 0/1 stripe, on between a and b of each period, box-filtered
        // so distant facades fade to their average instead of shimmering.
        float stripeSum(float t, float a, float b) { return floor(t) * (b - a) + clamp(fract(t) - a, 0.0, b - a); }
        float stripe(float t, float a, float b) {
          float w = max(fwidth(t), 1e-4);
          return clamp((stripeSum(t + w * 0.5, a, b) - stripeSum(t - w * 0.5, a, b)) / w, 0.0, 1.0);
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float glassAmount = 0.0;
        float gloss = 0.0;
        {
          int style = int(vStyle + 0.5);
          vec3 an = abs(vFace);
          bool top = an.y > 0.6;
          vec2 uv = top ? vWorld.xz : vec2(an.x > an.z ? vWorld.z : vWorld.x, vWorld.y);
          vec3 tint = diffuseColor.rgb;
          if (style <= 3 && top) {
            // Roof membrane: large sheets, faint seams, weathering.
            float seam = max(stripe(uv.x / 4.0, 0.0, 0.012), stripe(uv.y / 6.0, 0.0, 0.008));
            float wear = noise2(uv * 0.35) * 0.6 + noise2(uv * 2.7) * 0.4;
            tint *= 0.93 + 0.07 * wear;
            tint *= 1.0 - seam * 0.22;
          } else if (style == 0) {
            float seam = max(stripe(uv.x / 3.0, 0.0, 0.01), stripe(uv.y / 1.5, 0.0, 0.016));
            tint *= (1.0 - seam * 0.16) * (0.95 + 0.05 * noise2(uv * 1.3));
          } else if (style == 1) {
            float fy = uv.y / 3.6;
            float row = stripe(fy, 0.3, 0.74);
            float mullion = stripe(uv.x / 1.7, 0.0, 0.07);
            glassAmount = row * (1.0 - mullion);
            tint *= 1.0 - 0.32 * stripe(fy, 0.74, 0.8);       // shade under the lintel
            tint *= 1.0 - 0.12 * stripe(uv.x / 6.8, 0.0, 0.008);
          } else if (style == 2) {
            float fy = uv.y / 3.6;
            float cols = stripe(uv.x / 2.4, 0.2, 0.8);
            float rows = stripe(fy, 0.26, 0.74);
            glassAmount = cols * rows * (1.0 - stripe(uv.x / 2.4, 0.485, 0.515));
            tint *= 1.0 - 0.35 * cols * stripe(fy, 0.74, 0.8);
            tint *= 1.0 - 0.14 * stripe(fy, 0.0, 0.03);
          } else if (style == 3) {
            float frame = max(stripe(uv.x / 1.6, 0.0, 0.05), stripe(uv.y / 3.6, 0.0, 0.06));
            glassAmount = 1.0 - frame;
            tint *= mix(0.75, 1.0, stripe(uv.y / 36.0, 0.0, 0.07));
          } else if (style == 4) {
            // Sheet-metal ribs.
            float along = top ? (an.y > 0.6 ? vWorld.x : uv.x) : uv.x;
            tint *= 1.0 - 0.3 * stripe(along / 1.25, 0.0, 0.03);
            tint *= 1.0 + 0.1 * stripe(along / 1.25, 0.03, 0.06);
            gloss = 0.35;
          } else if (style == 5) {
            if (!top) {
              float slat = stripe(uv.y / 0.11, 0.0, 0.45) * stripe(uv.x / 1.1, 0.08, 0.92);
              tint *= 1.0 - 0.55 * slat;
            }
          } else if (style == 6) {
            gloss = 0.3;
          } else if (style == 7) {
            vec2 cell = abs(fract(vWorld.xz / 46.0) - 0.5) * 46.0;
            float road = step(16.5, max(cell.x, cell.y));
            tint = mix(vec3(0.42, 0.47, 0.52), vec3(0.2, 0.24, 0.29), road);
          }
          if (glassAmount > 0.0) {
            vec2 cellId = vec2(floor(uv.x / (style == 2 ? 2.4 : 1.7)), floor(uv.y / 3.6));
            float fade = 1.0 - smoothstep(0.15, 0.6, max(fwidth(uv.x) / 1.7, fwidth(uv.y) / 3.6));
            float vary = mix(0.5, hash21(cellId + vSeed * 91.0), fade);
            vec3 pane = style == 3 ? diffuseColor.rgb * (0.75 + 0.4 * vary)
                                   : mix(vec3(0.045, 0.085, 0.14), vec3(0.16, 0.24, 0.33), vary * vary);
            tint = mix(tint, pane, glassAmount);
          }
          // Streets sit in the shade of the city; fake that occlusion with height.
          tint *= mix(vec3(0.2, 0.3, 0.44), vec3(1.0), smoothstep(-112.0, -14.0, vWorld.y));
          diffuseColor.rgb = tint;
        }`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor - gloss, 0.1, glassAmount);`)
      .replace('#include <metalnessmap_fragment>', /* glsl */ `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.55, glassAmount);`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        // Saturated paint keeps glowing a little in shadow so the route stays legible.
        if (vStyle > 3.5 && vStyle < 6.5) {
          float sat = max(diffuseColor.r - max(diffuseColor.g, diffuseColor.b), 0.0);
          totalEmissiveRadiance += diffuseColor.rgb * sat * 0.3;
        }`);
  };
  return material;
}

/** Soft dark skirt drawn on roofs around the foot of every prop. */
export function createContactShadeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute vec4 aBounds;
      flat varying vec4 vBounds;
      varying vec2 vPos;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPos = world.xz;
        vBounds = aBounds;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      flat varying vec4 vBounds;
      varying vec2 vPos;
      void main() {
        vec2 d = max(abs(vPos - vBounds.xy) - vBounds.zw, 0.0);
        float a = 1.0 - clamp(length(d) / 1.1, 0.0, 1.0);
        gl_FragColor = vec4(0.03, 0.08, 0.16, 0.42 * a * a);
      }`,
  });
}
