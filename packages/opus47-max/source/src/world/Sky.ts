import * as THREE from "three";

/**
 * A simple vertex-color gradient sky dome and matched lights.
 * Produces a bright, high-contrast look: cold white at the horizon,
 * saturated blue at the zenith.
 */
export function buildSky(scene: THREE.Scene): {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  updateSun: (center: THREE.Vector3) => void;
} {
  // --- Gradient sphere ---
  const geom = new THREE.SphereGeometry(900, 24, 16);
  // Flip inside out
  geom.scale(-1, 1, 1);
  // Per-vertex colours based on y coordinate
  const colors = new Float32Array(geom.attributes.position.count * 3);
  const zenith = new THREE.Color(0x6aaadf);
  const horizon = new THREE.Color(0xf2f7ff);
  const top = new THREE.Color(0x3d7cb8);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 900;
    let c: THREE.Color;
    if (y >= 0) {
      const t = Math.min(1, Math.pow(y, 0.9));
      const low = zenith.clone().lerp(top, t);
      c = horizon.clone().lerp(low, Math.min(1, t * 1.15 + 0.1));
    } else {
      // below horizon — fog colour
      c = horizon.clone().lerp(new THREE.Color(0xbfcad8), Math.min(1, -y * 1.2));
    }
    colors[i * 3 + 0] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(geom, mat);
  sky.renderOrder = -1000;
  scene.add(sky);

  // --- Fog ---
  scene.fog = new THREE.Fog(0xcadbea, 90, 650);

  // --- Lights ---
  const hemi = new THREE.HemisphereLight(0xdfecff, 0xcfd3d9, 0.65);
  hemi.position.set(0, 50, 0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d0, 1.35);
  sun.position.set(-40, 90, 30);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const d = 70;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.AmbientLight(0xffffff, 0.08);
  scene.add(fill);

  function updateSun(center: THREE.Vector3) {
    // Keep the shadow frustum centered on the player so shadows stay sharp.
    sun.target.position.set(center.x, center.y, center.z);
    sun.position.set(center.x - 40, center.y + 90, center.z + 30);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
  }

  return { sun, hemi, updateSun };
}
