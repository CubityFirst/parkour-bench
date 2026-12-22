/** Checkpoint rings and soft contact shadows. */
import * as THREE from 'three';
import { MeshBuilder } from './meshBuilder';
import { RED } from './materials';
import type { Box, LevelData, Solid } from './types';

export interface Overlay {
  group: THREE.Group;
  update(time: number, activeCheckpoint: number): void;
  dispose(): void;
}

/** A 1D alpha ramp: opaque at u = 0, clear at u = 1. */
function rampTexture(horizontal: boolean): THREE.DataTexture {
  const steps = 64;
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const a = Math.pow(1 - i / (steps - 1), 1.7);
    data.set([255, 255, 255, Math.round(a * 255)], i * 4);
  }
  const texture = new THREE.DataTexture(data, horizontal ? steps : 1, horizontal ? 1 : steps);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const GROUNDED = new Set<Solid['style']>(['ac', 'hut', 'tank', 'pylon', 'redBlock', 'redLedge', 'deck', 'mast']);

/** Darkening where an object meets its roof, clipped so it never hangs over an edge. */
function contactShadows(level: LevelData): MeshBuilder {
  const builder = new MeshBuilder();
  const roofs = level.solids.filter((s) => s.style === 'tower');
  for (const s of level.solids) {
    if (!GROUNDED.has(s.style)) continue;
    for (const roof of roofs) {
      const onIt =
        Math.abs(roof.maxY - s.minY) < 0.01 &&
        s.minX < roof.maxX &&
        s.maxX > roof.minX &&
        s.minZ < roof.maxZ &&
        s.maxZ > roof.minZ;
      if (onIt) ring(builder, s, roof, s.style === 'mast' ? 0.25 : 0.75, roof.maxY + 0.012);
    }
  }
  return builder;
}

function ring(builder: MeshBuilder, s: Box, roof: Box, width: number, y: number): void {
  const clamp = (x: number, z: number): [number, number, number] => [
    Math.min(roof.maxX, Math.max(roof.minX, x)),
    y,
    Math.min(roof.maxZ, Math.max(roof.minZ, z)),
  ];
  // Inner and outer corners, going round so each quad faces up.
  const inner: [number, number][] = [
    [s.minX, s.minZ],
    [s.minX, s.maxZ],
    [s.maxX, s.maxZ],
    [s.maxX, s.minZ],
  ];
  const outward: [number, number][] = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = inner[i];
    const b = inner[j];
    builder.quad(
      [
        clamp(a[0], a[1]),
        clamp(a[0] + outward[i][0] * width, a[1] + outward[i][1] * width),
        clamp(b[0] + outward[j][0] * width, b[1] + outward[j][1] * width),
        clamp(b[0], b[1]),
      ],
      [[0, 0.5], [1, 0.5], [1, 0.5], [0, 0.5]],
    );
  }
}

interface Marker {
  id: number;
  ring: THREE.MeshBasicMaterial;
  beam: THREE.Mesh;
  pulse: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  reachedAt: number | null;
}

export function createOverlay(level: LevelData): Overlay {
  const group = new THREE.Group();
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(item: T): T => {
    owned.push(item);
    return item;
  };

  const shadowGeometry = own(contactShadows(level).build());
  const shadowMaterial = own(
    new THREE.MeshBasicMaterial({
      color: 0x14264a,
      map: own(rampTexture(true)),
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -3,
    }),
  );
  group.add(new THREE.Mesh(shadowGeometry, shadowMaterial));

  const beamRamp = own(rampTexture(false));
  const beamMaterial = (opacity: number) =>
    own(
      new THREE.MeshBasicMaterial({
        color: RED,
        map: beamRamp,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
  const ringGeometry = own(new THREE.RingGeometry(0.82, 1.02, 40).rotateX(-Math.PI / 2));
  const columnGeometry = own(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 32, 1, true).translate(0, 0.75, 0));
  const columnMaterial = beamMaterial(0.34);

  const markers: Marker[] = level.checkpoints.map((checkpoint) => {
    const { x, y, z } = checkpoint.spawn;
    const ringMaterial = own(new THREE.MeshBasicMaterial({ color: RED, transparent: true, depthWrite: false }));
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.position.set(x, y + 0.055, z);
    const beam = new THREE.Mesh(columnGeometry, columnMaterial);
    beam.position.set(x, y, z);
    const pulse = new THREE.Mesh(
      ringGeometry,
      own(new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, depthWrite: false })),
    );
    pulse.position.set(x, y + 0.07, z);
    pulse.visible = false;
    group.add(ringMesh, beam, pulse);
    return { id: checkpoint.id, ring: ringMaterial, beam, pulse, reachedAt: null };
  });

  return {
    group,
    update(time, activeCheckpoint) {
      for (const marker of markers) {
        const reached = marker.id <= activeCheckpoint;
        marker.beam.visible = !reached;
        marker.ring.color.set(reached ? 0xbfe8ff : RED);
        marker.ring.opacity = reached ? 0.9 : 0.6 + Math.sin(time * 3) * 0.25;
        if (!reached) marker.reachedAt = null;
        else marker.reachedAt ??= time;
        const age = marker.reachedAt === null ? 2 : time - marker.reachedAt;
        marker.pulse.visible = age < 1.2;
        if (marker.pulse.visible) {
          marker.pulse.scale.setScalar(1 + age * 3);
          marker.pulse.material.opacity = 1 - age / 1.2;
        }
      }
    },
    dispose() {
      for (const item of owned) item.dispose();
    },
  };
}
