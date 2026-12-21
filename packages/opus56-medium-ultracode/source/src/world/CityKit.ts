import {
  BoxGeometry, BufferAttribute, type BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, type Material,
  Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PartShape } from './CityPlan';
import { applyCityShading, cityUniforms } from './CityShading';
import { PALETTE, SUN_DIRECTION } from './Palette';

/** Reusable geometry, materials and instancing for the background city. */

const UP = new Vector3(0, 1, 0);

/** Collects placements of one shape, then draws them all in a single call. */
export class InstanceBatch {
  private readonly matrices: Matrix4[] = [];
  private readonly colours: Color[] = [];

  /** Places the unit shape with its foot at (x, y, z). */
  add(x: number, y: number, z: number, width: number, height: number, depth: number, colour = 0xffffff, yaw = 0): Matrix4 {
    const matrix = new Matrix4().compose(
      new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, yaw), new Vector3(width, height, depth));
    this.addMatrix(matrix, colour);
    return matrix;
  }

  addMatrix(matrix: Matrix4, colour = 0xffffff): void {
    this.matrices.push(matrix);
    this.colours.push(new Color(colour));
  }

  build(name: string, geometry: BufferGeometry, material: Material): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, this.matrices.length);
    mesh.name = name;
    this.matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    this.colours.forEach((colour, i) => mesh.setColorAt(i, colour));
    mesh.computeBoundingSphere();
    return mesh;
  }
}

/** Squashes anything onto the plane y = roof, along the sun's rays. */
export function sunProjection(roof: number): Matrix4 {
  const { x, y, z } = SUN_DIRECTION;
  // Just above the roof, or the two surfaces would flicker.
  return new Matrix4().set(
    1, -x / y, 0, (x / y) * roof,
    0, 0, 0, roof + 0.05,
    0, -z / y, 1, (z / y) * roof,
    0, 0, 0, 1);
}

// ------------------------------------------------------------------ geometry

/** Every unit shape stands on y = 0, is one metre high and centred in x and z. */
export function createPartGeometry(shape: PartShape): BufferGeometry {
  if (shape === 'octagon') {
    const geometry = new CylinderGeometry(0.52, 0.52, 1, 12).translate(0, 0.5, 0).toNonIndexed();
    // Flat sides: the facade is projected along each face.
    geometry.computeVertexNormals();
    return geometry;
  }
  const geometry = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  if (shape === 'box') return geometry;
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0.5) continue;
    if (shape === 'taper') position.setXYZ(i, position.getX(i) * 0.6, 1, position.getZ(i) * 0.6);
    else if (position.getX(i) > 0) position.setY(i, 0.12);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Bakes one flat colour into a geometry, so differently coloured pieces can merge. */
export function painted(geometry: BufferGeometry, hex = 0xffffff): BufferGeometry {
  const { r, g, b } = new Color(hex);
  const count = geometry.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

export function merged(pieces: BufferGeometry[]): BufferGeometry {
  const result = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  return result;
}

export const createBlock = (): BufferGeometry => painted(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
export const createCylinder = (): BufferGeometry => painted(new CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0));
export const createCone = (): BufferGeometry => painted(new CylinderGeometry(0.06, 0.55, 1, 14).translate(0, 0.5, 0));

/** Air conditioning unit: white case on feet, dark side grille, two fans on top. */
export function createCoolingUnit(): BufferGeometry {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number): BufferGeometry =>
    painted(new BoxGeometry(w, h, d).translate(x, y, z), hex);
  const pieces = [
    box(0.9, 0.12, 0.9, 0, 0.06, 0, 0x59636d),
    box(1, 0.84, 1, 0, 0.54, 0, 0xe8edf1),
    box(1.01, 0.42, 0.8, 0, 0.5, 0, 0x808c98),
  ];
  for (const x of [-0.25, 0.25]) {
    pieces.push(painted(new CylinderGeometry(0.21, 0.21, 0.06, 12).translate(x, 0.98, 0), 0x333c45));
    pieces.push(painted(new CylinderGeometry(0.06, 0.06, 0.03, 8).translate(x, 1.02, 0), 0xc3cad1));
  }
  return merged(pieces);
}

/** Pointing along +Z, about life size. */
export function createCar(): BufferGeometry {
  return merged([
    painted(new BoxGeometry(1.9, 0.75, 4.5).translate(0, 0.65, 0), 0xffffff),
    painted(new BoxGeometry(1.65, 0.65, 2.3).translate(0, 1.3, -0.2), 0x2a3440),
  ]);
}

/** Cloth hanging from the pole at x = 0, with enough columns to wave. */
export const createFlag = (): BufferGeometry => painted(new PlaneGeometry(1, 1, 8, 1).translate(0.5, 0.5, 0));

// ----------------------------------------------------------------- materials

export function createPropMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  material.name = 'city-props';
  material.onBeforeCompile = (shader) => {
    applyCityShading(shader);
    // Blue shade turns orange and red paint to mud. Strong colours keep a little
    // light of their own; greys and whites are left alone.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      float paintStrength = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
      totalEmissiveRadiance += diffuseColor.rgb * paintStrength * 0.2;`);
  };
  material.customProgramCacheKey = () => 'city-props';
  return material;
}

/** A roof the sun does not reach. Drawn on squashed copies of rooftop props. */
export function createRoofShadeMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: PALETTE.white, roughness: 0.92, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  material.name = 'city-roof-shade';
  material.onBeforeCompile = (shader) => {
    applyCityShading(shader, {
      light: `#include <lights_fragment_end>
        reflectedLight.directDiffuse = vec3(0.0);
        reflectedLight.directSpecular = vec3(0.0);`,
    });
    // A flattened shape has no usable normals left. It lies on the roof, so: up.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
  };
  material.customProgramCacheKey = () => 'city-roof-shade';
  return material;
}

export function createFlagMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide });
  material.name = 'city-flag';
  material.onBeforeCompile = (shader) => {
    applyCityShading(shader);
    // Thin cloth glows with the light behind it.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.4;');
    shader.vertexShader = `uniform float cityTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      // Free at the outer end, still at the pole. Neighbours are out of step.
      float flagPhase = cityTime * 6.0 - position.x * 6.0 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
      transformed.z += sin(flagPhase) * 0.16 * position.x;
      transformed.y += sin(flagPhase * 0.5) * 0.08 * position.x;`);
    shader.uniforms.cityTime = cityUniforms.cityTime;
  };
  material.customProgramCacheKey = () => 'city-flag';
  return material;
}
