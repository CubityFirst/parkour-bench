/**
 * The intended line through SKYLINE DISTRICT, as waypoints plus the key
 * presses a player would make. Used by the headless completability test.
 */
export const ROUTE = [
  {
    name: 'S1 warm-up: sprint, auto-vault, slide, gap jump',
    waypoints: [[12, 0], [22, 0], [36, 0], [44, 0], [56, 0]],
    actions: [
      { key: 'ControlLeft', at: [25.0, 26.4], hold: 0.75 },
      { key: 'Space', at: [45.0, 45.9], hold: 0.25 },
    ],
    timeout: 30,
  },
  {
    name: 'S2 rooftop jumps: 6 m flat, 5 m up, 6 m down',
    waypoints: [[66, 1], [73, 2], [84, 5], [96, 5], [100.5, 5], [112, 5]],
    actions: [
      { key: 'Space', at: [75.0, 75.9], hold: 0.25 },
      { key: 'ControlLeft', at: [87.6, 88.8], hold: 0.8 },
      { key: 'Space', at: [100.0, 100.9], hold: 0.25 },
    ],
    timeout: 40,
  },
  {
    name: 'S3 vent field: four slides, then the runway',
    waypoints: [[124, 6], [140, 7], [152, 7], [162, 7], [172, 7], [179, 6], [186, 5.5], [192, 5.5]],
    actions: [
      { key: 'Space', at: [127.0, 127.9], hold: 0.25 },
      { key: 'ControlLeft', at: [142.8, 143.6], hold: 0.5 },
      { key: 'ControlLeft', at: [152.8, 153.6], hold: 0.5 },
      { key: 'ControlLeft', at: [162.8, 163.6], hold: 0.5 },
      { key: 'ControlLeft', at: [170.8, 171.6], hold: 0.5 },
    ],
    tolerance: 1.8,
    timeout: 50,
  },
  {
    name: 'S4 wall run: 12 m gap along the red wall',
    waypoints: [[204, 6], [216, 6]],
    tolerance: 2.6,
    timeout: 30,
  },
  {
    name: 'S5 combination: vault, gap, slide, second wall run',
    waypoints: [[226, 5], [234, 1], [242, -2], [248, -3.6], [253, -4.4], [258, -4.4], [272, -5], [282, -3]],
    actions: [
      { key: 'Space', at: [229.0, 229.9], hold: 0.25 },
      { key: 'ControlLeft', at: [239.8, 241.0], hold: 0.6 },
    ],
    timeout: 55,
  },
  {
    name: 'S6a descent: quick jumps, slide, red steps',
    waypoints: [[288, 0], [300, 0], [308, 0], [318, 2], [326, 2], [340, 2], [352, 2], [360, 2]],
    actions: [
      { key: 'Space', at: [289.0, 299.9], hold: 0.25 },
      { key: 'ControlLeft', at: [300.0, 301.2], hold: 0.55 },
      { key: 'Space', at: [309.0, 309.9], hold: 0.25 },
      { key: 'Space', at: [327.0, 327.9], hold: 0.25 },
      { key: 'ControlLeft', at: [350.6, 351.4], hold: 0.55 },
    ],
    timeout: 60,
  },
  {
    name: 'S6b: vault, slide, third wall run',
    waypoints: [[374, 2], [382, 2], [390, 2], [402, 4], [409, 8], [414, 9.7], [426, 9.7], [444, 10]],
    actions: [
      { key: 'Space', at: [361.6, 362.4], hold: 0.25 },
      { key: 'ControlLeft', at: [381.6, 382.4], hold: 0.55 },
      { key: 'Space', at: [391.6, 392.4], hold: 0.25 },
    ],
    timeout: 60,
  },
  {
    name: 'S6c: duct, vault, two more gaps',
    waypoints: [[456, 10], [466, 10], [480, 10], [490, 10], [496, 10], [510, 10], [524, 10]],
    actions: [
      { key: 'ControlLeft', at: [448.6, 449.4], hold: 0.6 },
      { key: 'Space', at: [467.6, 468.4], hold: 0.25 },
      { key: 'ControlLeft', at: [478.6, 479.4], hold: 0.55 },
      { key: 'ControlLeft', at: [487.6, 488.4], hold: 0.55 },
      { key: 'Space', at: [497.6, 498.4], hold: 0.25 },
    ],
    timeout: 60,
  },
  {
    name: 'S6d: final two gaps to the finish gate',
    waypoints: [[536, 10], [548, 10], [566, 10], [578, 10], [596, 10], [614, 10]],
    actions: [
      { key: 'Space', at: [525.6, 526.4], hold: 0.25 },
      { key: 'ControlLeft', at: [537.6, 538.4], hold: 0.55 },
      { key: 'Space', at: [553.6, 554.4], hold: 0.25 },
      { key: 'Space', at: [581.6, 582.4], hold: 0.25 },
    ],
    timeout: 60,
  },
]
