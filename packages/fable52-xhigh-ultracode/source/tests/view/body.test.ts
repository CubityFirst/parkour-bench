/**
 * The runner's own body as the player sees it: the legs when looking down, and the arms
 * during every move of a whole run. Measured on the real `PlayerBody` through the game's
 * frame loop (see ViewRig), by projecting its vertices the way the renderer does.
 */
import { describe, expect, it } from 'vitest';
import type { Material, Mesh, Object3D, WebGLRenderer } from 'three';
import { DirectionalLight, Vector3 } from 'three';
import type { InputFrame, PlayerState } from '../../src/player/PlayerTypes';
import { buildLevel } from '../../src/world/Level';
import { createRoutePilot, worldOf } from '../support/RoutePilot';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';
import { forEachDrawnMesh, forEachVisibleVertex, nearPlaneCuts, ViewRig } from './support/ViewRig';

const DEG = Math.PI / 180;
const FLOOR = slab(-60, -400, 60, 60);
const SPRINT: Keys = { moveZ: 1, sprint: true };
const ASPECTS: Array<[string, number]> = [
  ['4:3', 4 / 3],
  ['16:10', 16 / 10],
  ['16:9', 16 / 9],
  ['21:9', 21 / 9],
];
/** The legs are drawn while the view points further down than this. */
const LEGS_APPEAR = 34 * DEG;
const LEGS_GONE = 30 * DEG;
/** Half the frame's width and height, around its centre: where the player is looking. */
const CENTRAL_HALF = 0.5;

function drawnMeshes(root: Object3D): Mesh[] {
  const found: Mesh[] = [];
  forEachDrawnMesh(root, (mesh) => found.push(mesh));
  return found;
}

function meshNamed(rig: ViewRig, name: string): Mesh[] {
  const found: Mesh[] = [];
  rig.body.worldGroup.traverse((object) => {
    if (object.name === name) found.push(object as Mesh);
  });
  return found;
}

const corner = new Vector3();

/**
 * How far the highest part of the trunk reaches into the frame, in frame heights above its
 * bottom edge: negative while the frame cuts the body below the trunk's top, as it must.
 */
function trunkTopInFrame(rig: ViewRig): number {
  const camera = rig.camera.camera;
  rig.body.worldGroup.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const [waist] = meshNamed(rig, 'waist');
  const position = waist.geometry.getAttribute('position');
  if (!waist.geometry.boundingBox) waist.geometry.computeBoundingBox();
  const top = waist.geometry.boundingBox!.max.y;
  let highest = -Infinity;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < top - 1e-6) continue;
    corner.fromBufferAttribute(position, i).applyMatrix4(waist.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    // Behind the lens it cannot be in the frame.
    if (corner.z >= 0) continue;
    corner.applyMatrix4(camera.projectionMatrix);
    if (Math.abs(corner.x) <= 1) highest = Math.max(highest, (corner.y + 1) / 2);
  }
  return highest;
}

/** Every pitch at which the legs are drawn, in steps of three degrees, and straight down. */
const LOOKING_DOWN = [...Array.from({ length: 19 }, (_, i) => -(32 + 3 * i) * DEG), -89 * DEG];

describe('looking down at oneself', () => {
  /** Plays `frames` of 60 Hz with the keys held and reports the worst frame of `measure`. */
  function worst(rig: ViewRig, seconds: number, keys: Keys, measure: (rig: ViewRig) => number): number {
    let result = -Infinity;
    for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
      rig.frame(1 / 60, keys);
      result = Math.max(result, measure(rig));
    }
    return result;
  }

  it.each(ASPECTS)('never shows the top of the trunk, whatever the runner is doing (%s)', (_name, aspect) => {
    for (const pitch of LOOKING_DOWN) {
      const label = `pitch ${Math.round(pitch / DEG)}`;
      // Standing, then up to a sprint (the lens opens up), into a slide and out of it.
      const ground = new ViewRig(new Sim([FLOOR]), aspect);
      expect(worst(ground, 0.4, { pitch }, trunkTopInFrame), `${label} standing`).toBeLessThan(0);
      expect(worst(ground, 1.8, { ...SPRINT, pitch }, trunkTopInFrame), `${label} sprinting`).toBeLessThan(0);
      expect(worst(ground, 0.7, { ...SPRINT, slide: true, pitch }, trunkTopInFrame), `${label} sliding`).toBeLessThan(0);
      expect(worst(ground, 0.6, { ...SPRINT, pitch }, trunkTopInFrame), `${label} standing up`).toBeLessThan(0);
      // A running jump: take-off, flight and the landing dip.
      expect(worst(ground, 1.0, { ...SPRINT, jump: true, pitch }, trunkTopInFrame), `${label} jumping`).toBeLessThan(0);
      // Sliding one way while looking another: the body keeps its direction of travel.
      for (const turn of [0.9, -0.9, 2.6]) {
        const turned = new ViewRig(new Sim([FLOOR]), aspect);
        turned.run(60, 1.4, SPRINT);
        const sliding = worst(turned, 0.25, { ...SPRINT, slide: true, pitch, yaw: turn }, trunkTopInFrame);
        expect(sliding, `${label} sliding, view turned ${turn}`).toBeLessThan(0);
      }
      // A drop that ends in the hardest landing: the view dips and tips forward.
      const drop = new ViewRig(new Sim([FLOOR], { spawn: { x: 0, y: 7, z: 0 } }), aspect);
      expect(worst(drop, 1.4, { pitch }, trunkTopInFrame), `${label} dropping 7 m`).toBeLessThan(0);
    }
  });

  it('shows both shoes, below the middle of the frame, when standing and looking straight down', () => {
    for (const [, aspect] of ASPECTS) {
      for (const pitch of [-70 * DEG, -80 * DEG, -89 * DEG]) {
        const rig = new ViewRig(new Sim([FLOOR]), aspect);
        rig.run(60, 0.5, { pitch });
        const shoes = meshNamed(rig, 'shoe');
        expect(shoes).toHaveLength(2);
        let vertices = 0;
        forEachVisibleVertex(rig.body.worldGroup, rig.camera.camera, (point, mesh) => {
          if (mesh.name !== 'shoe') return;
          vertices++;
          expect(point.depth).toBeGreaterThan(1.3);
          expect(Math.abs(point.x)).toBeLessThan(0.3);
          expect(point.y).toBeGreaterThan(-1);
          expect(point.y).toBeLessThan(0.1);
        });
        expect(vertices).toBeGreaterThan(100);
      }
    }
  });

  it('draws nothing of the legs while the view is level', () => {
    const rig = new ViewRig(new Sim([FLOOR]));
    for (const pitch of [0.6, 0, -LEGS_GONE + 0.01]) {
      rig.run(60, 0.4, { ...SPRINT, pitch });
      expect(drawnMeshes(rig.body.worldGroup)).toHaveLength(0);
    }
  });

  it('fades the legs in over a moment, and does not flicker where they appear', () => {
    const rig = new ViewRig(new Sim([FLOOR]));
    rig.run(60, 0.3);
    const [waist] = meshNamed(rig, 'waist');
    const opacity = (): number => (Array.isArray(waist.material) ? 0 : waist.material.opacity);

    rig.frame(1 / 60, { pitch: -LEGS_APPEAR - 0.01 });
    expect(drawnMeshes(rig.body.worldGroup).length).toBeGreaterThan(0);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(0.2);
    rig.run(60, 0.15, { pitch: -LEGS_APPEAR - 0.01 });
    expect(opacity()).toBe(1);

    // A view that wavers around the angle the legs came in at keeps them: they only go
    // again above the lower angle, and that takes a moment as well.
    for (let frame = 0; frame < 30; frame++) {
      rig.frame(1 / 60, { pitch: -LEGS_APPEAR + (frame % 2 === 0 ? 0.03 : -0.03) });
      expect(opacity()).toBe(1);
    }
    rig.frame(1 / 60, { pitch: -LEGS_GONE + 0.01 });
    expect(opacity()).toBeLessThan(1);
    expect(opacity()).toBeGreaterThan(0.8);
    rig.run(60, 0.15, { pitch: -LEGS_GONE + 0.01 });
    expect(drawnMeshes(rig.body.worldGroup)).toHaveLength(0);
  });

  it('fades the legs through the samples of an antialiased frame, and through hashed alpha only where there are none', () => {
    // Hashed alpha dissolved the legs in a pepper of single pixels: a frame caught in the
    // middle of the fade showed it as speckle all over trousers and shoes.
    const fadeOn = (antialias: boolean): { material: Material; changed: boolean } => {
      const rig = new ViewRig(new Sim([FLOOR]));
      rig.run(60, 0.3, { pitch: -60 * DEG });
      const drawn = drawnMeshes(rig.body.worldGroup);
      expect(drawn).toHaveLength(7);
      const material = drawn[0].material as Material;
      for (const mesh of drawn) expect(mesh.material).toBe(material);
      const version = material.version;
      // What the renderer does right before it draws a mesh with this material.
      const renderer = { getContextAttributes: () => ({ antialias }) } as unknown as WebGLRenderer;
      const beforeRender = material.onBeforeRender as (renderer: WebGLRenderer) => void;
      beforeRender(renderer);
      beforeRender(renderer);
      return { material, changed: material.version !== version };
    };

    const smooth = fadeOn(true);
    expect(smooth.material.alphaToCoverage).toBe(true);
    expect(smooth.material.alphaHash).toBe(false);
    expect(smooth.changed).toBe(false);
    // Either way the legs are drawn with the opaque world: nothing to sort.
    expect(smooth.material.transparent).toBe(false);

    const stippled = fadeOn(false);
    expect(stippled.material.alphaToCoverage).toBe(false);
    expect(stippled.material.alphaHash).toBe(true);
    expect(stippled.changed).toBe(true);
    expect(stippled.material.transparent).toBe(false);
  });

  it('does not draw legs that a wall behind the runner would cut off', () => {
    // The runner's back is 0.2 m from a wall: the hips cannot step back from the lens.
    const rig = new ViewRig(new Sim([FLOOR, box(-5, 0, 0.5, 5, 4, 1.5)]));
    rig.run(60, 0.5, { pitch: -89 * DEG });
    expect(drawnMeshes(rig.body.worldGroup)).toHaveLength(0);
    // A gentler look down needs no room behind, and the legs are there.
    rig.run(60, 0.5, { pitch: -50 * DEG });
    expect(drawnMeshes(rig.body.worldGroup)).toHaveLength(7);
    // So they are with the wall a step further off.
    const open = new ViewRig(new Sim([FLOOR, box(-5, 0, 1.2, 5, 4, 2.2)]));
    open.run(60, 0.5, { pitch: -89 * DEG });
    expect(drawnMeshes(open.body.worldGroup)).toHaveLength(7);
  });

  it('moves the hips without a jump as the view tips down and back up', () => {
    const rig = new ViewRig(new Sim([FLOOR]));
    rig.run(60, 0.3);
    const [waist] = meshNamed(rig, 'waist');
    let previous = waist.position.clone();
    let furthest = 0;
    // Two degrees per frame: a brisk look down at 120 degrees per second.
    for (let degrees = 0; degrees <= 178; degrees += 2) {
      rig.frame(1 / 60, { pitch: -(degrees <= 89 ? degrees : 178 - degrees) * DEG });
      expect(waist.position.distanceTo(previous)).toBeLessThan(0.045);
      furthest = Math.max(furthest, waist.position.z);
      previous = waist.position.clone();
    }
    // Straight down the hips are well behind the lens, and they come all the way back.
    expect(furthest).toBeGreaterThan(0.4);
    expect(waist.position.z).toBeLessThan(0.11);
  });
});

describe('the light on the arms', () => {
  // A canopy across the way, 3 m up. The sun stands behind the runner and to the right, 33
  // degrees up, so at the height of the arms the canopy's shade lies between 2 and 2.8 m
  // further along the way than the canopy itself.
  const canopy = box(-12, 3, -40, 12, 3.3, -24);
  const SHADE_FROM = -26.4;
  const SHADE_TO = -42.8;

  function sunOnArms(rig: ViewRig): number {
    const sun = rig.body.viewScene.children.find((child): child is DirectionalLight => child instanceof DirectionalLight);
    return sun ? sun.intensity : Number.NaN;
  }

  it('loses the sun under a roof and has it back in the open, without a step', () => {
    const rig = new ViewRig(new Sim([FLOOR, canopy]));
    rig.frame(1 / 60);
    const full = sunOnArms(rig);
    expect(full).toBeGreaterThan(5);

    let previous = full;
    let largestStep = 0;
    for (let frame = 0; frame < 60 * 8 && rig.state.position.z > -60; frame++) {
      rig.frame(1 / 60, SPRINT);
      const z = rig.state.position.z;
      const sun = sunOnArms(rig);
      largestStep = Math.max(largestStep, Math.abs(sun - previous) / full);
      previous = sun;
      if (z > SHADE_FROM + 1) expect(sun, `in the open at z ${z.toFixed(1)}`).toBe(full);
      // The fade takes a quarter of a second, in which a sprint covers up to 2.6 m.
      if (z < SHADE_FROM - 3 && z > SHADE_TO + 1.2) expect(sun / full, `under the canopy at z ${z.toFixed(1)}`).toBeLessThan(0.03);
      if (z < SHADE_TO - 3.5) expect(sun / full, `in the open again at z ${z.toFixed(1)}`).toBeGreaterThan(0.97);
    }
    expect(rig.state.position.z).toBeLessThan(-55);
    // Was all or nothing; the fastest frame of the fade moves a fifth of the way.
    expect(largestStep).toBeGreaterThan(0.05);
    expect(largestStep).toBeLessThan(0.25);
  });

  it('is right on the first frame after a respawn', () => {
    const rig = new ViewRig(new Sim([FLOOR, canopy]));
    rig.run(60, 0.5);
    const full = sunOnArms(rig);
    rig.respawn(0, 0, -34);
    rig.frame(1 / 60);
    expect(sunOnArms(rig)).toBe(0);
    rig.respawn(0, 0, 0);
    rig.frame(1 / 60);
    expect(sunOnArms(rig)).toBe(full);
  });
});

describe('the body during a whole run', () => {
  const level = buildLevel();

  /**
   * The pilot's run of the real level, rendered at 60 Hz: calls `visit` on every second
   * frame and returns the modes that were seen. `pitch` overrides where the pilot looks.
   */
  function playLevel(aspect: number, visit: (rig: ViewRig) => void, pitch?: number): Set<string> {
    const rig = new ViewRig(new Sim(worldOf(level), { spawn: level.spawn }), aspect);
    const pilot = createRoutePilot(level);
    const source = (state: PlayerState): InputFrame => {
      const input = pilot(state);
      if (pitch !== undefined) input.pitch = pitch;
      return input;
    };
    const seen = new Set<string>();
    const finish = level.finish;
    for (let frame = 0; frame < 60 * 120; frame++) {
      rig.frameFrom(1 / 60, source);
      const { position, mode } = rig.state;
      seen.add(mode);
      if (frame % 2 === 0) visit(rig);
      if (position.y < level.killY) break;
      const inside =
        position.x >= finish.minX &&
        position.x <= finish.maxX &&
        position.y >= finish.minY &&
        position.y <= finish.maxY &&
        position.z >= finish.minZ &&
        position.z <= finish.maxZ;
      if (inside) {
        seen.add('finish');
        break;
      }
    }
    return seen;
  }

  it.each(ASPECTS)('keeps the arms out of the middle of the view and whole (%s)', (_name, aspect) => {
    let closest = Infinity;
    let cuts = 0;
    let armFrames = 0;
    const seen = playLevel(aspect, (rig) => {
      const { viewScene, viewCamera, worldGroup } = rig.body;
      let vertices = 0;
      forEachVisibleVertex(viewScene, viewCamera, (point) => {
        vertices++;
        if (point.depth <= 0) return;
        // How far outside the central half of the frame this vertex is (negative: inside it).
        closest = Math.min(closest, Math.max(Math.abs(point.x), Math.abs(point.y)) - CENTRAL_HALF);
      });
      if (vertices > 0) armFrames++;
      cuts += nearPlaneCuts(viewScene, viewCamera) + nearPlaneCuts(worldGroup, rig.camera.camera);
      // The pilot looks where it runs: no legs in the picture.
      expect(drawnMeshes(worldGroup)).toHaveLength(0);
    });
    // The run really went through every move, with arms in view.
    expect([...seen].sort()).toEqual(['air', 'finish', 'ground', 'mantle', 'slide', 'vault', 'wallrun']);
    expect(armFrames).toBeGreaterThan(600);
    expect(closest).toBeGreaterThan(0);
    expect(cuts).toBe(0);
  });

  it.each(ASPECTS)('keeps an arm in the picture from every vault into the stride after it (%s)', (_name, aspect) => {
    // The hands used to be pushed out of the frame, and the sprint pose then took a third of
    // a second to bring them back: after each vault the runner had no arms.
    const WATCHED_AFTER = 30; // visits, half a second: by then the sprint pump has long taken over
    let vaults = 0;
    let sinceVault = Infinity;
    let wasVaulting = false;
    let armless = 0;
    playLevel(aspect, (rig) => {
      const vaulting = rig.state.mode === 'vault';
      if (vaulting && !wasVaulting) vaults++;
      if (vaulting) sinceVault = 0;
      else sinceVault++;
      wasVaulting = vaulting;
      if (sinceVault > WATCHED_AFTER || rig.state.mode === 'air') return;
      let inFrame = 0;
      forEachVisibleVertex(rig.body.viewScene, rig.body.viewCamera, (point) => {
        if (point.depth > 0 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1) inFrame++;
      });
      if (inFrame === 0) armless++;
    });
    expect(vaults).toBe(3);
    expect(armless).toBe(0);
  });

  it.each(ASPECTS)('keeps legs that are stretched out ahead in the lower half of the frame when the player looks down (%s)', (_name, aspect) => {
    // In a slide, and while crossing a vault, the legs lead the lens by a metre. Seen from
    // above they ran up through the middle of the frame as two long tubes.
    for (const pitch of [-45 * DEG, -60 * DEG]) {
      const highest = { slide: -Infinity, vault: -Infinity };
      const frames = { slide: 0, vault: 0 };
      playLevel(
        aspect,
        (rig) => {
          const mode = rig.state.mode;
          if (mode !== 'slide' && mode !== 'vault') return;
          let top = -Infinity;
          forEachVisibleVertex(rig.body.worldGroup, rig.camera.camera, (point) => {
            if (point.depth > 0 && Math.abs(point.x) <= 1) top = Math.max(top, point.y);
          });
          if (top === -Infinity) return;
          frames[mode]++;
          highest[mode] = Math.max(highest[mode], top);
        },
        pitch,
      );
      const label = `pitch ${Math.round(pitch / DEG)}`;
      expect(frames.slide, label).toBeGreaterThan(60);
      expect(frames.vault, label).toBeGreaterThan(15);
      // Was 0.2 to 0.34 of the way from the middle of the frame to its top edge.
      expect(highest.slide, `${label} sliding`).toBeLessThan(0);
      expect(highest.vault, `${label} vaulting`).toBeLessThan(0.05);
    }
  });

  it.each(ASPECTS)('never cuts the legs open or shows the trunk when the player looks down on the way (%s)', (_name, aspect) => {
    const world = worldOf(level);
    const hips = new Vector3();
    for (const pitch of [-45 * DEG, -70 * DEG, -89 * DEG]) {
      let cuts = 0;
      let highest = -Infinity;
      let legFrames = 0;
      let inWalls = 0;
      const seen = playLevel(
        aspect,
        (rig) => {
          const drawn = drawnMeshes(rig.body.worldGroup);
          if (drawn.length === 0) return;
          legFrames++;
          cuts += nearPlaneCuts(rig.body.worldGroup, rig.camera.camera);
          highest = Math.max(highest, trunkTopInFrame(rig));
          // Fully drawn legs never hang from hips that are inside a wall.
          const [waist] = meshNamed(rig, 'waist');
          const solid = !Array.isArray(waist.material) && waist.material.opacity === 1;
          hips.setFromMatrixPosition(waist.matrixWorld);
          if (solid && world.overlapsBounds(hips.x - 0.02, hips.y + 0.05, hips.z - 0.02, hips.x + 0.02, hips.y + 0.1, hips.z + 0.02)) {
            inWalls++;
          }
        },
        pitch,
      );
      const label = `pitch ${Math.round(pitch / DEG)}`;
      expect(seen.has('finish'), `${label}: the pilot does not need to see where it is going`).toBe(true);
      expect(legFrames, label).toBeGreaterThan(1500);
      expect(cuts, label).toBe(0);
      expect(highest, label).toBeLessThan(0);
      expect(inWalls, label).toBe(0);
    }
  });
});
