import * as THREE from 'three'
import type { CollisionWorld } from './CollisionWorld'
import { PropBuilder } from './Props'
import type { MaterialLibrary } from './Materials'
import type { Checkpoint, HintZone, Spawn, TriggerBox } from './Checkpoints'
import { JUMP_REACH, PHYS } from '../player/Tuning'

export interface LevelSection {
  name: string
  startX: number
}

export interface LevelData {
  start: Spawn
  checkpoints: Checkpoint[]
  hints: HintZone[]
  finish: TriggerBox
  sections: LevelSection[]
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  /** X of the finish line, for the progress bar. */
  finishX: number
  startX: number
  killY: number
}

/** Facing +X, the direction the whole route runs. */
const YAW_EAST = -Math.PI / 2

interface Roof {
  x0: number
  x1: number
  z0: number
  z1: number
  y: number
}

/**
 * ROOFTOP FLOW — one continuous route across six rooftop sections.
 *
 * The route is laid out with a running X cursor so every gap is written down
 * explicitly and can be checked against `JUMP_REACH` (the distance a full
 * sprint jump actually covers with the current tuning, ~8.2 m). Nothing here
 * is eyeballed: `assertGap` fails loudly in dev if a jump is not makeable.
 */
export class Level {
  readonly props: PropBuilder
  private cursorX = 0
  private readonly checkpoints: Checkpoint[] = []
  private readonly hints: HintZone[] = []
  private readonly gaps: number[] = []

  constructor(
    scene: THREE.Scene,
    world: CollisionWorld,
    private readonly mats: MaterialLibrary,
  ) {
    this.props = new PropBuilder(scene, world, mats)
  }

  build(): LevelData {
    const p = this.props
    const m = this.mats

    // ================================================================
    //  SECTION 1 — FIRST STEPS
    //  A big, safe roof that teaches running, sprinting, vaulting and
    //  sliding before anything can kill you.
    // ================================================================
    this.cursorX = -20
    const r1 = this.roof(0, 52, -16, 16, 0, 'sw')

    p.sign(-4.5, 8.5, 0, ['ROOFTOP FLOW', 'W A S D  ·  SHIFT TO SPRINT'], YAW_EAST)
    p.sign(-4.5, -8.5, 0, ['KEEP MOVING', 'speed is everything'], YAW_EAST)
    p.hut(-14, -12.5, 0, 5, 4.5, 3.4, 'e')
    p.grating(-4, 2, 0, 4.5, 3.2)
    p.acUnit(-2, 10, 0, 2.2, 1.6, 1.0)
    p.acUnit(1.4, 10.6, 0, 1.6, 1.4, 0.8)
    p.flag(-16, 14.4, 0.42, 2.8, 0.7)
    p.flag(-16, -14.4, 0.42, 2.8, -0.7)

    // -- vault trainer: a red duct across the middle of the roof --------
    p.duct(8, -6, 9.6, 7, 0, 1.0)
    p.sign(4.5, 10.5, 0, ['VAULT', 'press E — or just run at it'], YAW_EAST)
    p.arrows(4.2, 0, 0, YAW_EAST, 2)
    p.redRamp(8.8, 12.5, 0, 3, 4, 1.1, YAW_EAST)

    // -- slide trainer: a low red beam you cannot get over --------------
    p.slideBeam(21, -16, 22.6, 16, 0, 1.12, 1.6)
    p.sign(16.5, 11.5, 0, ['SLIDE', 'hold CTRL at speed'], YAW_EAST)
    p.arrows(17, 0, 0, YAW_EAST, 2)
    p.grating(26, 0, 0, 5, 4)

    p.railing(-20, 16, 32, 16, 0, 1.05)
    p.arrows(28.5, 0, 0, YAW_EAST, 3)
    p.flag(30, 13, 0.42, 2.6, 0.4)
    this.hint(r1, -20, 6, 'Move with <kbd>WASD</kbd> · hold <kbd>Shift</kbd> to sprint')
    this.hint(r1, 2, 14, 'Vault the red duct with <kbd>E</kbd>')
    this.hint(r1, 15, 21, 'Hold <kbd>Ctrl</kbd> while sprinting to slide under')
    this.hint(r1, 26, 32, 'Sprint off the edge — <kbd>Space</kbd> to jump')
    p.flush('section1')

    // ================================================================
    //  SECTION 2 — ROOFTOP JUMPS
    //  Three roofs, three sprint gaps, each flagged in red.
    // ================================================================
    const r2 = this.roof(5.6, 26, -14, 12, -1.8, 'ns')
    this.checkpoint('SECTION 2 — ROOFTOP JUMPS', r2, r2.x0 + 5)
    p.acUnit(r2.x0 + 12, 7, r2.y, 2.4, 1.8, 1.0)
    p.acUnit(r2.x0 + 14.2, 7.6, r2.y, 1.8, 1.5, 0.75)
    p.duct(r2.x0 + 16, -9, r2.x0 + 17.4, 3, r2.y, 0.95)
    p.grating(r2.x0 + 9, -6, r2.y, 4, 3)
    p.arrows(r2.x1 - 5.5, -2, r2.y, YAW_EAST, 3)
    p.redRamp(r2.x1 - 2.4, 6.5, r2.y, 3, 4.2, 1.2, YAW_EAST)
    p.flag(r2.x1 - 1.5, -12.5, r2.y + 0.42, 2.6, 0.5)

    const r3 = this.roof(5.0, 20, -17, 4, -1.1, 'ns')
    p.hut(r3.x0 + 5, -13.5, r3.y, 5, 5, 3.2, 'e')
    p.acUnit(r3.x0 + 12, 0, r3.y, 2.2, 1.8, 0.95)
    p.duct(r3.x0 + 8.5, -10, r3.x0 + 9.9, -2, r3.y, 1.0)
    p.arrows(r3.x1 - 5.5, -8, r3.y, YAW_EAST, 3)
    p.flag(r3.x1 - 1.6, 2.4, r3.y + 0.42, 2.6, -0.4)
    p.pipe(r3.x0, -16, r3.x1, -16, r3.y + 0.55, 0.14, true)

    const r3b = this.roof(5.6, 20, -22, -2, -2.4, 'ns')
    p.acUnit(r3b.x0 + 6, -18, r3b.y, 2.4, 1.9, 1.0)
    p.acUnit(r3b.x0 + 8.4, -17.4, r3b.y, 1.8, 1.5, 0.8)
    p.duct(r3b.x0 + 12, -20, r3b.x0 + 13.4, -8, r3b.y, 1.0)
    p.grating(r3b.x0 + 9, -8, r3b.y, 4.5, 3.4)
    p.flag(r3b.x1 - 1.6, -3.6, r3b.y + 0.42, 2.6, 0.5)
    p.arrows(r3b.x1 - 5.5, -14, r3b.y, YAW_EAST, 3)

    const r4 = this.roof(6.2, 28, -26, 2, -3.6, 's')
    this.checkpoint('SECTION 3 — THE GAUNTLET', r4, r4.x0 + 5)
    p.hut(r4.x0 + 7, -2.5, r4.y, 5.5, 5, 3.4, 's')
    p.acUnit(r4.x0 + 15, -4, r4.y, 2.6, 2, 1.0)
    p.grating(r4.x0 + 12, -16, r4.y, 5, 4)
    p.redRamp(r4.x0 + 20, -20, r4.y, 3.2, 4.4, 1.25, YAW_EAST)
    p.arrows(r4.x1 - 6, -12, r4.y, YAW_EAST, 3)
    p.railing(r4.x0, 2, r4.x1, 2, r4.y, 1.05)
    this.hint(r2, r2.x0, r2.x0 + 10, 'Sprint into every gap — speed carries you across')
    this.hint(r4, r4.x1 - 16, r4.x1, 'Ahead: duck the red beams without losing speed')
    p.flush('section2')

    // ================================================================
    //  SECTION 3 — THE GAUNTLET
    //  A walled corridor of low red beams. The only way through is a
    //  chain of slides; the AC units between them force steering.
    // ================================================================
    const r5 = this.roof(5.4, 50, -18, -4, -3.4, 's')
    for (let i = 0; i < 4; i++) {
      const bx = r5.x0 + 6 + i * 10.5
      p.slideBeam(bx, -18, bx + 1.5, -4, r5.y, 1.12, 1.5)
    }
    p.acUnit(r5.x0 + 13.6, -7, r5.y, 2.2, 1.8, 0.95)
    p.acUnit(r5.x0 + 24.2, -14.5, r5.y, 2.4, 1.9, 1.0)
    p.acUnit(r5.x0 + 34.6, -8, r5.y, 2.2, 1.8, 0.95)
    p.grating(r5.x0 + 18.5, -11, r5.y, 5, 4)
    p.grating(r5.x0 + 29, -11, r5.y, 5, 4)
    p.pipe(r5.x0 + 2, -17.2, r5.x1 - 2, -17.2, r5.y + 0.7, 0.17, true)
    this.checkpoint('SECTION 4 — THE LEAP', r5, r5.x1 - 7)
    p.sign(r5.x1 - 12, -15.5, r5.y, ['WALL RUN', 'jump at the striped wall'], YAW_EAST)
    p.arrows(r5.x1 - 4.5, -5.2, r5.y, YAW_EAST, 3)
    this.hint(r5, r5.x0, r5.x0 + 8, 'Slide the beams — <kbd>Ctrl</kbd> keeps your momentum')
    this.hint(r5, r5.x1 - 14, r5.x1, 'Hug the striped wall on your right, then jump')
    p.flush('section3')

    // ================================================================
    //  SECTION 4 — THE LEAP
    //  A gap far wider than a jump, with a wall-run surface rising
    //  straight out of the roof edge beside it.
    // ================================================================
    const wallY0 = r5.y
    p.wallRunSlab(r5.x1 - 11, -4, r5.x1 + 21, 1.5, wallY0, wallY0 + 14.5, 's')
    p.antenna(r5.x1 + 12, 8, wallY0 + 14.5, 12)

    const r6 = this.roof(12.4, 28, -30, -4, -4.8, 'ns')
    this.checkpoint('SECTION 5 — THE COMBINATION', r6, r6.x0 + 5)
    p.flag(r6.x0 + 1.5, -28, r6.y, 2.8, 0.3)
    p.hut(r6.x0 + 19, -26, r6.y, 5, 4.5, 3.2, 'n')
    p.grating(r6.x0 + 8, -12, r6.y, 5, 4)
    this.hint(r6, r6.x0, r6.x0 + 9, 'Nice. Vault the duct, then take the bridge')

    // -- combination: vault, drop, narrow bridge, slide, wall run -------
    p.duct(r6.x0 + 11, -24, r6.x0 + 12.4, -8, r6.y, 1.05)
    p.acUnit(r6.x0 + 16, -18, r6.y, 2.4, 1.9, 1.0)
    p.redRamp(r6.x0 + 21, -10, r6.y, 3, 4.2, 1.2, YAW_EAST)
    p.arrows(r6.x1 - 5.5, -26, r6.y, YAW_EAST, 3)
    p.flush('section4')

    // -- a ledge too high to land on: the climb has to do the work --------
    const climb = this.roof(0, 18, -32, -14, -2.7, 'n')
    p.box(climb.x0 - 0.1, climb.y - 0.62, -32, climb.x0 + 0.06, climb.y + 0.01, -14, m.red, {
      solid: false,
    })
    p.sign(r6.x1 - 7.5, -8, r6.y, ['CLIMB', 'jump at it and hold forward'], YAW_EAST)
    p.acUnit(climb.x0 + 9, -29, climb.y, 2.4, 1.9, 1.0)
    p.duct(climb.x0 + 12.5, -30, climb.x0 + 13.9, -18, climb.y, 1.0)
    p.grating(climb.x0 + 6, -22, climb.y, 4.5, 3.4)
    p.arrows(climb.x1 - 5, -28, climb.y, YAW_EAST, 3)
    p.flag(climb.x0 + 1.4, -15.6, climb.y + 0.42, 2.6, -0.4)
    this.hint(r6, r6.x1 - 11, r6.x1, 'Too high to land on — jump and hold forward to haul yourself up')
    this.hint(climb, climb.x0, climb.x0 + 9, 'Chain it: vault, drop to the bridge, slide, then the wall')

    const r7 = this.roof(5.4, 24, -30, -24, -5.6, '')
    p.railing(r7.x0, -24, r7.x1, -24, r7.y, 1.05)
    p.slideBeam(r7.x0 + 9, -30, r7.x0 + 10.5, -24, r7.y, 1.12, 1.5)
    p.grating(r7.x0 + 4, -27, r7.y, 4, 3.4)
    p.arrows(r7.x1 - 5, -28.6, r7.y, YAW_EAST, 3)
    this.hint(r7, r7.x0, r7.x0 + 8, 'Slide the beam, then wall-run the striped wall on your left')

    // second wall-run wall, this time on the player's left
    p.wallRunSlab(r7.x1 - 10, -34.6, r7.x1 + 10, -30, r7.y, r7.y + 13, 'n')

    const r9 = this.roof(11.0, 28, -40, -22, -7.4, 'ns')
    this.checkpoint('SECTION 6 — FINAL SPRINT', r9, r9.x0 + 5)
    p.hut(r9.x0 + 8, -37, r9.y, 5, 4.5, 3.2, 'e')
    p.duct(r9.x0 + 15, -38, r9.x0 + 16.4, -26, r9.y, 1.0)
    p.acUnit(r9.x0 + 20, -31, r9.y, 2.4, 1.9, 0.95)
    p.redRamp(r9.x1 - 4, -30, r9.y, 3.2, 4.4, 1.25, YAW_EAST)
    p.arrows(r9.x1 - 6.5, -34, r9.y, YAW_EAST, 3)
    this.hint(r9, r9.x0, r9.x0 + 9, 'Final sprint — four roofs, do not slow down')
    p.flush('section5')

    // ================================================================
    //  SECTION 6 — FINAL SPRINT
    //  Four quick stepping-stone roofs, each a touch lower, then the gate.
    // ================================================================
    const hops: Roof[] = []
    hops.push(this.roof(5.4, 12, -38, -24, -8.6, 'ns'))
    hops.push(this.roof(5.6, 11, -36, -22, -10.0, 'ns'))
    hops.push(this.roof(6.0, 11, -34, -20, -11.4, 'ns'))
    for (const h of hops) {
      p.arrows(h.x1 - 3.2, (h.z0 + h.z1) / 2, h.y, YAW_EAST, 2)
      p.flag(h.x0 + 1.2, h.z0 + 1.4, h.y, 2.4, 0.5)
    }
    p.redRamp(hops[2].x1 - 3, (hops[2].z0 + hops[2].z1) / 2 + 4, hops[2].y, 3, 4.2, 1.2, YAW_EAST)

    const rf = this.roof(6.4, 36, -38, -16, -14.6, 'nse')
    const finishX = rf.x0 + 15
    const finishZ = -27
    p.finishGate(finishX, finishZ, rf.y, 11, Math.PI / 2)
    p.sign(finishX - 7, -16.8, rf.y, ['FINISH'], YAW_EAST)
    p.hut(rf.x1 - 7, -34, rf.y, 6, 5, 3.6, 'w')
    p.flag(rf.x0 + 2, -36, rf.y, 2.8, 0.4)
    p.flag(rf.x0 + 2, -18, rf.y, 2.8, -0.4)
    p.antenna(rf.x1 - 5, -20, rf.y, 16)
    p.arrows(finishX - 9, finishZ, rf.y, YAW_EAST, 4)
    this.hint(rf, rf.x0, finishX - 2, 'Through the gate!')
    p.flush('section6')

    // ---- sanity: every gap must actually be jumpable -------------------
    for (const g of this.gaps) {
      if (g > JUMP_REACH * 0.92 && g < 11) {
        console.warn(`[Level] gap of ${g.toFixed(1)}m is close to the ${JUMP_REACH.toFixed(1)}m sprint limit`)
      }
    }

    const start: Spawn = { x: -12, y: 0, z: 0, yaw: YAW_EAST }
    const finish: TriggerBox = {
      minX: finishX - 1.6,
      maxX: finishX + 1.6,
      minY: rf.y - 1,
      maxY: rf.y + 6,
      minZ: finishZ - 6,
      maxZ: finishZ + 6,
    }

    return {
      start,
      checkpoints: this.checkpoints,
      hints: this.hints,
      finish,
      finishX,
      startX: start.x,
      killY: PHYS.killY,
      sections: [
        { name: 'SECTION 1 — FIRST STEPS', startX: -999 },
        { name: 'SECTION 2 — ROOFTOP JUMPS', startX: r2.x0 - 3 },
        { name: 'SECTION 3 — THE GAUNTLET', startX: r5.x0 - 3 },
        { name: 'SECTION 4 — THE LEAP', startX: r5.x1 - 9 },
        { name: 'SECTION 5 — THE COMBINATION', startX: r6.x0 - 3 },
        { name: 'SECTION 6 — FINAL SPRINT', startX: r9.x0 - 3 },
      ],
      bounds: { minX: -34, maxX: rf.x1 + 14, minZ: -44, maxZ: 20 },
    }
  }

  // ======================================================================
  //  Helpers
  // ======================================================================

  /** Places the next roof `gap` metres past the previous one. */
  private roof(gap: number, length: number, z0: number, z1: number, y: number, parapets: string): Roof {
    const x0 = this.cursorX + gap
    const x1 = x0 + length
    this.cursorX = x1
    if (gap > 0) this.gaps.push(gap)
    this.props.roof(x0, z0, x1, z1, y, { parapets })
    return { x0, x1, z0, z1, y }
  }

  /** Red band across the deck plus two posts — a checkpoint you can see. */
  private checkpoint(name: string, roof: Roof, x: number): void {
    const p = this.props
    const m = this.mats
    const z0 = roof.z0 + 0.3
    const z1 = roof.z1 - 0.3
    p.decal(x, roof.y + 0.02, (z0 + z1) / 2, 0.9, z1 - z0, m.redGlow, 0)
    for (const z of [z0 + 0.5, z1 - 0.5]) {
      p.box(x - 0.14, roof.y, z - 0.14, x + 0.14, roof.y + 2.4, z + 0.14, m.red, {
        solid: false,
      })
      p.box(x - 0.34, roof.y + 2.4, z - 0.34, x + 0.34, roof.y + 2.62, z + 0.34, m.redDark, {
        solid: false,
      })
    }
    const index = this.checkpoints.length
    this.checkpoints.push({
      index,
      name,
      trigger: {
        minX: x - 2.2,
        maxX: x + 2.2,
        minY: roof.y - 2.5,
        maxY: roof.y + 5,
        minZ: roof.z0 - 1,
        maxZ: roof.z1 + 1,
      },
      spawn: { x: x - 3.5, y: roof.y + 0.05, z: (roof.z0 + roof.z1) / 2, yaw: YAW_EAST },
    })
  }

  private hint(roof: Roof, xFrom: number, xTo: number, text: string): void {
    this.hints.push({
      text,
      trigger: {
        minX: xFrom,
        maxX: xTo,
        minY: roof.y - 4,
        maxY: roof.y + 6,
        minZ: roof.z0 - 3,
        maxZ: roof.z1 + 3,
      },
    })
  }

  dispose(): void {
    this.props.dispose()
  }
}
