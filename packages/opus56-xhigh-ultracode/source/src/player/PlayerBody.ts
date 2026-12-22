import * as THREE from 'three';
import type { Materials } from '../render/Materials';
import { canvasTexture, gray } from '../render/textures';
import { clamp, damp, lerp, smoothstep, wrapAngle } from '../util/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Zipline } from '../world/types';
import { BodyPose, LEFT, PoseBlender, RIGHT, SIDES } from './body/BodyPose';
import { buildBodyGeometry } from './body/bodyMesh';
import { Contacts, type CablePoint, type Edge } from './body/contacts';
import { interpolatedStride } from './body/gait';
import {
  airPose,
  groundPose,
  keepFeetAbove,
  keepHandsAbove,
  mantlePose,
  slidePose,
  vaultPose,
  wallRunPose,
  zipPose,
  type PoseInput,
} from './body/poses';
import { Rig, type HeadPlacement, type TrolleyPlacement } from './body/Rig';
import type { PlayerController, PlayerEvent, PlayerStateName } from './PlayerController';
import { TUNING } from './tuning';

const POSES: Record<PlayerStateName, (pose: BodyPose, input: PoseInput) => void> = {
  ground: groundPose,
  air: airPose,
  slide: slidePose,
  wallRun: wallRunPose,
  vault: vaultPose,
  mantle: mantlePose,
  zip: zipPose,
};

/** How fast the body flows into each move (rad/s of the blend). Grabs are quick, landings softer. */
const BLEND_RATE: Record<PlayerStateName, number> = {
  ground: 15,
  air: 12,
  slide: 13,
  wallRun: 14,
  vault: 25,
  mantle: 24,
  zip: 15,
};

/** The hips turn this far towards the running direction before the legs cross over instead. */
const MAX_HIP_TURN = 0.85;
/** Standing still, the feet follow once the view has turned this far. */
const IDLE_TURN = 0.55;
/** From the wrist to the tips of the bent fingers. */
const HAND_LENGTH = 0.17;
/** The trolley rolls this far in front of the eyes, where the hands can hold it in view. */
const TROLLEY_AHEAD = 0.4;

/**
 * The runner's own body: arms, legs and torso as seen from the camera, plus the full-body shadow.
 *
 * Every frame the current move describes a target pose, PoseBlender smooths the switch from the
 * previous move, and Rig solves the joints. The body is one skinned mesh per material, and a coarse
 * third one (with a head) that only shows up in the shadow map.
 */
export class PlayerBody {
  readonly group = new THREE.Group();

  private readonly rig = new Rig();
  private readonly contacts: Contacts;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly pose = new BodyPose();
  private readonly blender = new PoseBlender();

  private state: PlayerStateName | null = null;
  private yaw: number | null = null;
  private time = 0;
  private brace = 0;
  private braceTime = Infinity;
  private readonly edge: Edge = { x: 0, y: 0, z: 0, nx: 0, nz: 1 };
  private readonly cable: CablePoint = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1 };
  private readonly feet = new THREE.Vector3();

  private readonly input: PoseInput = {
    eye: new THREE.Vector3(),
    neck: new THREE.Vector3(),
    time: 0,
    stateTime: 0,
    progress: 0,
    stride: 0,
    speed: 0,
    verticalSpeed: 0,
    travel: 0,
    brace: 0,
    shuffle: 0,
    shuffleLift: 0,
    ground: [0, 0],
    wallSide: RIGHT,
    wallNormal: new THREE.Vector3(-1, 0, 0),
    wallDistance: TUNING.body.radius,
    edge: new THREE.Vector3(),
    edgeInward: new THREE.Vector3(0, 0, -1),
    trolley: new THREE.Vector3(),
  };
  private readonly head: HeadPlacement = { eye: this.input.eye, neck: this.input.neck, yaw: 0, pitch: 0 };
  private readonly trolley: TrolleyPlacement = {
    position: this.input.trolley,
    direction: new THREE.Vector3(0, 0, -1),
    scale: 0,
  };

  /** `world` and `ziplines` let hands and feet find the walls, edges and cables they touch. */
  constructor(materials: Materials, world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.contacts = new Contacts(world, ziplines);
    const { cloth, gear, shadow } = buildBodyGeometry(this.rig.rest);
    const weave = materials.track(
      canvasTexture(128, 128, { x: 0.064, y: 0.064 }, 71, (ctx, { w, h }, random) => {
        ctx.fillStyle = gray(0.97);
        ctx.fillRect(0, 0, w, h);
        // Fine vertical ribs with a little irregularity, like jersey seen up close.
        for (let x = 0; x < w; x += 8) {
          ctx.fillStyle = gray(0.62, 0.42);
          ctx.fillRect(x, 0, 3, h);
          for (let y = 0; y < h; y += 4) {
            ctx.fillStyle = gray(random(), 0.1);
            ctx.fillRect(x, y, 8, 2);
          }
        }
      }),
    );
    this.addMesh(cloth, materials.standard({ map: weave, roughness: 0.94 }));
    this.addMesh(gear, materials.standard({ roughness: 0.58 }));
    // Writes neither colour nor depth: invisible to the camera, but the sun still sees it.
    const unseen = materials.own(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    const proxy = this.addMesh(shadow, unseen);
    proxy.castShadow = true;
    proxy.receiveShadow = false;
  }

  private addMesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.SkinnedMesh {
    const mesh = new THREE.SkinnedMesh(geometry, material);
    // The rig works in the frame of the group, so the skin needs no extra bind transform.
    mesh.bindMode = THREE.DetachedBindMode;
    mesh.bind(this.rig.skeleton, new THREE.Matrix4());
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.geometries.push(geometry);
    this.group.add(mesh);
    return mesh;
  }

  /** Forget the past, e.g. after a respawn: the next pose is shown without any blending. */
  reset(): void {
    this.state = null;
    this.yaw = null;
    this.brace = 0;
    this.braceTime = Infinity;
    this.trolley.scale = 0;
    this.blender.reset();
  }

  handleEvent(event: PlayerEvent): void {
    if (event.type !== 'land') return;
    this.brace = lerp(0.12, 1, smoothstep(event.impact, 10.5, 17));
    this.braceTime = 0;
  }

  /**
   * Called after the camera was updated for this frame.
   * @param alpha blend factor between the previous and the current physics step
   */
  update(dt: number, player: PlayerController, camera: THREE.PerspectiveCamera, reducedMotion: boolean, alpha = 1): void {
    if (!this.group.visible) return;
    this.time += dt;
    this.feet.set(
      lerp(player.previousPosition.x, player.position.x, alpha),
      lerp(player.previousPosition.y, player.position.y, alpha),
      lerp(player.previousPosition.z, player.position.z, alpha),
    );
    const switched = player.state !== this.state;
    if (switched) this.enter(player, camera.rotation.y);
    this.state = player.state;

    const yaw = this.turnHips(dt, player, camera.rotation.y);
    this.group.position.copy(this.feet);
    this.group.rotation.y = yaw;
    this.gatherInput(dt, player, camera, yaw, alpha);
    if (reducedMotion) this.input.shuffleLift *= 0.5;

    POSES[player.state](this.pose, this.input);
    if (switched) this.blender.switchTo(this.pose, BLEND_RATE[player.state]);
    this.blender.apply(this.pose, dt);
    if (player.grounded) keepFeetAbove(this.pose, this.input.ground);
    if (player.state === 'vault' || player.state === 'mantle') keepHandsAbove(this.pose, this.input);
    if (player.state === 'air' || player.state === 'ground') this.keepHandsOffWalls(yaw);
    this.trolley.scale = clamp(this.pose.chest.z * 1.15, 0, 1);
    this.rig.solve(this.pose, this.head, this.trolley);
  }

  /** Looks up what the hands will hold on to when a guided move starts. */
  private enter(player: PlayerController, viewYaw: number): void {
    const { edge } = this;
    if (player.state === 'vault' || player.state === 'mantle') {
      const vaulting = player.state === 'vault';
      const yaw = vaulting ? headingYaw(player) : viewYaw;
      const found = this.contacts.findEdge(player.position, yaw, vaulting ? 3.2 : 1.3, vaulting ? 0 : 0.9, edge);
      if (found) return;
      // Nothing there any more (a very slow frame): reach for where the obstacle must have been.
      edge.nx = Math.sin(yaw);
      edge.nz = Math.cos(yaw);
      edge.x = player.position.x - edge.nx * 0.5;
      edge.y = player.position.y + (vaulting ? 0 : 0.8);
      edge.z = player.position.z - edge.nz * 0.5;
    }
  }

  /** Yaw of the hips: along the movement, but never twisted too far away from the view. */
  private turnHips(dt: number, player: PlayerController, viewYaw: number): number {
    const { state, speed } = player;
    const heading = headingYaw(player);
    let target = this.yaw ?? viewYaw;
    let rate = 13;
    if (state === 'mantle') target = Math.atan2(this.edge.nx, this.edge.nz);
    else if (state === 'vault' || state === 'slide' || state === 'zip' || state === 'wallRun') target = heading;
    else if (speed > 0.7) {
      let away = wrapAngle(heading - viewYaw);
      // Backpedalling: the hips keep facing forward.
      if (Math.abs(away) > 1.9) away = wrapAngle(away + Math.PI);
      target = viewYaw + clamp(away, -MAX_HIP_TURN, MAX_HIP_TURN);
    } else {
      const away = wrapAngle(viewYaw - target);
      if (Math.abs(away) > IDLE_TURN) target = viewYaw - Math.sign(away) * IDLE_TURN * 0.98;
      rate = 9;
    }
    const previous = this.yaw ?? target;
    const next = wrapAngle(previous + wrapAngle(target - previous) * (1 - Math.exp(-rate * dt)));
    // Turning on the spot takes small steps.
    const turned = Math.abs(wrapAngle(next - previous));
    const { input } = this;
    const turning = dt > 0 && speed < 0.7 ? smoothstep(turned / dt, 0.15, 1.6) : 0;
    input.shuffleLift = damp(input.shuffleLift, turning, 14, dt);
    input.shuffle += turned / 0.42;
    this.yaw = next;
    return next;
  }

  /** Close to a wall, the hands stay in front of it: pulled in, with the fingers up. */
  private keepHandsOffWalls(yaw: number): void {
    const { feet } = this;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    for (const side of SIDES) {
      const { wrist, fingers } = this.pose.arms[side];
      const reach = Math.hypot(wrist.x, wrist.z);
      if (reach < 0.05) continue;
      const [dx, dz] = [wrist.x / reach, wrist.z / reach];
      const wanted = reach + HAND_LENGTH;
      const height = feet.y + wrist.y;
      const free = this.contacts.clearance(feet.x, height, feet.z, dx * cos + dz * sin, dz * cos - dx * sin, wanted + 0.1);
      const excess = Math.min(reach - 0.05, wanted + 0.05 - free);
      if (excess <= 0) continue;
      wrist.x -= dx * excess;
      wrist.z -= dz * excess;
      fingers.lerp(UP, smoothstep(excess, 0, 0.2) * 0.9).normalize();
    }
  }

  /** Everything the poses need, converted from the world to the frame of the hips. */
  private gatherInput(dt: number, player: PlayerController, camera: THREE.PerspectiveCamera, yaw: number, alpha: number): void {
    const { input, feet, edge, cable } = this;
    const { x: viewPitch, y: viewYaw } = camera.rotation;
    input.time = this.time;
    input.stateTime = player.stateTime;
    input.progress = player.moveProgress;
    input.stride = interpolatedStride(player, alpha);
    input.speed = player.speed;
    input.verticalSpeed = player.velocity.y;
    input.travel = player.speed > 0.7 ? wrapAngle(headingYaw(player) - yaw) : 0;

    this.braceTime += dt;
    input.brace = this.brace * (1 - smoothstep(this.braceTime, 0.16 + this.brace * 0.12, 0.36 + this.brace * 0.3));

    // The neck sits behind the eyes, and moves back and up when the head tips forward.
    this.toBody(camera.position, yaw, input.eye);
    const look = viewYaw - yaw;
    const down = Math.sin(Math.max(0, -viewPitch));
    const back = 0.08 + 0.13 * down;
    input.neck.set(Math.sin(look) * back, -0.185 + 0.045 * down, Math.cos(look) * back).add(input.eye);
    this.head.yaw = look;
    this.head.pitch = viewPitch;

    for (const side of SIDES) {
      const ankle = this.pose.legs[side].ankle;
      const x = feet.x + ankle.x * Math.cos(yaw) + ankle.z * Math.sin(yaw);
      const z = feet.z - ankle.x * Math.sin(yaw) + ankle.z * Math.cos(yaw);
      const height = player.state === 'ground' ? this.contacts.groundOffset(x, feet.y, z) : 0;
      input.ground[side] = damp(input.ground[side], height, 18, dt);
    }

    if (player.state === 'wallRun') {
      const { wallNormalX: nx, wallNormalZ: nz } = player;
      input.wallSide = player.wallSide > 0 ? RIGHT : LEFT;
      this.turnToBody(nx, 0, nz, yaw, input.wallNormal);
      const distance = this.contacts.wallDistance(feet, nx, nz, TUNING.body.radius + 0.06);
      input.wallDistance = distance;
    } else if (player.state === 'vault' || player.state === 'mantle') {
      this.toBody(edge, yaw, input.edge);
      this.turnToBody(-edge.nx, 0, -edge.nz, yaw, input.edgeInward);
    } else if (player.state === 'zip') {
      hangingPoint.set(feet.x, feet.y + TUNING.zip.hang, feet.z);
      this.contacts.cableNear(hangingPoint, TROLLEY_AHEAD, cable);
    }
    if (this.trolley.scale > 0 || player.state === 'zip') {
      this.toBody(cable, yaw, input.trolley);
      this.turnToBody(cable.dx, cable.dy, cable.dz, yaw, this.trolley.direction);
    }
  }

  private toBody(point: { x: number; y: number; z: number }, yaw: number, out: THREE.Vector3): void {
    const { feet } = this;
    this.turnToBody(point.x - feet.x, point.y - feet.y, point.z - feet.z, yaw, out);
  }

  private turnToBody(x: number, y: number, z: number, yaw: number, out: THREE.Vector3): void {
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    out.set(x * cos - z * sin, y, x * sin + z * cos);
  }

  dispose(): void {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.rig.dispose();
  }
}

const hangingPoint = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function headingYaw(player: PlayerController): number {
  return Math.atan2(-player.headingX, -player.headingZ);
}
