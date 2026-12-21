import type { Vector3 } from 'three';
import type { HintGoal, HintSpec } from '../world/Level.ts';

/**
 * Decides which control hint to show. A hint appears where it is needed and is
 * gone for good once the player has done what it says.
 */
export class HintGuide {
  current: HintSpec | null = null;
  private readonly hints: readonly HintSpec[];
  private readonly learned = new Set<HintSpec>();

  constructor(hints: readonly HintSpec[]) {
    this.hints = hints;
  }

  update({ x, z }: Vector3): void {
    this.current =
      this.hints.find(({ area }) => x >= area[0] && x <= area[1] && z >= area[2] && z <= area[3]) ?? null;
    if (this.current && this.learned.has(this.current)) this.current = null;
  }

  /** Tells the guide what the player just did. */
  note(goal: HintGoal): void {
    if (this.current?.goal !== goal) return;
    this.learned.add(this.current);
    this.current = null;
  }
}
