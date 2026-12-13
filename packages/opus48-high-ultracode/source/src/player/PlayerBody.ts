import * as THREE from 'three';
import { CONFIG } from '../config';
import type { PlayerController } from './PlayerController';

/**
 * Subtle first-person body: two low-poly arms parented to the camera. They sway
 * while sprinting, dip on landing and swing up during a vault/mantle. Kept low
 * in the view so they never obstruct the player's sight-line.
 *
 * This is purely cosmetic and reads the player's kinematic state each frame.
 */
export interface PlayerBody {
  group: THREE.Group;
  update(player: PlayerController, dt: number, reduceMotion: boolean): void;
  triggerVault(): void;
  pulse(amount: number): void;
  dispose(): void;
}

export function createPlayerBody(): PlayerBody {
  const group = new THREE.Group();
  // Arms sit near the bottom of the view, angled inward like a runner's arms.
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.8 });
  const sleeve = new THREE.MeshStandardMaterial({ color: 0xe8ebef, roughness: 0.9 });

  const armGeo = new THREE.CapsuleGeometry(0.075, 0.42, 4, 8);
  const handGeo = new THREE.BoxGeometry(0.12, 0.09, 0.16);

  const makeArm = (side: number): THREE.Group => {
    const arm = new THREE.Group();
    const upper = new THREE.Mesh(armGeo, sleeve);
    upper.rotation.x = -1.15;
    upper.position.set(0, -0.05, -0.18);
    arm.add(upper);
    const hand = new THREE.Mesh(handGeo, skin);
    hand.position.set(0, -0.12, -0.42);
    arm.add(hand);
    arm.position.set(0.21 * side, -0.42, -0.34);
    arm.rotation.z = -0.15 * side;
    group.add(arm);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.renderOrder = 10;

  let swayPhase = 0;
  let vaultT = 0; // 0..1 animation progress, 0 = idle
  let vaultActive = false;
  let landDip = 0;

  const baseLeftY = leftArm.position.y;
  const baseRightY = rightArm.position.y;
  const baseZ = -0.34;

  return {
    group,
    dispose() {
      armGeo.dispose();
      handGeo.dispose();
      skin.dispose();
      sleeve.dispose();
    },
    triggerVault() {
      vaultActive = true;
      vaultT = 0;
    },
    pulse(amount: number) {
      landDip = Math.max(landDip, amount * 0.12);
    },
    update(player: PlayerController, dt: number, reduceMotion: boolean) {
      const speed = Math.hypot(player.velocity.x, player.velocity.z);
      const moving = player.state === 'ground' && speed > 1;

      // Sprint sway.
      let swayL = 0;
      let swayR = 0;
      if (!reduceMotion && moving) {
        const rate = 6 + speed * 0.7;
        swayPhase += dt * rate;
        const amp = 0.05 + Math.min(speed, CONFIG.SPRINT_SPEED) * 0.006;
        swayL = Math.sin(swayPhase) * amp;
        swayR = Math.sin(swayPhase + Math.PI) * amp;
      } else {
        swayPhase += dt * 2;
      }

      landDip = THREE.MathUtils.damp(landDip, 0, 8, dt);

      // Vault animation: arms swing up and forward, then settle.
      let vaultLift = 0;
      let vaultFwd = 0;
      if (vaultActive) {
        vaultT += dt / CONFIG.VAULT_DURATION;
        const t = THREE.MathUtils.clamp(vaultT, 0, 1);
        const arc = Math.sin(t * Math.PI);
        vaultLift = arc * 0.3;
        vaultFwd = arc * 0.18;
        if (t >= 1) vaultActive = false;
      }

      leftArm.position.y = baseLeftY + swayL - landDip + vaultLift;
      rightArm.position.y = baseRightY + swayR - landDip + vaultLift;
      leftArm.position.z = baseZ - vaultFwd;
      rightArm.position.z = baseZ - vaultFwd;

      // Hide arms when essentially idle & standing, to reduce clutter.
      const idle = !moving && !vaultActive && player.state === 'ground' && speed < 0.4;
      group.visible = !idle;
    },
  };
}
