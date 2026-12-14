import * as THREE from 'three';
import { ColliderKind, CollisionWorld } from './CollisionWorld';
import { makeCheckerTexture, makeConcreteTexture, makeFacadeTexture, makeSignTexture } from './Materials';

type V3 = [number, number, number];

interface RoofDefinition {
  x: number;
  z: number;
  width: number;
  depth: number;
  top: number;
  variant: number;
}

export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly finishZ = -422;
  readonly checkpoints: THREE.Group[] = [];
  private readonly concreteMap = makeConcreteTexture();
  private readonly white = new THREE.MeshStandardMaterial({ color: 0xe9eeec, roughness: 0.82 });
  private readonly trim = new THREE.MeshStandardMaterial({ color: 0xf5f7f4, roughness: 0.58 });
  private readonly red = new THREE.MeshStandardMaterial({ color: 0xe53228, roughness: 0.48, metalness: 0.08 });
  private readonly darkRed = new THREE.MeshStandardMaterial({ color: 0xa9201c, roughness: 0.55 });
  private readonly dark = new THREE.MeshStandardMaterial({ color: 0x25353c, roughness: 0.64, metalness: 0.22 });
  private readonly metal = new THREE.MeshStandardMaterial({ color: 0x92a3a8, roughness: 0.42, metalness: 0.48 });
  private readonly flags: THREE.Mesh[] = [];
  private readonly beaconMaterials: THREE.MeshStandardMaterial[] = [];

  constructor(scene: THREE.Scene) {
    this.group.name = 'Playable rooftop course';
    scene.add(this.group);
    this.buildCourse();
    this.buildStartScaffold();
    this.buildCheckpoints();
    this.buildFinish();
  }

  update(time: number): void {
    for (let index = 0; index < this.flags.length; index++) {
      const flag = this.flags[index];
      flag.rotation.y = Math.sin(time * 2.2 + index * 1.7) * 0.08;
    }
    for (let index = 0; index < this.checkpoints.length; index++) {
      const marker = this.checkpoints[index];
      marker.rotation.y = Math.sin(time * 0.7 + index) * 0.035;
    }
  }

  activateCheckpoint(index: number): void {
    for (let markerIndex = 0; markerIndex < this.beaconMaterials.length; markerIndex++) {
      const material = this.beaconMaterials[markerIndex];
      material.emissiveIntensity = markerIndex <= index ? 1.4 : 0.15;
    }
  }

  private buildCourse(): void {
    const roofs: RoofDefinition[] = [
      { x: 0, z: -6, width: 26, depth: 44, top: 0, variant: 1 },
      { x: 0, z: -46, width: 20, depth: 28, top: 0.5, variant: 0 },
      { x: 1, z: -78, width: 18, depth: 28, top: 1.25, variant: 2 },
      { x: 0, z: -112, width: 20, depth: 30, top: 1.25, variant: 1 },
      { x: 0, z: -151, width: 22, depth: 40, top: 1.25, variant: 0 },
      { x: 0, z: -188, width: 18, depth: 26, top: 2, variant: 2 },
      { x: 0, z: -241, width: 22, depth: 34, top: 2, variant: 1 },
      { x: 0, z: -279, width: 20, depth: 34, top: 3, variant: 0 },
      { x: 0, z: -338, width: 22, depth: 38, top: 3, variant: 2 },
      { x: 0, z: -379, width: 18, depth: 28, top: 2, variant: 1 },
      { x: 0, z: -418, width: 22, depth: 34, top: 2, variant: 0 },
    ];
    roofs.forEach((roof, index) => this.createRoof(roof, index));

    this.createVault(0, 0.375, -10, 4.4, 0.75, 1.0);
    this.createAC(-7.2, 0, -19, 2.4, 1.05, 1.8);
    this.createAC(6.8, 0, -2, 2.0, 0.9, 1.6);
    this.createArrow(0, 0, -21, 1.25);
    this.createTakeoffStrip(0, 0, -27.3, 9);
    this.createLandingStrip(0, 0.5, -33, 8);

    this.createAC(-5.8, 0.5, -47, 2.2, 0.95, 1.7);
    this.createArrow(1, 0.5, -55, 1.0);
    this.createTakeoffStrip(0, 0.5, -59.3, 7);
    this.createAC(6.4, 1.25, -75, 1.8, 0.85, 1.8);
    this.createArrow(0, 1.25, -86, 1.0);
    this.createTakeoffStrip(1, 1.25, -91.3, 6.5);
    this.createAC(-6.2, 1.25, -112, 2.3, 1.0, 1.6);
    this.createArrow(0, 1.25, -121, 1.0);
    this.createTakeoffStrip(0, 1.25, -126.3, 7);

    this.createDuctBarrier(0, 1.25, -141, 8.5);
    this.createDuctBarrier(0, 1.25, -156, 8.5);
    this.createDuctBarrier(-2.4, 1.25, -165, 5.6);
    this.createAC(7.2, 1.25, -148, 2.1, 0.95, 2.0);
    this.createAC(-7.6, 1.25, -161, 1.9, 0.85, 1.7);
    this.createArrow(0, 1.25, -134, 0.9);
    this.createArrow(0, 1.25, -150, 0.9);
    this.createTakeoffStrip(0, 1.25, -170.3, 7.5);

    this.createArrow(0, 2, -181, 1.0);
    this.createArrow(1.25, 2, -190, 1.0);
    this.createArrow(2.15, 2, -197, 1.0);
    this.createWallRun(3, 4, -213.5, 31, 6, 'right');
    this.createTakeoffStrip(2.1, 2, -200.3, 4.8);
    this.createLandingStrip(1.6, 2, -225.2, 7);

    this.createVault(0, 2.45, -243, 5.2, 0.9, 1.05);
    this.createAC(-7.2, 2, -234, 2.1, 0.9, 1.7);
    this.createArrow(0, 2, -251, 1.0);
    this.createTakeoffStrip(0, 2, -257.3, 7.5);
    this.createVault(0, 3.425, -271, 4.7, 0.85, 1.0);
    this.createDuctBarrier(0, 3, -285, 8.2);
    this.createAC(6.7, 3, -275, 2.0, 0.95, 1.7);
    this.createArrow(-1.1, 3, -291, 1.0);
    this.createWallRun(-3, 5, -308.5, 31, 6, 'left');
    this.createTakeoffStrip(-2, 3, -295.3, 4.8);
    this.createLandingStrip(-1.5, 3, -320.2, 7);

    this.createAC(6.8, 3, -338, 2.4, 1.05, 1.8);
    this.createAC(-6.9, 3, -348, 1.9, 0.85, 1.8);
    this.createArrow(0, 3, -349, 1.0);
    this.createTakeoffStrip(0, 3, -356.3, 8);
    this.createLandingStrip(0, 2, -366.1, 7.5);
    this.createArrow(0, 2, -384, 1.1);
    this.createTakeoffStrip(0, 2, -392.3, 7);
    this.createLandingStrip(0, 2, -402.1, 8);
    this.createArrow(0, 2, -410, 1.2);

    this.addCourseSigns();
  }

  private createRoof(definition: RoofDefinition, index: number): void {
    const { x, z, width, depth, top, variant } = definition;
    const height = top + 42;
    const facadeMap = makeFacadeTexture(variant);
    facadeMap.repeat.set(Math.max(1, width / 18), Math.max(2, height / 20));
    const facade = new THREE.MeshStandardMaterial({
      map: facadeMap,
      color: 0xffffff,
      roughness: variant === 2 ? 0.34 : 0.6,
      metalness: variant === 2 ? 0.16 : 0.03,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.16, depth), facade);
    body.position.set(x, -42 + (height - 0.16) * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const concreteMap = this.concreteMap.clone();
    concreteMap.needsUpdate = true;
    concreteMap.repeat.set(width / 6, depth / 6);
    const concrete = new THREE.MeshStandardMaterial({ map: concreteMap, color: 0xf3f4f0, roughness: 0.9 });
    this.box([width + 0.18, 0.18, depth + 0.18], [x, top - 0.09, z], concrete, null);
    this.collision.addBox(new THREE.Vector3(x, -42 + height * 0.5, z), new THREE.Vector3(width, height, depth), 'solid', `roof-${index}`);

    this.box([width + 0.4, 0.18, 0.32], [x, top - 0.05, z + depth * 0.5], this.trim, null);
    this.box([width + 0.4, 0.18, 0.32], [x, top - 0.05, z - depth * 0.5], this.trim, null);
    this.box([0.28, 0.46, depth], [x - width * 0.5 + 0.14, top + 0.23, z], this.white, 'solid');
    this.box([0.28, 0.46, depth], [x + width * 0.5 - 0.14, top + 0.23, z], this.white, 'solid');
    this.box([0.38, 0.08, depth + 0.15], [x - width * 0.5 + 0.14, top + 0.49, z], this.trim, null);
    this.box([0.38, 0.08, depth + 0.15], [x + width * 0.5 - 0.14, top + 0.49, z], this.trim, null);

    const drain = new THREE.Mesh(new THREE.PlaneGeometry(0.18, depth - 1), this.dark);
    drain.rotation.x = -Math.PI / 2;
    drain.position.set(x - width * 0.5 + 0.65, top + 0.006, z);
    this.group.add(drain);

    if (index === 0) {
      this.box([width, 1.05, 0.25], [x, top + 0.525, z + depth * 0.5 - 0.12], this.white, 'solid');
      this.box([width, 0.09, 0.35], [x, top + 1.08, z + depth * 0.5 - 0.12], this.trim, null);
    }

    if (index % 2 === 0) this.createPipeRun(x + width * 0.5 - 1.15, top + 0.24, z, Math.min(depth - 4, 16));
    if (index === 2 || index === 6 || index === 9) this.createFlag(x - width * 0.5 + 0.8, top, z - depth * 0.25);
  }

  private createVault(x: number, y: number, z: number, width: number, height: number, depth: number): void {
    this.box([width, height, depth], [x, y, z], this.red, 'vault', 'vault');
    this.box([width + 0.08, 0.07, depth + 0.08], [x, y + height * 0.5 + 0.035, z], this.trim, null);
    for (const offset of [-width * 0.3, 0, width * 0.3]) {
      this.box([0.06, height * 0.65, depth + 0.015], [x + offset, y, z], this.darkRed, null);
    }
  }

  private createDuctBarrier(x: number, roofY: number, z: number, width: number): void {
    const clearance = 1.04;
    const height = 0.7;
    this.box([width, height, 1.15], [x, roofY + clearance + height * 0.5, z], this.red, 'solid', 'slide-barrier');
    this.box([width + 0.2, 0.1, 1.3], [x, roofY + clearance + height + 0.05, z], this.darkRed, null);
    for (const side of [-1, 1]) {
      this.box([0.24, 1.75, 0.4], [x + side * (width * 0.5 + 0.1), roofY + 0.875, z], this.dark, 'solid');
    }
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.7, 0.16), this.trim);
    stripe.position.set(x, roofY + clearance + height * 0.52, z + 0.581);
    this.group.add(stripe);
  }

  private createWallRun(x: number, y: number, z: number, depth: number, height: number, side: 'left' | 'right'): void {
    this.box([0.5, height, depth], [x, y, z], this.red, 'wallrun', `wall-${side}`);
    const faceX = side === 'right' ? x - 0.256 : x + 0.256;
    const texture = makeSignTexture('WALL RUN', side === 'right' ? 'STEER RIGHT  //  SPACE TO KICK OFF' : 'STEER LEFT  //  SPACE TO KICK OFF', '#d92e25', '#ffffff', true);
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.35), material);
    sign.position.set(faceX, y + 0.55, z + 2.5);
    sign.rotation.y = side === 'right' ? -Math.PI / 2 : Math.PI / 2;
    this.group.add(sign);
    for (const offset of [-depth * 0.42, depth * 0.42]) {
      this.box([0.62, 0.16, 1.7], [x, y + height * 0.5 + 0.08, z + offset], this.trim, null);
    }
  }

  private createAC(x: number, roofY: number, z: number, width: number, height: number, depth: number): void {
    const y = roofY + height * 0.5;
    this.box([width, height, depth], [x, y, z], this.metal, height <= 1.1 ? 'vault' : 'solid', 'air-conditioning');
    this.box([width + 0.12, 0.09, depth + 0.12], [x, roofY + height + 0.045, z], this.trim, null);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(width, depth) * 0.29, Math.min(width, depth) * 0.29, 0.04, 20), this.dark);
    fan.position.set(x, roofY + height + 0.105, z);
    this.group.add(fan);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.055, 12), this.metal);
    hub.position.copy(fan.position).y += 0.025;
    this.group.add(hub);
    for (let index = 0; index < 4; index++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.09), this.metal);
      blade.position.copy(fan.position).y += 0.03;
      blade.rotation.y = index * Math.PI * 0.5 + 0.3;
      this.group.add(blade);
    }
    this.box([0.09, height * 0.6, depth + 0.025], [x - width * 0.32, y, z], this.red, null);
  }

  private createPipeRun(x: number, y: number, z: number, length: number): void {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, length, 10), this.red);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, y, z);
    pipe.castShadow = true;
    this.group.add(pipe);
    for (const offset of [-length * 0.38, 0, length * 0.38]) {
      this.box([0.45, 0.09, 0.13], [x, y - 0.15, z + offset], this.dark, null);
    }
  }

  private createArrow(x: number, y: number, z: number, scale: number): void {
    const shape = new THREE.Shape();
    shape.moveTo(0, -1.1);
    shape.lineTo(0.8, 0.05);
    shape.lineTo(0.3, 0.05);
    shape.lineTo(0.3, 1.0);
    shape.lineTo(-0.3, 1.0);
    shape.lineTo(-0.3, 0.05);
    shape.lineTo(-0.8, 0.05);
    shape.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(shape), this.red);
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.set(x, y + 0.014, z);
    arrow.scale.setScalar(scale);
    this.group.add(arrow);
  }

  private createTakeoffStrip(x: number, y: number, z: number, width: number): void {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.5), this.red);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, y + 0.016, z);
    this.group.add(strip);
  }

  private createLandingStrip(x: number, y: number, z: number, width: number): void {
    for (const offset of [-0.32, 0.32]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.09), this.red);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(x, y + 0.015, z + offset);
      this.group.add(strip);
    }
  }

  private createFlag(x: number, y: number, z: number): void {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8), this.dark);
    pole.position.set(x, y + 1.3, z);
    this.group.add(pole);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(1.05, -0.3);
    shape.lineTo(0, -0.65);
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(shape), this.red);
    flag.position.set(x, y + 2.5, z);
    this.flags.push(flag);
    this.group.add(flag);
  }

  private buildStartScaffold(): void {
    const x = -7;
    const z = -5;
    this.box([4.2, 0.16, 3.3], [x, 0.08, z], this.red, 'solid');
    for (const dx of [-1.55, 1.55]) {
      for (const dz of [-1.1, 1.1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 8.5, 10), this.red);
        pole.position.set(x + dx, 4.25, z + dz);
        pole.castShadow = true;
        this.group.add(pole);
      }
    }
    for (const y of [2.5, 5.2, 7.8]) {
      this.box([3.35, 0.12, 0.12], [x, y, z - 1.1], this.darkRed, null);
      this.box([3.35, 0.12, 0.12], [x, y, z + 1.1], this.darkRed, null);
    }
    this.box([1.35, 1.55, 0.5], [x, 3.25, z + 1.15], this.red, null);
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 8.2, z),
      new THREE.Vector3(-20, 6.5, -32),
      new THREE.Vector3(-40, 10, -75),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 32, 0.035, 6, false), this.dark);
    this.group.add(cable);
    this.createFlag(-10.5, 0, -14);
  }

  private buildCheckpoints(): void {
    const definitions = [
      { z: -100, y: 1.25, label: '02' },
      { z: -178, y: 2, label: '03' },
      { z: -227, y: 2, label: '04' },
      { z: -323, y: 3, label: '05' },
      { z: -367, y: 2, label: '06' },
    ];
    for (const definition of definitions) {
      const marker = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: 0xe53228, emissive: 0xe53228, emissiveIntensity: 0.15 });
      this.beaconMaterials.push(material);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.5, 0.09), this.dark);
        post.position.set(side * 5.8, 1.25, 0);
        marker.add(post);
        const light = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), material);
        light.position.set(side * 5.8, 2.05, 0);
        marker.add(light);
      }
      const line = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.13), material);
      line.rotation.x = -Math.PI / 2;
      line.position.y = 0.018;
      marker.add(line);
      marker.position.set(0, definition.y, definition.z);
      marker.userData.label = definition.label;
      this.checkpoints.push(marker);
      this.group.add(marker);
    }
  }

  private buildFinish(): void {
    const z = -423;
    const y = 2;
    for (const side of [-1, 1]) {
      this.box([0.36, 5.4, 0.45], [side * 5.5, y + 2.7, z], this.red, 'solid');
      this.box([0.8, 0.12, 0.9], [side * 5.5, y + 0.06, z], this.dark, null);
    }
    this.box([11.4, 0.35, 0.5], [0, y + 5.25, z], this.red, null);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 2.05),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('FINISH', 'ROOFTOP FLOW  //  TRIAL 01', '#df332a', '#ffffff', true), side: THREE.DoubleSide }),
    );
    banner.position.set(0, y + 4.25, z + 0.28);
    this.group.add(banner);
    const checker = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2),
      new THREE.MeshBasicMaterial({ map: makeCheckerTexture() }),
    );
    checker.rotation.x = -Math.PI / 2;
    checker.position.set(0, y + 0.02, z + 0.3);
    this.group.add(checker);
  }

  private addCourseSigns(): void {
    const signs = [
      { title: 'FLOW / 01', sub: 'MOVE WITH INTENT', x: 10.8, y: 3.0, z: -19, rotation: -Math.PI / 2 },
      { title: 'UNDER / 03', sub: 'STAY LOW. KEEP SPEED.', x: -10.8, y: 4.2, z: -150, rotation: Math.PI / 2 },
      { title: 'AER CITY', sub: 'ABOVE THE EVERYDAY', x: 10.8, y: 5.0, z: -339, rotation: -Math.PI / 2 },
    ];
    for (const item of signs) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.5, 2.75),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(item.title, item.sub), side: THREE.DoubleSide }),
      );
      sign.position.set(item.x, item.y, item.z);
      sign.rotation.y = item.rotation;
      this.group.add(sign);
    }
  }

  private box(size: V3, position: V3, material: THREE.Material, collision: ColliderKind | null = 'solid', label?: string): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collision) this.collision.addBox(mesh.position, new THREE.Vector3(...size), collision, label);
    return mesh;
  }
}
