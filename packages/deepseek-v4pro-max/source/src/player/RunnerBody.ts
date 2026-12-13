import * as THREE from "three";
import { PlayerPhysics, SPRINT_SPEED } from "./PlayerPhysics";
import { clamp, dampScalar } from "../util/math";

/**
 * Low-poly first-person body: two arms (white sleeves, red gloves) and two
 * legs with running shoes, parented to the camera. Subtle procedural
 * animation driven by the movement state — enough presence to feel like a
 * runner without blocking the view.
 */

const BOX = new THREE.BoxGeometry(1, 1, 1);

function mat(color: number, rough = 0.8): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
}

const M_SLEEVE = mat(0xf2f4f7);
const M_GLOVE = mat(0xd21f2b, 0.6);
const M_PANTS = mat(0x2a3038);
const M_SHOE = mat(0xf6f7f9);
const M_SOLE = mat(0x14181d);

interface Limb {
  root: THREE.Group;
  shoulder: THREE.Group;
  elbow: THREE.Group;
}

function buildArm(side: 1 | -1): Limb {
  const root = new THREE.Group();
  const shoulder = new THREE.Group();
  shoulder.position.set(0.225 * side, -0.42, -0.12);
  root.add(shoulder);

  const upper = new THREE.Mesh(BOX, M_SLEEVE);
  upper.scale.set(0.1, 0.34, 0.11);
  upper.position.y = -0.16;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.y = -0.34;
  shoulder.add(elbow);

  const forearm = new THREE.Mesh(BOX, M_SLEEVE);
  forearm.scale.set(0.09, 0.3, 0.1);
  forearm.position.y = -0.14;
  elbow.add(forearm);

  const glove = new THREE.Mesh(BOX, M_GLOVE);
  glove.scale.set(0.095, 0.14, 0.105);
  glove.position.y = -0.31;
  elbow.add(glove);

  return { root, shoulder, elbow };
}

function buildLeg(side: 1 | -1): THREE.Group {
  const leg = new THREE.Group();
  leg.position.set(0.13 * side, -1.12, 0.12);

  const thigh = new THREE.Mesh(BOX, M_PANTS);
  thigh.scale.set(0.13, 0.42, 0.15);
  thigh.position.y = -0.21;
  leg.add(thigh);

  const shinPivot = new THREE.Group();
  shinPivot.position.y = -0.42;
  leg.add(shinPivot);

  const shin = new THREE.Mesh(BOX, M_PANTS);
  shin.scale.set(0.11, 0.42, 0.13);
  shin.position.y = -0.2;
  shinPivot.add(shin);

  const shoe = new THREE.Mesh(BOX, M_SHOE);
  shoe.scale.set(0.12, 0.1, 0.26);
  shoe.position.set(0, -0.43, 0.03);
  shinPivot.add(shoe);

  const sole = new THREE.Mesh(BOX, M_SOLE);
  sole.scale.set(0.122, 0.04, 0.27);
  sole.position.set(0, -0.47, 0.03);
  shinPivot.add(sole);

  return leg;
}

export class RunnerBody {
  group = new THREE.Group();

  private armL = buildArm(-1);
  private armR = buildArm(1);
  private legL = buildLeg(-1);
  private legR = buildLeg(1);

  private phase = 0;
  private slideAmount = 0;
  private vaultAmount = 0;
  private notes: { held: number; down: number }[] = [];

  constructor() {
    this.group.add(this.armL.root, this.armR.root, this.legL, this.legR);
    this.group.visible = false;
  }

  /** Arms plant forward when a vault starts; the hands reach during a mantle. */
  nudge(action: "vault" | "mantle"): void {
    this.notes.push({ held: action === "vault" ? 0.3 : 0.45, down: 1 });
  }

  update(dt: number, p: PlayerPhysics, wallSide: number): void {
    const moving = p.hSpeed > 0.6;
    const speedT = clamp(p.hSpeed / SPRINT_SPEED, 0, 1);
    const onGround = p.onGround && !p.scripted;
    const slide = p.sliding || p.scripted === "vault";

    if (onGround && moving) {
      this.phase += dt * (5.2 + p.hSpeed * 0.95);
    }

    // --- vault reach animation (procedural) --------------------------------
    for (const n of this.notes) n.held -= dt;
    this.notes = this.notes.filter((n) => n.held > 0);
    const reach = Math.max(
      0,
      ...this.notes.map((n) => Math.sin(clamp(n.held / (n.down - 0.12), 0, 1) * Math.PI)),
    );

    this.vaultAmount = dampScalar(this.vaultAmount, reach, 10, dt);
    this.slideAmount = dampScalar(this.slideAmount, slide ? 1 : 0, 12, dt);

    // --- arms ---------------------------------------------------------------
    const swing = onGround && moving && this.vaultAmount < 0.3;
    const swingAmp = speedT > 0.6 ? 0.62 : 0.42;
    const phi = this.phase;

    const armPitch =
      swing || moving
        ? Math.sin(phi) * swingAmp * (speedT > 0.6 ? 1 : 0.8)
        : 0.16;
    const sprintPump = speedT > 0.6 ? 0.55 : 0.1;
    const vaultReach = this.vaultAmount * 1.1;
    const slideReach = this.slideAmount * 0.9;

    for (const arm of [this.armL, this.armR]) {
      const s = arm === this.armL ? -1 : 1;
      arm.shoulder.rotation.x = armPitch * s - 0.35 - sprintPump + vaultReach;
      arm.shoulder.rotation.z = 0.12 * s - wallSide * 0.2;
      arm.elbow.rotation.x = -0.55 - sprintPump * 0.6 + vaultReach * 0.35 - slideReach * 0.4;
      arm.shoulder.position.y = -0.42 + this.slideAmount * 0.22;
      arm.shoulder.position.z = -0.14 + slideReach * 0.3;
    }

    // --- legs ---------------------------------------------------------------
    const legSwing = onGround && moving ? Math.sin(phi) * (0.55 + speedT * 0.25) : 0;
    const knee = moving ? 0.7 + speedT * 0.5 : 0.25;
    this.legL.rotation.x = legSwing;
    this.legR.rotation.x = -legSwing;
    this.legL.children[1].rotation.x = clamp(knee - legSwing, 0, 1.6);
    this.legR.children[1].rotation.x = clamp(knee + legSwing, 0, 1.6);

    // legs tuck in when airborne, extend on slide
    const airTuck = onGround ? 0 : 0.3;
    if (!onGround) {
      this.legL.rotation.x = 0.25;
      this.legR.rotation.x = -0.12;
      this.legL.children[1].rotation.x = 0.9 - airTuck;
      this.legR.children[1].rotation.x = 0.7;
    }
    for (const leg of [this.legL, this.legR]) {
      leg.position.y = -1.12 + airTuck * 0.12 - this.slideAmount * 0.1;
      leg.position.z = 0.12 + this.slideAmount * 0.28;
    }
  }
}
