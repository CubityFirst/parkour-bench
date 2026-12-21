import * as THREE from 'three';
import { PIECES, ROOFS, STREET_Y, ZIPLINES } from './Course.ts';
import type { Piece } from './Course.ts';
import { addBuilding } from './Facades.ts';
import { GeometryBatcher } from './GeometryBatcher.ts';
import type { MaterialSet } from './Materials.ts';
import * as props from './Props.ts';

/** Builds everything the player sees along the route from the course data. */
export class Level {
  readonly object = new THREE.Group();
  private readonly meshes: THREE.Mesh[];
  private readonly flags: props.Flags;

  constructor(materials: MaterialSet) {
    const batcher = new GeometryBatcher();
    ROOFS.forEach((roof, index) => {
      addBuilding(batcher, {
        minX: roof.minX, maxX: roof.maxX, minZ: roof.minZ, maxZ: roof.maxZ,
        top: roof.top,
        bottom: roof.base ?? STREET_Y,
        style: roof.style,
        seed: 101 + index * 17,
        detail: 'near',
      });
    });
    for (const piece of PIECES) {
      batcher.at(piece.x, piece.y, piece.z, piece.yaw ?? 0, () => drawPiece(batcher, piece));
    }
    for (const { from, to } of ZIPLINES) drawZipline(batcher, from, to);
    this.meshes = batcher.build(materials, this.object);

    const poles = PIECES.filter((piece) => piece.kind === 'flagPole');
    this.flags = props.createFlags(
      poles.map((pole) => ({ x: pole.x, y: pole.y + pole.h - props.FLAG_HOIST_DROP, z: pole.z })), 0xe3120f);
    this.object.add(this.flags.object);
  }

  update(time: number): void {
    this.flags.update(time);
  }

  dispose(): void {
    for (const mesh of this.meshes) mesh.geometry.dispose();
    this.flags.dispose();
    this.object.clear();
  }
}

function drawPiece(batcher: GeometryBatcher, piece: Piece): void {
  switch (piece.kind) {
    case 'acUnit': return props.acUnit(batcher, piece.w, piece.h, piece.d, { accent: piece.accent, variant: piece.variant });
    case 'ventBox': return props.ventBox(batcher, piece.w, piece.h, piece.d, { accent: piece.accent });
    case 'vaultBlock': return props.vaultBlock(batcher, piece.w, piece.h, piece.d);
    case 'overheadDuct':
      return props.overheadDuct(batcher, piece.w, piece.clearance, piece.h, piece.d, { accent: piece.accent ?? 'none' });
    case 'ductTunnel':
      return props.ductTunnel(batcher, piece.w, piece.clearance, piece.h, piece.d, { accent: piece.accent ?? 'none' });
    case 'stairHut': return props.stairHut(batcher, piece.w, piece.h, piece.d, { door: piece.door, doorSide: piece.doorSide });
    case 'redRamp': return props.redRamp(batcher, piece.w, piece.h, piece.d);
    case 'gangway': return props.gangway(batcher, piece.w, piece.length, { rails: false });
    case 'parapet': return props.parapet(batcher, piece.length, piece.h, piece.thickness, { cap: true });
    case 'railing': return props.railing(batcher, piece.length, piece.h, { color: piece.color ?? 'white' });
    case 'skylight': return props.skylight(batcher, piece.w, piece.h, piece.d);
    case 'waterTank': return props.waterTank(batcher, piece.r, piece.h);
    case 'planter': return props.planter(batcher, piece.w, piece.h, piece.d);
    case 'zipTower': return props.zipTower(batcher, piece.h);
    case 'zipPost': return props.zipPost(batcher, piece.h);
    case 'finishGate': return props.finishGate(batcher, piece.w, piece.h);
    case 'chimneyStack': return props.chimneyStack(batcher, piece.h);
    case 'wallPanelRun': return props.wallPanelRun(batcher, piece.length, piece.h, { direction: piece.wallOn === 'right' ? -1 : 1 });
    case 'ledgeTrim': return props.ledgeTrim(batcher, piece.length);
    case 'takeoffMark': return props.takeoffMark(batcher, piece.w);
    case 'landingMark': return props.landingMark(batcher, piece.w);
    case 'checkpointPad': return props.checkpointPad(batcher, piece.w);
    case 'finishPad': return props.finishPad(batcher, piece.w, piece.d);
    case 'solarRow': return props.solarRow(batcher, piece.w, piece.d);
    case 'antennaMast': return props.antennaMast(batcher, piece.h);
    case 'satelliteDish': return props.satelliteDish(batcher, piece.r);
    case 'billboard': return props.billboard(batcher, piece.w, piece.h, { palette: piece.palette, design: piece.design });
    case 'flagPole': return props.flagPole(batcher, piece.h, { color: piece.color });
    case 'roofHatch': return props.roofHatch(batcher);
    case 'cableTray': return props.cableTray(batcher, piece.length);
  }
}

/** Distance of the tower's legs from its centre line. */
const TOWER_LEG = 0.42;

/** The cable, the arms that hold it out from the tower, and the gantry beam at the end. */
function drawZipline(batcher: GeometryBatcher, from: THREE.Vector3Like, to: THREE.Vector3Like): void {
  const start = new THREE.Vector3(from.x, from.y, from.z);
  const end = new THREE.Vector3(to.x, to.y, to.z);
  const direction = end.clone().sub(start).normalize();
  const anchor = start.clone().addScaledVector(direction, -1);
  props.cable(batcher, anchor, end, 0.035);

  const tower = PIECES.find((piece) => piece.kind === 'zipTower');
  if (tower) {
    // Two arms and two stays run from the near legs of the lattice to the cable.
    for (const side of [-TOWER_LEG, TOWER_LEG]) {
      const leg = { x: tower.x + side, y: anchor.y, z: tower.z + TOWER_LEG };
      batcher.rod('red', leg, anchor, 0.05);
      batcher.rod('red', { ...leg, y: anchor.y + 1.5 }, anchor, 0.03);
    }
    batcher.block('red', anchor.x, anchor.y - 0.1, anchor.z, 0.2, 0.2, 0.2, { tint: 0x9a8a8a });
  }
  const across = new THREE.Vector3(-direction.z, 0, direction.x).setLength(2.2);
  props.cable(batcher, end.clone().add(across), end.clone().sub(across), 0.09);
}
