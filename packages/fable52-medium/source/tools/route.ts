/** Scripted bot route shared by the headless simulation and the headless browser test. */
export interface Rule {
  /** Applies while d is in [from, to). */
  from: number;
  to: number;
  /** Lateral position to steer towards. */
  x?: number;
  jump?: boolean;
  slide?: boolean;
  interact?: boolean;
}

// Steering targets and actions along the course (d = distance along -Z).
export const RULES: Rule[] = [
  { from: -10, to: 30, x: 0 },
  { from: 11.6, to: 12.4, interact: true },
  { from: 21, to: 28.5, slide: true },
  { from: 39.2, to: 41, jump: true },
  { from: 43, to: 64, x: 1 },
  { from: 61.2, to: 64, jump: true },
  { from: 64, to: 86, x: 4.5 },
  { from: 83.2, to: 86, jump: true },
  { from: 86, to: 117, x: 5 },
  { from: 117, to: 130, x: 5 },
  { from: 122.5, to: 129.5, slide: true },
  { from: 130, to: 140.5, x: 3.5 },
  { from: 133.5, to: 140.5, slide: true },
  { from: 140.5, to: 150.5, x: 7 },
  { from: 144, to: 150.5, slide: true },
  { from: 150.5, to: 185, x: 11.45 },
  { from: 159.0, to: 159.6, jump: true },
  { from: 185, to: 204, x: 6 },
  { from: 185.6, to: 186.4, interact: true },
  { from: 199.2, to: 202, jump: true },
  { from: 204, to: 240, x: 1.5 },
  { from: 217.0, to: 217.6, jump: true },
  { from: 240, to: 250, x: 4.5 },
  { from: 241, to: 247.5, slide: true },
  { from: 250, to: 276, x: 6 },
  { from: 254.2, to: 256, jump: true },
  { from: 273.2, to: 276, jump: true },
  { from: 276, to: 312, x: 5 },
  { from: 291.2, to: 294, jump: true },
  { from: 300.4, to: 301.2, interact: true },
  { from: 309.2, to: 312, jump: true },
  { from: 312, to: 400, x: 4 },
];
