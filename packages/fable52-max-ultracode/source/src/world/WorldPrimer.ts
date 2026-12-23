/**
 * Has every material of the course drawn once before the run begins.
 *
 * three.js compiles the shader of a material and uploads its textures the first time something
 * drawn with it is in view. For most of the course that is the very first frame, but not for all
 * of it: the numerals of a stop appear in their second colourway when the stop is reached, and
 * lettering far along the line is not drawn until the player can read it. Compiling a shader at
 * such a moment stops the game for a tenth of a second in the middle of a run. So each material
 * the course uses is put on a triangle without area that is always in view and is drawn once: in
 * the first frame the course is in, which is under the menu.
 *
 * A change of the shadow quality in the settings rebuilds every shader of the material library,
 * and the ones not in view would again be compiled in the middle of the next run: `refresh`
 * notices that and has everything drawn once more.
 */
import * as THREE from 'three';

export class WorldPrimer {
  private readonly group = new THREE.Group();
  private readonly geometry = new THREE.BufferGeometry();
  /** Sum of the versions of all materials when they were last sent to be drawn. */
  private primedVersions: number;

  /** `course` holds every mesh of the finished course; the primers are added to it. */
  constructor(course: THREE.Object3D) {
    // Three corners in one place: the triangle takes a material all the way to the GPU and covers
    // no pixel. Lettering reads a texture, so the triangle has texture coordinates as well.
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));

    const materials = new Set<THREE.Material>();
    course.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material)) materials.add(mesh.material);
    });
    // What a frame draws is listed before any of it is drawn, so hiding the group while its first
    // primer is being drawn still lets all the others be drawn in that same frame.
    const retire = (): void => {
      this.group.visible = false;
    };
    for (const material of materials) {
      const primer = new THREE.Mesh(this.geometry, material);
      primer.frustumCulled = false;
      // The shader variant the course itself is drawn with: it receives the sun's shadow.
      primer.receiveShadow = true;
      primer.matrixAutoUpdate = false;
      primer.onAfterRender = retire;
      this.group.add(primer);
    }
    this.group.name = 'primers';
    this.primedVersions = this.materialVersions();
    course.add(this.group);
  }

  /** Has every material drawn once more if any of them has been rebuilt since the last time. */
  refresh(): void {
    const versions = this.materialVersions();
    if (versions === this.primedVersions) return;
    this.primedVersions = versions;
    this.group.visible = true;
  }

  /** A material counts every rebuild in its version, so the sum changes when any of them does. */
  private materialVersions(): number {
    let sum = 0;
    for (const primer of this.group.children) sum += ((primer as THREE.Mesh).material as THREE.Material).version;
    return sum;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.clear();
    this.geometry.dispose();
  }
}
