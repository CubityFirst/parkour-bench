import { PlayerPhysics } from './PlayerPhysics';

/** Derives a short contextual hint label from current movement state, for the HUD. */
export function describeState(physics: PlayerPhysics): string {
  if (physics.mantling) return 'MANTLING';
  if (physics.vaulting) return 'VAULTING';
  if (physics.wallRunning !== 0) return 'WALL RUNNING';
  if (physics.sliding) return 'SLIDING';
  if (!physics.grounded) return 'AIRBORNE';
  if (physics.horizontalSpeed > 7) return 'SPRINTING';
  if (physics.horizontalSpeed > 0.5) return 'RUNNING';
  return '';
}
