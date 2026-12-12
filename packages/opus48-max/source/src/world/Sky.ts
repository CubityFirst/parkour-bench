import * as THREE from 'three';
import { WORLD } from '../config';

function hex(n: number): string {
  return '#' + n.toString(16).padStart(6, '0');
}

/** Vertical gradient sky used as an equirectangular scene background. */
function makeSkyTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0.0, hex(WORLD.SKY_TOP));
  g.addColorStop(0.5, hex(WORLD.SKY_MID));
  g.addColorStop(0.82, hex(WORLD.SKY_HORIZON));
  g.addColorStop(1.0, hex(WORLD.SKY_HORIZON));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial sun-glow sprite texture. */
function makeGlowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0.0, 'rgba(255,252,240,0.95)');
  g.addColorStop(0.2, 'rgba(255,248,225,0.55)');
  g.addColorStop(0.5, 'rgba(255,245,220,0.18)');
  g.addColorStop(1.0, 'rgba(255,245,220,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface SkyRig {
  background: THREE.Texture;
  sunSprite: THREE.Sprite;
  sunDir: THREE.Vector3;
  dispose(): void;
}

/** Direction from the scene toward the sun (also used for the light). */
export const SUN_DIR = new THREE.Vector3(-0.32, 0.62, 0.72).normalize();

export function createSky(scene: THREE.Scene): SkyRig {
  const background = makeSkyTexture();
  scene.background = background;

  const glow = makeGlowTexture();
  const spriteMat = new THREE.SpriteMaterial({
    map: glow,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  const sunSprite = new THREE.Sprite(spriteMat);
  sunSprite.scale.setScalar(260);
  sunSprite.renderOrder = -1;
  scene.add(sunSprite);

  return {
    background,
    sunSprite,
    sunDir: SUN_DIR.clone(),
    dispose() {
      background.dispose();
      glow.dispose();
      spriteMat.dispose();
    },
  };
}
