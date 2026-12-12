import { Player } from "./PlayerPhysics";
import { PlayerPhysics } from "./PlayerPhysics";
import { InputState } from "./Input";

/**
 * Orchestrates intent-driven parkour actions each tick (vault, mantle).
 * Wall-run attach and slide trigger are inside PlayerPhysics since they
 * depend on fine-grained state timing per-tick.
 */
export class ParkourSystem {
  private lastVaultCheckAt = -Infinity;
  private interactHeldFor = 0;

  constructor(private player: Player, private physics: PlayerPhysics) {}

  tick(dt: number, input: InputState, _now: number): void {
    const p = this.player;
    if (p.state === "vault" || p.state === "mantle") return;

    // Manual vault/interact: on press, try vault then mantle.
    if (input.interactPressed) {
      if (!this.physics.tryVault()) {
        this.physics.tryMantle();
      }
    }

    // Auto vault when sprinting into a small obstacle.
    if (input.sprint && input.forward && p.grounded && p.horizontalSpeed() > 5) {
      // throttle to avoid repeated vault spam
      if (p.stateTime - this.lastVaultCheckAt > 0.1) {
        this.lastVaultCheckAt = p.stateTime;
        this.physics.tryVault();
      }
    }

    // Track interact hold (for a future UI hint)
    if (input.interact) this.interactHeldFor += dt;
    else this.interactHeldFor = 0;
  }
}
