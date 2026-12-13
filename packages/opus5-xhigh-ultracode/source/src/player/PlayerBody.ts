import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { CFG } from './PlayerConfig';

const TMP = new Vector3();
import type { PlayerState } from './PlayerState';

/**
 * A very small first-person view model: two forearms and a pair of legs, drawn
 * in their own scene on top of the world so they can never clip into geometry.
 *
 * It is pure feedback - nothing here affects gameplay - and it stays out of the
 * middle of the screen so it never blocks the player's view of the next jump.
 */
export class PlayerBody {
  readonly scene = new Scene();
  readonly root = new Group();

  private armL: Group;
  private armR: Group;
  private legL: Group;
  private legR: Group;
  private phase = 0;
  private reach = 0;
  private materials: MeshStandardMaterial[] = [];
  private geometries: BoxGeometry[] = [];

  constructor() {
    const sleeve = this.mat(0xf2f3f4, 0.85);
    const skin = this.mat(0xd9a689, 0.75);
    const trouser = this.mat(0xe7e9ea, 0.9);
    const shoe = this.mat(0xe4342a, 0.5);

    this.armL = this.makeArm(sleeve, skin, -1);
    this.armR = this.makeArm(sleeve, skin, 1);
    this.legL = this.makeLeg(trouser, shoe);
    this.legR = this.makeLeg(trouser, shoe);

    this.root.add(this.armL, this.armR, this.legL, this.legR);
    this.scene.add(this.root);

    const hemi = new HemisphereLight(0xdcecf8, 0x6b7076, 2.2);
    const key = new DirectionalLight(0xfff4e4, 2.1);
    key.position.set(-0.6, 1.1, 0.8);
    this.scene.add(hemi, key);
  }

  private mat(color: number, roughness: number): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ color, roughness, metalness: 0 });
    this.materials.push(m);
    return m;
  }

  private box(w: number, h: number, d: number, mat: MeshStandardMaterial): Mesh {
    const geo = new BoxGeometry(w, h, d);
    this.geometries.push(geo);
    return new Mesh(geo, mat);
  }

  private makeArm(sleeve: MeshStandardMaterial, skin: MeshStandardMaterial, side: number): Group {
    const g = new Group();
    const upper = this.box(0.075, 0.075, 0.22, sleeve);
    upper.position.set(0, 0, -0.11);
    const fore = this.box(0.066, 0.066, 0.2, sleeve);
    fore.position.set(0, 0.012, -0.31);
    const hand = this.box(0.066, 0.045, 0.1, skin);
    hand.position.set(0, 0.02, -0.45);
    g.add(upper, fore, hand);
    g.position.set(side * 0.3, -0.34, -0.1);
    return g;
  }

  private makeLeg(trouser: MeshStandardMaterial, shoe: MeshStandardMaterial): Group {
    const g = new Group();
    const thigh = this.box(0.15, 0.15, 0.42, trouser);
    thigh.position.set(0, 0, -0.21);
    const shin = this.box(0.13, 0.13, 0.4, trouser);
    shin.position.set(0, -0.13, -0.58);
    const foot = this.box(0.13, 0.08, 0.26, shoe);
    foot.position.set(0, -0.21, -0.85);
    g.add(thigh, shin, foot);
    return g;
  }

  /** Legs are parented to the body root; arms swing from the shoulders. */
  update(dt: number, state: PlayerState, camera: PerspectiveCamera, visible: boolean): void {
    this.root.visible = visible;
    if (!visible) return;

    // The whole rig rides with the camera, but ignores camera pitch so looking
    // around does not swing the limbs about.
    this.root.position.copy(camera.position);
    this.root.rotation.set(0, 0, 0);
    this.root.rotateY(Math.atan2(-camera.getWorldDirection(TMP).x, -TMP.z));

    const speed = state.horizontalSpeed;
    const running = state.grounded && speed > 1.5 && state.mode !== 'slide';
    if (running) this.phase += speed * dt * 1.25;
    else this.phase += dt * 1.2;

    const swing = Math.min(speed / CFG.sprintSpeed, 1.2);
    const sprintBlend = Math.max(0, Math.min(1, (speed - 5) / 5));

    // Target "reach" blends the arms into view for scripted moves.
    let reachTarget = 0;
    if (state.mode === 'vault') reachTarget = 1;
    else if (state.mode === 'mantle') reachTarget = 1.25;
    else if (state.mode === 'wallrun') reachTarget = 0.55;
    this.reach += (reachTarget - this.reach) * (1 - Math.exp(-dt * 14));

    const s = Math.sin(this.phase * 2);
    const armSwing = s * 0.85 * swing * sprintBlend;

    this.poseArm(this.armL, -1, armSwing, state);
    this.poseArm(this.armR, 1, -armSwing, state);

    // Legs sit below the view; they only come into frame when looking down.
    const legSwing = s * 0.75 * swing;
    const crouch = (CFG.standHeight - state.height) / (CFG.standHeight - CFG.crouchHeight);
    for (const [leg, dir] of [
      [this.legL, -1],
      [this.legR, 1],
    ] as const) {
      leg.position.set(dir * 0.14, -0.62 + crouch * 0.26, 0.06);
      leg.rotation.set(-1.15 + (dir < 0 ? legSwing : -legSwing) * (running ? 1 : 0.12) + crouch * 0.5, 0, 0);
    }
  }

  private poseArm(arm: Group, side: number, swing: number, state: PlayerState): void {
    const wallSide = state.mode === 'wallrun' ? state.wallSide : 0;
    const towardWall = wallSide !== 0 && Math.sign(side) === Math.sign(wallSide) ? 1 : 0;

    // Resting pose points the forearms down and slightly outwards so they sit
    // in the bottom corners of the screen and never cross the crosshair.
    const base = -1.05;
    const reach = this.reach;
    arm.position.set(
      side * (0.3 - reach * 0.08 + towardWall * 0.07),
      -0.34 - swing * 0.04 + reach * 0.2,
      -0.1 - reach * 0.16,
    );
    arm.rotation.set(
      base + swing * 0.5 + reach * 1.25,
      side * (-0.1 + towardWall * 0.55 * (1 - reach * 0.6)),
      side * (0.3 - reach * 0.24),
    );
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.scene.clear();
  }
}
