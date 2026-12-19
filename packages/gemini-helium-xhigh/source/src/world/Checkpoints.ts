import * as THREE from 'three';
import type { Vec3 } from './CollisionWorld';
import type { MaterialLibrary } from './Materials';

export interface CheckpointMarker {
  index: number;
  label: string;
  section: string;
  spawnPos: Vec3;
  spawnYaw: number;
  ringMesh: THREE.Mesh;
  beaconLight: THREE.Mesh;
  activated: boolean;
}

export class CheckpointSystem {
  readonly markers: CheckpointMarker[] = [];
  readonly group = new THREE.Group();
  private currentIndex = 0;

  private readonly sharedRingGeo = new THREE.RingGeometry(1.15, 1.48, 32);
  private readonly sharedInnerGeo = new THREE.RingGeometry(0.45, 0.62, 24);
  private readonly sharedPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.65, 10);
  private readonly sharedBeaconGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);

  constructor() {
    this.sharedRingGeo.rotateX(-Math.PI / 2);
    this.sharedInnerGeo.rotateX(-Math.PI / 2);
  }

  addCheckpoint(
    index: number,
    label: string,
    section: string,
    pos: Vec3,
    yaw: number,
    mats: MaterialLibrary
  ): CheckpointMarker {
    const padGroup = new THREE.Group();
    padGroup.position.set(pos.x, pos.y + 0.025, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: index === 0 ? 0xff2b20 : 0x7a90a6,
      transparent: true,
      opacity: index === 0 ? 0.9 : 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(this.sharedRingGeo, ringMat);
    padGroup.add(ringMesh);

    const innerMesh = new THREE.Mesh(this.sharedInnerGeo, ringMat);
    padGroup.add(innerMesh);

    // Sleek minimal side marker post with glowing beacon diamond
    const beaconMat = new THREE.MeshStandardMaterial({
      color: index === 0 ? 0xff2a1e : 0xb8c8d8,
      emissive: index === 0 ? 0xff2a1e : 0x1a2836,
      emissiveIntensity: index === 0 ? 0.9 : 0.15,
      roughness: 0.25,
      metalness: 0.2,
    });

    if (index > 0) {
      const post = new THREE.Mesh(this.sharedPostGeo, mats.steelLight);
      post.position.set(-2.3, 0.825, 0);
      post.castShadow = true;
      padGroup.add(post);

      const beaconLight = new THREE.Mesh(this.sharedBeaconGeo, beaconMat);
      beaconLight.position.set(-2.3, 1.85, 0);
      beaconLight.rotation.set(Math.PI / 4, Math.PI / 4, 0);
      padGroup.add(beaconLight);

      const marker: CheckpointMarker = {
        index,
        label,
        section,
        spawnPos: { ...pos },
        spawnYaw: yaw,
        ringMesh,
        beaconLight,
        activated: false,
      };
      this.markers.push(marker);
      this.group.add(padGroup);
      return marker;
    }

    const dummyBeacon = new THREE.Mesh(this.sharedBeaconGeo, beaconMat);
    dummyBeacon.visible = false;
    padGroup.add(dummyBeacon);

    const startMarker: CheckpointMarker = {
      index,
      label,
      section,
      spawnPos: { ...pos },
      spawnYaw: yaw,
      ringMesh,
      beaconLight: dummyBeacon,
      activated: true,
    };
    this.markers.push(startMarker);
    this.group.add(padGroup);
    return startMarker;
  }

  activate(index: number): CheckpointMarker | null {
    const marker = this.markers.find((m) => m.index === index);
    if (!marker || marker.activated || index <= this.currentIndex) return null;

    marker.activated = true;
    this.currentIndex = index;

    const ringMat = marker.ringMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.setHex(0xff2b20);
    ringMat.opacity = 0.95;

    const bMat = marker.beaconLight.material as THREE.MeshStandardMaterial;
    bMat.color.setHex(0xff2a1e);
    bMat.emissive.setHex(0xff2a1e);
    bMat.emissiveIntensity = 1.05;

    return marker;
  }

  getCurrent(): CheckpointMarker {
    return this.markers.find((m) => m.index === this.currentIndex) ?? this.markers[0];
  }

  getTotalCount(): number {
    return this.markers.length - 1; // exclude start spawn
  }

  getCurrentIndex(): number {
    return this.currentIndex;
  }

  reset(): void {
    this.currentIndex = 0;
    for (const m of this.markers) {
      m.activated = m.index === 0;
      const ringMat = m.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.color.setHex(m.index === 0 ? 0xff2b20 : 0x7a90a6);
      ringMat.opacity = m.index === 0 ? 0.9 : 0.65;

      const bMat = m.beaconLight.material as THREE.MeshStandardMaterial;
      bMat.color.setHex(m.index === 0 ? 0xff2a1e : 0xb8c8d8);
      bMat.emissive.setHex(m.index === 0 ? 0xff2a1e : 0x1a2836);
      bMat.emissiveIntensity = m.index === 0 ? 0.9 : 0.15;
    }
  }

  update(time: number): void {
    for (const m of this.markers) {
      if (m.index > 0) {
        m.beaconLight.rotation.y = time * (m.activated ? 2.4 : 0.8);
        m.beaconLight.position.y = 1.85 + Math.sin(time * 2.5 + m.index) * 0.08;
      }
    }
  }

  dispose(): void {
    this.sharedRingGeo.dispose();
    this.sharedInnerGeo.dispose();
    this.sharedPostGeo.dispose();
    this.sharedBeaconGeo.dispose();
    for (const m of this.markers) {
      (m.ringMesh.material as THREE.Material).dispose();
      (m.beaconLight.material as THREE.Material).dispose();
    }
  }
}
