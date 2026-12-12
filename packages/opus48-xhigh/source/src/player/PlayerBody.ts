import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  MathUtils,
} from 'three';

/**
 * PlayerBody - subtle first-person body feedback.
 *
 * - Legs live in world space at the player's feet (oriented by yaw) so that
 *   looking down actually reveals them, and they swing/extend with movement
 *   (echoing the reference shot of legs flung forward mid-jump).
 * - Hands live in view space (children of the camera) and only appear during
 *   vault / mantle, reaching toward the ledge.
 *
 * Deliberately lightweight: a handful of shared-material boxes, no skinning.
 */
export class PlayerBody {
  private legs: Group;
  private leftLeg: Group;
  private rightLeg: Group;
  private hands: Group;
  private leftHand: Mesh;
  private rightHand: Mesh;

  private legsOpacity = 0;
  private handsOpacity = 0;
  private swingPhase = 0;

  private legMat: MeshStandardMaterial;
  private shoeMat: MeshStandardMaterial;
  private handMat: MeshStandardMaterial;

  constructor(scene: Scene, camera: PerspectiveCamera) {
    this.legMat = new MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.8, metalness: 0, transparent: true, opacity: 0 });
    this.shoeMat = new MeshStandardMaterial({ color: 0xe8352c, roughness: 0.5, metalness: 0, transparent: true, opacity: 0 });
    this.handMat = new MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.75, metalness: 0, transparent: true, opacity: 0 });

    // ---- legs (world space) ----
    this.legs = new Group();
    this.leftLeg = this.buildLeg();
    this.rightLeg = this.buildLeg();
    this.leftLeg.position.set(-0.17, 0, 0);
    this.rightLeg.position.set(0.17, 0, 0);
    this.legs.add(this.leftLeg, this.rightLeg);
    this.legs.renderOrder = 2;
    scene.add(this.legs);

    // ---- hands (view space) ----
    this.hands = new Group();
    const handGeo = new BoxGeometry(0.1, 0.1, 0.26);
    this.leftHand = new Mesh(handGeo, this.handMat);
    this.rightHand = new Mesh(handGeo, this.handMat);
    this.leftHand.position.set(-0.22, -0.26, -0.5);
    this.rightHand.position.set(0.22, -0.26, -0.5);
    this.leftHand.rotation.x = -0.5;
    this.rightHand.rotation.x = -0.5;
    this.hands.add(this.leftHand, this.rightHand);
    this.hands.renderOrder = 3;
    camera.add(this.hands);
  }

  private buildLeg(): Group {
    const leg = new Group();
    // thigh pivots at the hip (top), extends downward
    const thigh = new Mesh(new BoxGeometry(0.14, 0.52, 0.16), this.legMat);
    thigh.position.y = -0.26;
    const shin = new Mesh(new BoxGeometry(0.12, 0.5, 0.14), this.legMat);
    shin.position.y = -0.76;
    const shoe = new Mesh(new BoxGeometry(0.14, 0.1, 0.26), this.shoeMat);
    shoe.position.set(0, -1.0, 0.06);
    leg.add(thigh, shin, shoe);
    return leg;
  }

  update(
    dt: number,
    state: {
      feet: Vector3;
      yaw: number;
      pitch: number;
      speed: number;
      grounded: boolean;
      sprinting: boolean;
      reaching: number; // 0..1 vault/mantle reach amount
    },
  ) {
    // Legs: visible when looking down or airborne, hidden when standing tall.
    const lookDown = MathUtils.clamp((-state.pitch - 0.25) / 0.6, 0, 1);
    const airborne = state.grounded ? 0 : 1;
    const legTarget = Math.max(lookDown, airborne * 0.85);
    this.legsOpacity = MathUtils.damp(this.legsOpacity, legTarget, 10, dt);

    this.legMat.opacity = this.legsOpacity;
    this.shoeMat.opacity = this.legsOpacity;
    this.legs.visible = this.legsOpacity > 0.01;

    if (this.legs.visible) {
      // Hip sits below the eye; follow the player and yaw.
      this.legs.position.set(state.feet.x, state.feet.y + 0.95, state.feet.z);
      this.legs.rotation.y = state.yaw;

      // Running swing, or extend forward when airborne.
      const speedN = MathUtils.clamp(state.speed / 11, 0, 1);
      this.swingPhase += dt * (6 + speedN * 8);
      if (state.grounded) {
        const swing = Math.sin(this.swingPhase) * (0.3 + speedN * 0.5);
        this.leftLeg.rotation.x = swing;
        this.rightLeg.rotation.x = -swing;
      } else {
        // flung forward (knees up) in the air
        const target = 0.9;
        this.leftLeg.rotation.x = MathUtils.damp(this.leftLeg.rotation.x, target, 8, dt);
        this.rightLeg.rotation.x = MathUtils.damp(this.rightLeg.rotation.x, target * 0.8, 8, dt);
      }
    }

    // Hands: only while reaching (vault / mantle).
    this.handsOpacity = MathUtils.damp(this.handsOpacity, state.reaching, 14, dt);
    this.handMat.opacity = this.handsOpacity;
    this.hands.visible = this.handsOpacity > 0.02;
    if (this.hands.visible) {
      const reach = state.reaching;
      this.leftHand.position.set(-0.22 + reach * 0.08, -0.26 + reach * 0.16, -0.5 - reach * 0.22);
      this.rightHand.position.set(0.22 - reach * 0.08, -0.26 + reach * 0.16, -0.5 - reach * 0.22);
    }
  }
}
