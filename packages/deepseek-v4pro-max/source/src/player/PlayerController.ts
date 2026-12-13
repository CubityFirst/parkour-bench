import { Input } from "../input/Input";
import {
  PlayerPhysics,
  ControlState,
  PhysEvent,
} from "./PlayerPhysics";
import { ParkourSystem, ParkourEvent } from "./ParkourSystem";
import { FirstPersonCamera } from "./FirstPersonCamera";
import { RunnerBody } from "./RunnerBody";
import { CollisionWorld } from "../world/CollisionWorld";
import { V3, v3 } from "../util/vec";

export type AnyMoveEvent = PhysEvent | ParkourEvent;

/** Binds input to the simulated runner: builds intents, steps physics,
 *  triggers scripted parkour moves and drives the camera + body. */
export class PlayerController {
  physics = new PlayerPhysics();
  parkour = new ParkourSystem();
  camera = new FirstPersonCamera();
  body = new RunnerBody();

  private lastWallSide = 0;

  constructor(private world: CollisionWorld) {}

  spawn(pos: V3, faceX: number, faceZ: number): void {
    this.physics.teleport(pos);
    this.camera.face(faceX, faceZ);
    this.camera.resetSmoothing(this.physics.eye);
  }

  /** Return current feet position (fresh copy). */
  feet(): V3 {
    return v3(this.physics.pos.x, this.physics.pos.y, this.physics.pos.z);
  }

  step(dt: number, input: Input): AnyMoveEvent[] {
    const p = this.physics;
    const look = input.takeMouse();

    const camF = this.camera.forward();
    const camR = this.camera.right();

    // --- wish vector ------------------------------------------------------
    let wishX = 0;
    let wishZ = 0;
    let strafeX = 0;
    if (input.isDown("KeyW")) {
      wishX += camF.x;
      wishZ += camF.z;
    }
    if (input.isDown("KeyS")) {
      wishX -= camF.x;
      wishZ -= camF.z;
    }
    if (input.isDown("KeyD")) {
      wishX += camR.x;
      wishZ += camR.z;
      strafeX += 1;
    }
    if (input.isDown("KeyA")) {
      wishX -= camR.x;
      wishZ -= camR.z;
      strafeX -= 1;
    }

    const ctrl: ControlState = {
      wishX,
      wishZ,
      sprint: input.isDown("ShiftLeft") || input.isDown("ShiftRight"),
      jump: input.wasPressed("Space"),
      jumpHeld: input.isDown("Space"),
      slide:
        input.isDown("ControlLeft") ||
        input.isDown("ControlRight") ||
        input.isDown("KeyC"),
    };

    // --- step ----------------------------------------------------------------
    const events: AnyMoveEvent[] = [];
    events.push(...p.step(dt, ctrl, this.world));
    events.push(...this.parkour.tick(dt, p));

    // Vault on E.
    if (input.wasPressed("KeyE") && !this.parkour.active && !p.scripted) {
      const cand = this.parkour.findVault(p, this.world, camF.x, camF.z);
      if (cand) {
        this.parkour.startVault(p, cand);
        this.body.nudge("vault");
        events.push({ type: "vaultStart" } satisfies ParkourEvent);
      }
    }

    // Automatic ledge grab while falling.
    if (!this.parkour.active && !p.scripted && !p.onGround) {
      const ledge = this.parkour.detectLedge(p, this.world);
      if (ledge) {
        this.parkour.startMantle(p, ledge);
        this.body.nudge("mantle");
        events.push({ type: "mantleStart" } satisfies ParkourEvent);
      }
    }

    // --- camera --------------------------------------------------------------
    for (const ev of events) {
      if (ev.type === "land" && "impact" in ev) this.camera.land(ev.impact);
      if (ev.type === "wallrunStart" && "side" in ev) this.lastWallSide = ev.side;
      if (ev.type === "wallrunEnd") this.lastWallSide = 0;
      if (ev.type === "vaultStart") this.camera.vaultAnim();
    }

    const wallSide = p.wallRun ? this.lastWallSide : 0;
    this.camera.update(dt, p, look, { strafeX, wallrunSide: wallSide });
    this.body.update(dt, p, wallSide);

    return events;
  }

  /** True while there is a vaultable obstacle within reach (for hints). */
  vaultAvailable(): boolean {
    const p = this.physics;
    if (p.scripted || !p.onGround) return false;
    const f = this.camera.forward();
    return this.parkour.findVault(p, this.world, f.x, f.z) !== null;
  }
}
