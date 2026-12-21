import { Group, Matrix4, ShapeGeometry, type Shape } from 'three';
import { facadeMaterial, type FacadeStyle } from './Facade';
import { CLADDING_METRES, detailUv, type DetailName, ROOF_METRES, signUv, type SignName } from './LevelArtwork';
import type { LevelMaterials } from './LevelMaterials';
import { type BoxFace, boxOnSide, LevelMeshBuilder, type Point, type Side } from './LevelMeshBuilder';
import { type Box, boxesOverlap } from './CollisionWorld';

export interface Fan { x: number; y: number; z: number; radius: number }

/** White in vertex colours means "leave the texture alone". */
export const PLAIN = 0xffffff;

/**
 * The course while it is being drawn: one mesh builder per material. The
 * LevelProps and LevelBuildings functions add to it, then toGroup() bakes the
 * whole thing into a handful of meshes.
 */
export class LevelCourse {
  readonly roof = new LevelMeshBuilder(ROOF_METRES);
  readonly cladding = new LevelMeshBuilder(CLADDING_METRES);
  readonly paint = new LevelMeshBuilder();
  readonly route = new LevelMeshBuilder();
  readonly markings = new LevelMeshBuilder();
  readonly flags = new LevelMeshBuilder();
  readonly fans: Fan[] = [];
  /** Wall areas already used by signs, which other wall details leave free. */
  private readonly signAreas: Box[] = [];
  private readonly details = new LevelMeshBuilder();
  private readonly signs = new LevelMeshBuilder();
  private readonly facades = new Map<FacadeStyle, LevelMeshBuilder>();

  facade(style: FacadeStyle): LevelMeshBuilder {
    let builder = this.facades.get(style);
    if (!builder) {
      builder = new LevelMeshBuilder();
      this.facades.set(style, builder);
    }
    return builder;
  }

  /** Lays a grille, panel or hatch over one face of a box. */
  detail(name: DetailName, area: Box, face: BoxFace): void {
    this.details.face(area, face, PLAIN, detailUv(name));
  }

  sign(name: SignName, area: Box, face: BoxFace): void {
    this.signs.face(area, face, PLAIN, signUv(name));
    this.signAreas.push(area);
  }

  /** Lettering on a roof, upright for someone running along `yaw`. */
  floorSign(name: SignName, centre: Point, yaw: number, width: number, height: number): void {
    const [x, y, z] = centre;
    const corner = (right: number, ahead: number): Point => [
      x + right * Math.cos(yaw) - ahead * Math.sin(yaw), y, z - right * Math.sin(yaw) - ahead * Math.cos(yaw),
    ];
    const [w, h] = [width / 2, height / 2];
    this.signs.quad([corner(-w, -h), corner(w, -h), corner(w, h), corner(-w, h)], PLAIN, signUv(name));
  }

  isSignArea(area: Box): boolean {
    return this.signAreas.some((sign) => boxesOverlap(sign, area));
  }

  /** A flat outline cut from a sheet, facing up at height y. */
  sheet(builder: LevelMeshBuilder, shape: Shape, x: number, y: number, z: number, colour: number): void {
    const geometry = new ShapeGeometry(shape, 10);
    const transform = new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y, z);
    builder.geometry(geometry, transform, colour);
    geometry.dispose();
  }

  toGroup(materials: LevelMaterials): Group {
    const group = new Group();
    for (const [style, builder] of this.facades) group.add(builder.buildMesh(facadeMaterial(style), true));
    group.add(
      this.roof.buildMesh(materials.roof, true),
      this.cladding.buildMesh(materials.cladding, true),
      this.paint.buildMesh(materials.paint, true),
      this.route.buildMesh(materials.route, true),
      this.markings.buildMesh(materials.markings, false),
      this.details.buildMesh(materials.details, false),
      this.signs.buildMesh(materials.signs, false),
      this.flags.buildMesh(materials.flags, false),
    );
    return group;
  }
}

/**
 * An arrow stroke in the plane given by `plot`, pointing along its first axis.
 * Used flat on roofs and upright on walls.
 */
export function addChevron(
  builder: LevelMeshBuilder, plot: (along: number, across: number) => Point, facing: Point,
  start: number, stroke: number, halfWidth: number, colour: number,
): void {
  for (const side of [-1, 1]) {
    builder.quad([
      plot(start, side * halfWidth), plot(start + stroke, side * halfWidth),
      plot(start + stroke + halfWidth, 0), plot(start + halfWidth, 0),
    ], colour, undefined, facing);
  }
}

/** A thin strip along the outside of a box, for trims, belts and cornices. */
export function trim(box: Box, side: Side, width: number, bottom: number, top: number, out: number, cornerOut = out): Box {
  return boxOnSide(box, side, -cornerOut, width + cornerOut, bottom, top, out);
}
