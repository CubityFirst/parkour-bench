import * as THREE from 'three';
import type { PlayerController } from './PlayerController';
import { clamp, damp } from '../utils/math';

interface ArmRig {
  root: THREE.Group;
  side: -1 | 1;
  rest: THREE.Euler;
}

/**
 * Stylized, low-poly body feedback. Arms sit in a yaw-only rig at chest level
 * so that looking up never reveals floating limbs; legs are anchored at the
 * feet and only become visible when the player looks down.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private readonly armsRoot = new THREE.Group();
  private readonly legsRoot = new THREE.Group();
  private readonly arms: ArmRig[] = [];
  private readonly legs: { root: THREE.Group }[] = [];
  private phase = 0;
  private armVisibility = 0;
  private readonly sleeveMaterial: THREE.MeshStandardMaterial;
  private readonly gloveMaterial: THREE.MeshStandardMaterial;
  private readonly pantMaterial: THREE.MeshStandardMaterial;
  private readonly shoeMaterial: THREE.MeshStandardMaterial;
  private readonly bodyBox = new THREE.BoxGeometry(1, 1, 1);

  constructor(scene: THREE.Scene) {
    this.group.name = 'player-body';
    scene.add(this.group);

    this.sleeveMaterial = new THREE.MeshStandardMaterial({
      color: 0xf0f1ed,
      roughness: 0.82,
      metalness: 0,
    });
    this.gloveMaterial = new THREE.MeshStandardMaterial({
      color: 0xc51c16,
      roughness: 0.6,
      metalness: 0.05,
    });
    this.pantMaterial = new THREE.MeshStandardMaterial({
      color: 0xd9dcd8,
      roughness: 0.9,
      metalness: 0,
    });
    this.shoeMaterial = new THREE.MeshStandardMaterial({
      color: 0xd22019,
      roughness: 0.55,
      metalness: 0.05,
    });

    this.buildArms();
    this.group.add(this.armsRoot);
    this.buildLegs();
    this.group.add(this.legsRoot);
    this.legsRoot.visible = false;
    this.armsRoot.visible = false;
  }

  private box(
    parent: THREE.Object3D,
    material: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.bodyBox, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  private buildArms(): void {
    for (const side of [-1, 1] as const) {
      const root = new THREE.Group();
      root.position.set(side * 0.34, -0.52, -0.15);
      // Small gloves and short cuffs only — the arms are lifted into view for
      // vaults, mantles and wall runs, and stay out of the way while running.
      this.box(root, this.sleeveMaterial, 0.075, 0.07, 0.14, 0, 0, -0.07);
      this.box(root, this.gloveMaterial, 0.08, 0.07, 0.12, 0, -0.01, -0.19);
      const rest = new THREE.Euler(0.32, side * -0.18, side * -0.12);
      this.arms.push({
        root,
        side,
        rest,
      });
      root.rotation.copy(rest);
      this.armsRoot.add(root);
    }
  }

  private buildLegs(): void {
    for (const side of [-1, 1] as const) {
      const root = new THREE.Group();
      root.position.set(side * 0.14, 0.88, 0.02);
      this.box(root, this.pantMaterial, 0.16, 0.72, 0.18, 0, -0.36, 0);
      this.box(root, this.shoeMaterial, 0.17, 0.12, 0.31, 0, -0.76, -0.06);
      this.legs.push({ root });
      this.legsRoot.add(root);
    }
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  update(dt: number, player: PlayerController, reducedMotion: boolean): void {
    this.group.position.copy(player.position);
    this.group.rotation.y = player.yaw;

    const speed = player.horizontalSpeed;
    const moving = speed > 1;
    const motion = reducedMotion ? 0.25 : 1;

    if (player.grounded && moving && !player.isSliding) {
      this.phase += speed * dt * 1.7;
    }

    // Legs are only visible while looking sufficiently far down, and not while
    // sliding (where the camera is already at the ground).
    const lookingDown = player.pitch < -0.62;
    this.legsRoot.visible = lookingDown && !player.isSliding && player.mode !== 'vault';
    if (this.legsRoot.visible) {
      this.legsRoot.position.y = 0;
      const stride = motion * clamp(speed / 11, 0.25, 1) * 0.48;
      for (const leg of this.legs) {
        const swing = Math.sin(this.phase + (leg === this.legs[0] ? 0 : Math.PI)) * stride;
        leg.root.rotation.x = swing + (player.mode === 'air' ? -0.22 : 0);
      }
    }

    // Hands appear for specific moves so they communicate body position without
    // ever cluttering a normal running frame.
    const showArms =
      player.mode === 'wallrun' ||
      player.mode === 'vault' ||
      player.mode === 'mantle';
    this.armVisibility = damp(this.armVisibility, showArms ? 1 : 0, 9, dt);
    this.armsRoot.visible = this.armVisibility > 0.02;
    if (!this.armsRoot.visible) return;

    const lift =
      player.mode === 'vault' || player.mode === 'mantle'
        ? 0.34
        : player.mode === 'wallrun'
          ? 0.24
          : 0;
    this.armsRoot.position.set(0, player.eyeHeight - 0.14 + lift, 0);
    this.armsRoot.scale.setScalar(0.8 + this.armVisibility * 0.2);

    const bob = Math.sin(this.phase * 2) * 0.012;

    for (const arm of this.arms) {
      const target = arm.rest.clone();
      if (player.mode === 'wallrun') {
        target.x = 0.48;
        target.z = arm.side * (player.wallOnRight ? -0.65 : 0.52);
        target.y = arm.side * (player.wallOnRight ? -0.2 : 0.35);
      } else if (player.mode === 'vault' || player.mode === 'mantle') {
        const t = player.mode === 'vault' ? player.vaultProgress : player.mantleProgress;
        const reach = Math.sin(Math.min(1, t * 1.4) * Math.PI);
        target.x = 0.55 + reach * 0.5;
        target.y = arm.side * -0.2;
        target.z = arm.side * -0.14;
      } else if (player.isSliding) {
        target.x = 0.35;
        target.z = arm.side * -0.35;
      } else if (!player.grounded) {
        target.x = 0.18 + (arm.side > 0 ? -0.05 : 0.05);
        target.z = arm.side * -0.28;
      } else {
        target.x = 0.32;
        target.z = arm.side * -0.14;
      }
      arm.root.rotation.x = damp(arm.root.rotation.x, target.x, 14, dt);
      arm.root.rotation.y = damp(arm.root.rotation.y, target.y, 12, dt);
      arm.root.rotation.z = damp(arm.root.rotation.z, target.z, 12, dt);
    }

    this.armsRoot.position.y += (Math.abs(bob) - 0.008) * 0.6;
  }
}
