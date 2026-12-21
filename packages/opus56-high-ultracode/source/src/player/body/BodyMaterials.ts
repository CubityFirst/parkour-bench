import * as THREE from 'three';

export interface BodyMaterials {
  /** Sleeves, trousers and jacket. */
  cloth: THREE.MeshStandardMaterial;
  /** Gloves, shoes and the trolley. */
  gear: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  dispose(): void;
}

/** A fine rib weave, tiled every 24 mm; tube UVs are in metres. */
function createWeave(): THREE.DataTexture {
  const size = 64;
  const ribs = 8;
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const rib = 0.5 + 0.5 * Math.cos((column / size) * ribs * Math.PI * 2);
      const thread = 0.5 + 0.5 * Math.cos((row / size) * ribs * 2 * Math.PI * 2);
      const value = Math.round(255 * (0.75 * rib + 0.25 * thread));
      data.set([value, value, value, 255], (row * size + column) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / 0.024);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createBodyMaterials(): BodyMaterials {
  const weave = createWeave();
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: weave, bumpScale: 0.16 });
  const gear = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  return {
    cloth, gear, skin,
    dispose() {
      weave.dispose();
      cloth.dispose();
      gear.dispose();
      skin.dispose();
    },
  };
}
