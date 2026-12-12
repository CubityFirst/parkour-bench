export enum PlayerMode {
  Ground = "ground",
  Air = "air",
  Slide = "slide",
  WallRun = "wallrun",
  Mantle = "mantle",
  Vault = "vault",
}

export interface SoundHooks {
  jump(): void;
  land(strength: number): void;
  slide(on: boolean): void;
  wallrun(on: boolean): void;
  vault(): void;
  footstep(): void;
  checkpoint(): void;
}
