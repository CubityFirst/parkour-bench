/**
 * ROOFTOP FLOW art direction: a sun-bleached harbour city at golden morning.
 * Warm ivory concrete, sea-green glass, a soft peach horizon under a deep teal-blue sky,
 * and ONE vivid guide colour ("flow line" emerald) reserved for traversal objects.
 * This is the game's own identity - keep every colour decision routed through this file.
 */
export const Palette = {
  // Architecture
  roof: 0xf4efe4, // warm ivory rooftop
  concrete: 0xd9d2c4, // sand concrete
  wall: 0xece6d8,
  trim: 0xc9c3b6,
  metal: 0xa9adb0,
  dark: 0x3a3f44,

  // Glass towers
  glass: 0x3f8f8c, // sea-green tint
  glassDeep: 0x1f5d63,

  // The guide colour. Used ONLY on things the player should run at.
  accent: 0x00c27a, // flow-line emerald
  accentBright: 0x2bffa5,
  accentDark: 0x008a58,

  // Atmosphere
  skyZenith: 0x1f6fb8,
  skyMid: 0x7fc4e8,
  skyHorizon: 0xffe2c2, // peach haze
  fog: 0xf3e3d0,
  sun: 0xfff1d6,
  hemiSky: 0xbfe0ff,
  hemiGround: 0xe8d9c0,

  // UI
  uiInk: '#14181c',
  uiPaper: '#f6f2ea',
  uiGrey: '#8a8f94',
  uiAccent: '#00c27a',
} as const;
