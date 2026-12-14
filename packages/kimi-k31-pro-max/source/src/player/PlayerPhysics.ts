export const PLAYER_RADIUS = 0.34;
export const STANDING_HEIGHT = 1.8;
export const SLIDING_HEIGHT = 0.84;
export const WALK_SPEED = 7.2;
export const SPRINT_SPEED = 11.8;
export const JUMP_SPEED = 8.35;
export const GRAVITY = 24;

export function approach(current: number, target: number, amount: number): number {
  if (current < target) return Math.min(current + amount, target);
  return Math.max(current - amount, target);
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds - minutes * 60;
  return `${String(minutes).padStart(2, '0')}:${remaining.toFixed(2).padStart(5, '0')}`;
}
