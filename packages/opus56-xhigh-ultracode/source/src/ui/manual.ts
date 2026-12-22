/** The contents of the Controls screen. */

export interface KeyBinding {
  keys: string[];
  /** True if any one of the keys does it, rather than all of them together. */
  either?: boolean;
  action: string;
}

export const KEY_BINDINGS: readonly KeyBinding[] = [
  { keys: ['W', 'A', 'S', 'D'], action: 'Move' },
  { keys: ['Mouse'], action: 'Look around' },
  { keys: ['Shift'], action: 'Sprint' },
  { keys: ['Space'], action: 'Jump' },
  { keys: ['C', 'Ctrl'], either: true, action: 'Slide' },
  { keys: ['E'], action: 'Vault, interact' },
  { keys: ['R'], action: 'Restart from checkpoint' },
  { keys: ['Esc'], action: 'Pause, free the mouse' },
];

export const TECHNIQUES: readonly { name: string; text: string }[] = [
  {
    name: 'Slide',
    text: 'Hold C at a sprint. C is safer than Ctrl in a browser window, where Ctrl+W closes the tab.',
  },
  { name: 'Vault', text: 'Press E just before a waist-high obstacle. You keep your speed.' },
  { name: 'Wall run', text: 'Jump along a red wall and hold W. Press Space to leap off before you slip.' },
  { name: 'Climb', text: 'Jump at a ledge and hold W. If your hands reach it, you pull yourself up.' },
  { name: 'Cable', text: 'Jump at it and you catch it. Space lets go early.' },
];
