import * as THREE from 'three';
import { SKY_LIGHT, SUN_DIRECTION, SUN_LIGHT } from '../world/Atmosphere.ts';

/**
 * Sunlight whose shadow map follows the player. The shadow frustum moves in
 * whole texels, otherwise shadow edges would crawl while running.
 */
export class Sun {
  readonly object = new THREE.Group();
  private readonly light: THREE.DirectionalLight;
  private readonly direction = SUN_DIRECTION;
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private readonly halfSize = 62;

  constructor(mapSize: number) {
    this.light = new THREE.DirectionalLight(SUN_LIGHT.color, SUN_LIGHT.intensity);
    this.light.castShadow = true;
    const { shadow } = this.light;
    shadow.mapSize.set(mapSize, mapSize);
    shadow.camera.left = shadow.camera.bottom = -this.halfSize;
    shadow.camera.right = shadow.camera.top = this.halfSize;
    shadow.camera.near = 1;
    shadow.camera.far = 260;
    shadow.bias = -0.0002;
    shadow.normalBias = 0.03;
    shadow.radius = 2.2;
    this.right.crossVectors(new THREE.Vector3(0, 1, 0), this.direction).normalize();
    this.up.crossVectors(this.direction, this.right).normalize();

    // Blue sky from above, light bounced off white roofs from below.
    const sky = new THREE.HemisphereLight(SKY_LIGHT.sky, SKY_LIGHT.ground, SKY_LIGHT.intensity);
    this.object.add(this.light, this.light.target, sky);
  }

  setShadowMapSize(size: number): void {
    const { shadow } = this.light;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  /** Centres the shadow a little ahead of the viewer, where they are looking. */
  follow(position: THREE.Vector3, yaw: number): void {
    const { center, right, up, direction, light } = this;
    center.set(position.x - Math.sin(yaw) * 34, position.y - 4, position.z - Math.cos(yaw) * 34);
    const texel = this.halfSize * 2 / light.shadow.mapSize.x;
    const alongRight = Math.round(center.dot(right) / texel) * texel;
    const alongUp = Math.round(center.dot(up) / texel) * texel;
    const alongSun = center.dot(direction);
    center.set(0, 0, 0)
      .addScaledVector(right, alongRight)
      .addScaledVector(up, alongUp)
      .addScaledVector(direction, alongSun);
    light.target.position.copy(center);
    light.position.copy(center).addScaledVector(direction, 130);
  }

  dispose(): void {
    this.light.dispose();
  }
}
