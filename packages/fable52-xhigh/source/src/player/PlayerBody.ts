import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import type { Camera } from 'three';
import { Palette } from '../world/Palette';
import type { PlayerController } from './PlayerController';

/**
 * One arm pose in view space, authored for the right arm and flipped for the
 * left: elbow x, y, z, then the point the forearm aims at x, y, z, then the
 * roll of the hand about the forearm (positive turns the thumb upward).
 */
type Pose = [number, number, number, number, number, number, number];

/** Arms hang below the bottom of the screen. */
const HIDDEN: Pose = [0.3, -0.8, -0.2, 0.3, -0.68, -0.48, 0.7];

/** A box from z = 0 to z = length whose cross-section narrows towards the far end. */
function taperedBox(w0: number, h0: number, w1: number, h1: number, length: number): BoxGeometry {
  const geo = new BoxGeometry(1, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getZ(i) + 0.5;
    pos.setXYZ(i, pos.getX(i) * (w0 + (w1 - w0) * t), pos.getY(i) * (h0 + (h1 - h0) * t), t * length);
  }
  geo.computeVertexNormals();
  return geo;
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * The runner's body, as far as a first-person view shows it:
 *
 *  - two forearms drawn in their own pass on top of the world, so they never
 *    clip into walls and are not distorted by field-of-view changes
 *  - legs in the world, seen when looking down or sliding
 *  - an invisible proxy that casts the runner's shadow on the rooftops
 *
 * Everything is posed procedurally from the movement state.
 */
export class PlayerBody {
  /** Scene and camera for the forearm pass. */
  readonly viewScene = new Scene();
  readonly viewCamera: PerspectiveCamera;
  /** Objects that live in the main scene. */
  readonly worldGroup = new Group();

  private readonly arms: Group[] = [];
  private readonly armPose: Pose[] = [HIDDEN.slice() as Pose, HIDDEN.slice() as Pose];
  private readonly legs: Group[] = [];
  private readonly knees: Group[] = [];
  private readonly feet: Group[] = [];
  private readonly lower = new Group();
  private readonly shadowProxy: Mesh;
  private readonly viewSun: DirectionalLight;
  private readonly disposables: Array<{ dispose(): void }> = [];
  private readonly tmp = new Vector3();
  private legSwing = 0;
  private slideBlend = 0;

  constructor(aspect: number, private readonly sunDirection: Vector3) {
    this.viewCamera = new PerspectiveCamera(58, aspect, 0.02, 6);

    const sleeve = new MeshLambertMaterial({ color: Palette.chalk });
    const glove = new MeshLambertMaterial({ color: Palette.ink });
    const band = new MeshLambertMaterial({ color: Palette.accent, emissive: Palette.accent, emissiveIntensity: 0.25 });
    const trouser = new MeshLambertMaterial({ color: Palette.slate });
    const shoe = new MeshLambertMaterial({ color: Palette.chalk });
    this.disposables.push(sleeve, glove, band, trouser, shoe);

    // --- Forearms (view space) --------------------------------------------------
    // Built along +z from the elbow, because lookAt() aims +z at its target.
    const forearmGeo = taperedBox(0.076, 0.068, 0.054, 0.048, 0.28);
    const bandGeo = new BoxGeometry(0.06, 0.054, 0.026);
    bandGeo.translate(0, 0, 0.268);
    const palmGeo = new BoxGeometry(0.066, 0.03, 0.084);
    palmGeo.translate(0, 0, 0.324);
    const fingerGeo = new BoxGeometry(0.064, 0.027, 0.058);
    fingerGeo.translate(0, 0, 0.029);
    const thumbGeo = new BoxGeometry(0.022, 0.024, 0.056);
    thumbGeo.translate(0, 0, 0.028);
    this.disposables.push(forearmGeo, bandGeo, palmGeo, fingerGeo, thumbGeo);
    for (const side of [1, -1]) {
      const arm = new Group();
      arm.add(new Mesh(forearmGeo, sleeve), new Mesh(bandGeo, band), new Mesh(palmGeo, glove));
      // Fingers curl down from the end of the palm; the thumb sits on the inner side.
      const fingers = new Mesh(fingerGeo, glove);
      fingers.position.set(0, 0, 0.364);
      fingers.rotation.x = 0.55;
      const thumb = new Mesh(thumbGeo, glove);
      thumb.position.set(side * 0.04, -0.004, 0.296);
      thumb.rotation.set(0.25, side * 0.45, 0);
      arm.add(fingers, thumb);
      this.viewScene.add(arm);
      this.arms.push(arm);
    }
    this.viewScene.add(new HemisphereLight(0xcfe2ff, 0xd8d2c6, 1.5));
    this.viewSun = new DirectionalLight(0xfff0d8, 2.4);
    this.viewScene.add(this.viewSun, this.viewSun.target);

    // --- Legs (world space) -------------------------------------------------------
    const thighGeo = new BoxGeometry(0.15, 0.44, 0.17);
    thighGeo.translate(0, -0.22, 0);
    const shinGeo = new BoxGeometry(0.12, 0.42, 0.13);
    shinGeo.translate(0, -0.21, 0);
    const shoeGeo = new BoxGeometry(0.125, 0.09, 0.29);
    shoeGeo.translate(0, -0.035, -0.07);
    const soleGeo = new BoxGeometry(0.13, 0.03, 0.3);
    soleGeo.translate(0, -0.09, -0.07);
    this.disposables.push(thighGeo, shinGeo, shoeGeo, soleGeo);
    for (const side of [1, -1]) {
      const leg = new Group();
      leg.position.set(side * 0.11, 0.9, 0);
      leg.add(new Mesh(thighGeo, trouser));
      const knee = new Group();
      knee.position.y = -0.44;
      const foot = new Group();
      foot.position.y = -0.42;
      foot.add(new Mesh(shoeGeo, shoe), new Mesh(soleGeo, band));
      knee.add(new Mesh(shinGeo, trouser), foot);
      leg.add(knee);
      this.lower.add(leg);
      this.legs.push(leg);
      this.knees.push(knee);
      this.feet.push(foot);
    }
    this.lower.traverse((o) => {
      o.receiveShadow = true;
    });
    this.worldGroup.add(this.lower);

    // --- Shadow proxy: writes nothing to the screen, only to the shadow map -------
    const proxyGeo = new BoxGeometry(0.44, 1, 0.3);
    proxyGeo.translate(0, 0.5, 0);
    const proxyMat = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.disposables.push(proxyGeo, proxyMat);
    this.shadowProxy = new Mesh(proxyGeo, proxyMat);
    this.shadowProxy.castShadow = true;
    this.shadowProxy.frustumCulled = false;
    this.worldGroup.add(this.shadowProxy);
  }

  setAspect(aspect: number): void {
    this.viewCamera.aspect = aspect;
    this.viewCamera.updateProjectionMatrix();
  }

  update(dt: number, alpha: number, player: PlayerController, camera: Camera, pitch: number, visible: boolean): void {
    const b = player.body;
    const x = player.prevX + (b.x - player.prevX) * alpha;
    const y = player.prevY + (b.y - player.prevY) * alpha;
    const z = player.prevZ + (b.z - player.prevZ) * alpha;
    const state = player.state;
    const speed = player.speed;
    const yaw = player.yaw;

    // Light the arms from where the sun is, expressed in view space.
    this.tmp.copy(this.sunDirection).transformDirection(camera.matrixWorldInverse);
    this.viewSun.position.copy(this.tmp).multiplyScalar(4);

    this.updateArms(dt, player, speed, visible);

    // Shadow proxy follows the collider.
    this.shadowProxy.visible = visible;
    this.shadowProxy.position.set(x, y, z);
    this.shadowProxy.rotation.y = yaw;
    const sliding = state === 'slide';
    this.slideBlend = damp(this.slideBlend, sliding ? 1 : 0, 12, dt);
    this.shadowProxy.scale.set(1, lerp(b.height, 0.6, this.slideBlend), lerp(1, 3.6, this.slideBlend));

    // Legs: shown when the player looks down, and during a slide.
    const lookingDown = pitch < -0.5;
    const showLegs = visible && (sliding || (lookingDown && state !== 'vault' && state !== 'mantle'));
    this.lower.visible = showLegs;
    if (!showLegs) return;

    // The eyes sit a little ahead of the hips, so looking down shows the front
    // of the legs and the feet rather than the top of the body.
    const s = this.slideBlend;
    const back = 0.14 * (1 - s);
    this.lower.position.set(x + Math.sin(yaw) * back, y, z + Math.cos(yaw) * back);
    this.lower.rotation.y = yaw;
    const striding = state === 'ground' || state === 'wallrun';
    const swingTarget = striding ? Math.min(1, speed / 8) : 0;
    this.legSwing = damp(this.legSwing, swingTarget, 10, dt);
    const phase = player.stridePhase * Math.PI;
    const airborne = state === 'air' ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const leg = this.legs[i];
      const knee = this.knees[i];
      const swing = Math.sin(phase) * side * 0.75 * this.legSwing;
      // Run cycle, tucked knees in the air, legs out in front for a slide.
      const hip = lerp(swing + airborne * (0.35 + side * 0.2), i === 0 ? 1.5 : 1.2, s);
      const bend = lerp(Math.max(0, -swing) * 1.1 + airborne * 0.7, i === 0 ? 0.06 : 0.7, s);
      leg.rotation.x = hip;
      knee.rotation.x = -bend;
      // Toes point forward in a slide rather than straight up into the view.
      this.feet[i].rotation.x = -0.85 * s;
      leg.position.x = side * lerp(0.11, 0.15, s);
      leg.position.y = lerp(0.9, 0.2, s);
      leg.position.z = lerp(0, -0.1, s);
    }
  }

  private updateArms(dt: number, player: PlayerController, speed: number, visible: boolean): void {
    const state = player.state;
    const phase = player.stridePhase * Math.PI;
    const run = Math.min(1, Math.max(0, (speed - 5) / 3.5));

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1; // +1 right arm, -1 left arm
      const arm = this.arms[i];
      const pose = this.armPose[i];
      let t: Pose = HIDDEN;
      let rate = 12;

      if (!visible) {
        t = HIDDEN;
      } else if (state === 'vault') {
        // Hands plant on the obstacle, then press it down and away underneath.
        const p = player.moveProgress;
        t = [
          lerp(0.26, 0.3, p), lerp(-0.42, -0.36, p), lerp(-0.2, -0.12, p),
          lerp(0.2, 0.26, p), lerp(-0.2, -0.54, p), lerp(-0.5, -0.4, p),
          0.1,
        ];
        rate = 26;
      } else if (state === 'mantle') {
        // Hands start on the ledge and end by the hips as the body rises past them.
        const p = player.moveProgress;
        t = [
          lerp(0.26, 0.3, p), lerp(-0.34, -0.3, p), lerp(-0.3, -0.18, p),
          lerp(0.21, 0.27, p), lerp(-0.07, -0.58, p), lerp(-0.42, -0.36, p),
          0.1,
        ];
        rate = 26;
      } else if (state === 'wallrun') {
        if (side === player.wallSide) {
          // The arm on the wall side reaches out to the surface at the edge of view.
          t = [0.34, -0.36, -0.22, 0.44, -0.1, -0.5, -0.5];
        } else {
          const s = Math.sin(phase + Math.PI);
          t = [0.32, -0.46, -0.2, 0.34, -0.22 + s * 0.03, -0.46, 0.9];
        }
        rate = 14;
      } else if (state === 'slide') {
        // One hand out wide for balance, the other low in front.
        t = side > 0 ? [0.38, -0.42, -0.16, 0.38, -0.16, -0.46, 0.4] : [0.3, -0.48, -0.2, 0.22, -0.25, -0.48, 0.9];
        rate = 13;
      } else if (state === 'air') {
        const rising = Math.max(-1, Math.min(1, player.vy / 8));
        t = [0.36, -0.44, -0.2, 0.36, -0.17 + rising * 0.05, -0.48, 0.8];
        rate = 9;
      } else if (state === 'ground' && run > 0.02) {
        // Sprint pump: the hands alternate with the stride and only rise into the
        // lower corners of the view, never across the middle of it.
        const s = Math.sin(phase + (side > 0 ? 0 : Math.PI));
        t = [
          0.31,
          lerp(HIDDEN[1], -0.46, run),
          -0.22,
          0.28 - s * 0.01,
          lerp(HIDDEN[4], -0.26 + s * 0.1, run),
          -0.5,
          0.9,
        ];
        rate = 16;
      }

      for (let k = 0; k < 7; k++) pose[k] = damp(pose[k], t[k], rate, dt);
      arm.position.set(pose[0] * side, pose[1], pose[2]);
      this.tmp.set(pose[3] * side, pose[4], pose[5]);
      arm.lookAt(this.tmp);
      arm.rotateZ(pose[6] * side);
      arm.visible = pose[4] > -0.62;
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}

