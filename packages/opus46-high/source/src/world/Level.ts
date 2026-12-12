import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

export class Level {
  checkpoints = new CheckpointSystem();
  startPosition = new THREE.Vector3(0, 20.1, 5);
  startYaw = Math.PI;
  finishZ = 352;

  private scene: THREE.Scene;
  private cw: CollisionWorld;

  private whiteMat: THREE.MeshStandardMaterial;
  private redMat: THREE.MeshStandardMaterial;
  private darkMat: THREE.MeshStandardMaterial;
  private grayMat: THREE.MeshStandardMaterial;
  private accentGrayMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene, cw: CollisionWorld) {
    this.scene = scene;
    this.cw = cw;

    this.whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0efe8, roughness: 0.85 });
    this.redMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x333340, roughness: 0.9 });
    this.grayMat = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.8 });
    this.accentGrayMat = new THREE.MeshStandardMaterial({ color: 0x777780, roughness: 0.7 });
  }

  build(): void {
    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.buildSection6();
  }

  private addPlatform(
    cx: number, topY: number, cz: number,
    w: number, d: number, h: number,
    mat: THREE.Material,
    opts?: { wallRunnable?: boolean; vaultable?: boolean; noCollision?: boolean }
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, topY - h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    if (!opts?.noCollision) {
      this.cw.addBox(
        cx - w / 2, topY - h, cz - d / 2,
        cx + w / 2, topY, cz + d / 2,
        { wallRunnable: opts?.wallRunnable, vaultable: opts?.vaultable }
      );
    }
    return mesh;
  }

  private addRailing(cx: number, topY: number, cz: number, w: number, d: number): void {
    const postGeo = new THREE.BoxGeometry(0.08, 1, 0.08);
    const railGeo = new THREE.BoxGeometry(w > d ? w : 0.06, 0.06, w > d ? 0.06 : d);
    const postCount = Math.max(2, Math.floor((w > d ? w : d) / 2));

    for (let i = 0; i < postCount; i++) {
      const t = postCount === 1 ? 0.5 : i / (postCount - 1);
      const post = new THREE.Mesh(postGeo, this.grayMat);
      if (w > d) {
        post.position.set(cx - w / 2 + t * w, topY + 0.5, cz);
      } else {
        post.position.set(cx, topY + 0.5, cz - d / 2 + t * d);
      }
      post.castShadow = true;
      this.scene.add(post);
    }

    const rail = new THREE.Mesh(railGeo, this.grayMat);
    rail.position.set(cx, topY + 0.95, cz);
    rail.castShadow = true;
    this.scene.add(rail);
  }

  private addACUnit(cx: number, topY: number, cz: number): void {
    this.addPlatform(cx, topY + 0.6, cz, 1.2, 1.2, 0.6, this.accentGrayMat);
    const fanGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12);
    const fan = new THREE.Mesh(fanGeo, this.darkMat);
    fan.position.set(cx, topY + 0.63, cz);
    this.scene.add(fan);
  }

  private addRedMarker(x: number, topY: number, z: number, type: 'arrow' | 'stripe' | 'gate'): void {
    if (type === 'stripe') {
      const geo = new THREE.BoxGeometry(3, 0.05, 0.3);
      const mesh = new THREE.Mesh(geo, this.redMat);
      mesh.position.set(x, topY + 0.03, z);
      this.scene.add(mesh);
    } else if (type === 'arrow') {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.8);
      shape.lineTo(0.5, 0);
      shape.lineTo(0.15, 0);
      shape.lineTo(0.15, -0.6);
      shape.lineTo(-0.15, -0.6);
      shape.lineTo(-0.15, 0);
      shape.lineTo(-0.5, 0);
      shape.lineTo(0, 0.8);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
      const mesh = new THREE.Mesh(geo, this.redMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, topY + 0.03, z + 0.4);
      this.scene.add(mesh);
    } else if (type === 'gate') {
      const postGeo = new THREE.BoxGeometry(0.3, 4, 0.3);
      const beamGeo = new THREE.BoxGeometry(5, 0.4, 0.3);
      const left = new THREE.Mesh(postGeo, this.redMat);
      left.position.set(x - 2.5, topY + 2, z);
      left.castShadow = true;
      this.scene.add(left);
      const right = new THREE.Mesh(postGeo, this.redMat);
      right.position.set(x + 2.5, topY + 2, z);
      right.castShadow = true;
      this.scene.add(right);
      const beam = new THREE.Mesh(beamGeo, this.redMat);
      beam.position.set(x, topY + 3.8, z);
      beam.castShadow = true;
      this.scene.add(beam);

      const textGeo = new THREE.BoxGeometry(3, 0.6, 0.05);
      const textMesh = new THREE.Mesh(textGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
      textMesh.position.set(x, topY + 3, z - 0.2);
      this.scene.add(textMesh);
    }
  }

  private addVentDuct(cx: number, topY: number, cz: number, length: number, axis: 'x' | 'z'): void {
    const geo = new THREE.CylinderGeometry(0.25, 0.25, length, 8);
    const mesh = new THREE.Mesh(geo, this.redMat);
    if (axis === 'z') {
      mesh.rotation.x = Math.PI / 2;
    } else {
      mesh.rotation.z = Math.PI / 2;
    }
    mesh.position.set(cx, topY + 0.25, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);
  }

  private addGrating(cx: number, topY: number, cz: number, w: number, d: number): void {
    const geo = new THREE.BoxGeometry(w, 0.08, d);
    const mesh = new THREE.Mesh(geo, this.darkMat);
    mesh.position.set(cx, topY + 0.04, cz);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private buildSection1(): void {
    this.addPlatform(0, 20, 15, 16, 30, 3, this.whiteMat);
    this.addRailing(-8, 20, 15, 0.1, 28);
    this.addRailing(8, 20, 15, 0.1, 28);
    this.addACUnit(5, 20, 5);
    this.addACUnit(-6, 20, 10);
    this.addGrating(-2, 20, 8, 3, 3);
    this.addVentDuct(3, 20, 15, 4, 'z');
    this.addRedMarker(0, 20, 18, 'arrow');

    this.addPlatform(0, 20.6, 22, 3, 1.2, 0.6, this.redMat, { vaultable: true });

    this.addRedMarker(0, 20, 28, 'stripe');

    this.addPlatform(0, 20, 42, 14, 16, 3, this.whiteMat);
    this.addACUnit(-4, 20, 38);
    this.addGrating(3, 20, 45, 2.5, 2.5);
    this.addRedMarker(0, 20, 48, 'arrow');

    this.checkpoints.add(0, 20.1, 36, Math.PI);
  }

  private buildSection2(): void {
    this.addPlatform(4, 21, 58, 10, 8, 3, this.whiteMat);
    this.addRedMarker(4, 21, 54, 'stripe');
    this.addACUnit(7, 21, 56);

    this.addPlatform(-2, 20.5, 73, 10, 10, 3, this.whiteMat);
    this.addRedMarker(-2, 20.5, 69, 'stripe');
    this.addGrating(-5, 20.5, 75, 2, 2);

    this.addPlatform(3, 21, 90, 10, 12, 3, this.whiteMat);
    this.addRedMarker(3, 21, 85, 'stripe');
    this.addVentDuct(6, 21, 88, 3, 'x');

    this.addPlatform(0, 21.5, 106, 12, 12, 3, this.whiteMat);
    this.addRailing(-6, 21.5, 106, 0.1, 10);
    this.addRailing(6, 21.5, 106, 0.1, 10);
    this.addACUnit(4, 21.5, 108);
    this.addACUnit(-3, 21.5, 103);

    this.checkpoints.add(0, 21.6, 102, Math.PI);
  }

  private buildSection3(): void {
    this.addPlatform(0, 21.5, 137, 10, 50, 3, this.whiteMat);

    this.addRedMarker(0, 21.5, 114, 'arrow');
    this.addGrating(-3, 21.5, 116, 2, 3);

    const obstaclePositions = [122, 132, 142];
    for (const z of obstaclePositions) {
      this.addPlatform(0, 23.95, z, 10, 2.5, 1.4, this.redMat);

      const supportGeo = new THREE.BoxGeometry(0.15, 1.4, 0.15);
      for (const sx of [-4.5, 4.5]) {
        const support = new THREE.Mesh(supportGeo, this.darkMat);
        support.position.set(sx, 22.55, z);
        support.castShadow = true;
        this.scene.add(support);
      }
    }

    this.addVentDuct(-3, 21.5, 127, 4, 'z');
    this.addVentDuct(3, 21.5, 137, 4, 'z');
    this.addACUnit(4, 21.5, 148);

    this.checkpoints.add(0, 21.6, 155, Math.PI);
  }

  private buildSection4(): void {
    this.addPlatform(0, 21.5, 170, 10, 16, 3, this.whiteMat);
    this.addRedMarker(3, 21.5, 175, 'arrow');
    this.addGrating(-3, 21.5, 167, 2, 2);

    this.addPlatform(5.55, 22, 184, 0.5, 28, 14, this.redMat, { wallRunnable: true });

    this.addPlatform(0, 22, 200, 14, 16, 3, this.whiteMat);
    this.addRailing(-7, 22, 200, 0.1, 14);
    this.addACUnit(5, 22, 204);
    this.addACUnit(-4, 22, 196);

    this.checkpoints.add(0, 22.1, 195, Math.PI);
  }

  private buildSection5(): void {
    this.addPlatform(0, 22, 218, 10, 12, 3, this.whiteMat);
    this.addRedMarker(0, 22, 213, 'stripe');
    this.addACUnit(-3, 22, 221);

    this.addPlatform(-3, 21.5, 236, 10, 12, 3, this.whiteMat);
    this.addPlatform(-3, 22.1, 237, 4, 1.2, 0.6, this.redMat, { vaultable: true });
    this.addGrating(-6, 21.5, 233, 2, 2);

    this.addPlatform(3, 22, 254, 10, 12, 3, this.whiteMat);
    this.addRedMarker(6, 22, 254, 'arrow');

    this.addPlatform(8.55, 22, 266, 0.5, 24, 14, this.redMat, { wallRunnable: true });

    this.addPlatform(0, 22.5, 280, 12, 12, 3, this.whiteMat);

    this.addPlatform(0, 24.15, 281, 12, 2.5, 1.5, this.redMat);
    const supportGeo = new THREE.BoxGeometry(0.15, 1.65, 0.15);
    for (const sx of [-5.5, 5.5]) {
      const support = new THREE.Mesh(supportGeo, this.darkMat);
      support.position.set(sx, 22.5 + 0.825, 281);
      support.castShadow = true;
      this.scene.add(support);
    }

    this.addACUnit(-4, 22.5, 284);

    this.checkpoints.add(0, 22.6, 276, Math.PI);
  }

  private buildSection6(): void {
    this.addPlatform(3, 23, 296, 8, 8, 3, this.whiteMat);
    this.addRedMarker(3, 23, 293, 'stripe');

    this.addPlatform(-2, 22.5, 311, 8, 10, 3, this.whiteMat);
    this.addRedMarker(-2, 22.5, 307, 'stripe');

    this.addPlatform(1, 23, 328, 10, 12, 3, this.whiteMat);
    this.addRedMarker(1, 23, 323, 'stripe');
    this.addACUnit(4, 23, 332);

    this.addPlatform(0, 22.5, 348, 14, 16, 3, this.whiteMat);
    this.addRailing(-7, 22.5, 348, 0.1, 14);
    this.addRailing(7, 22.5, 348, 0.1, 14);
    this.addGrating(-3, 22.5, 345, 3, 3);

    this.addRedMarker(0, 22.5, this.finishZ, 'gate');

    this.checkpoints.add(0, 22.6, 342, Math.PI);
  }
}
