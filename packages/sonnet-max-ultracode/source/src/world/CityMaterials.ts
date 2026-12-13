/**
 * Materials and procedural canvas textures for the city. A handful of tileable textures plus per-building
 * vertex-colour tint give endless variety. No custom GLSL: only MeshStandardMaterial / PointsMaterial.
 *
 * Texture tiles (all worldspace-scaled by the vertex UVs written in CityGenerator):
 *   white  : ONE bay wide x ONE floor high ribbon-window tile (spandrel, glass band, slab)
 *   glass  : THREE curtain-wall panels wide x ONE floor high (mullions + darker spandrel band)
 *   road   : atlas, see cityRoads.ts
 */
import * as THREE from 'three';

export interface CityMaterials {
  /** White mid-rise facade (map + vertex tint). */
  readonly white: THREE.MeshStandardMaterial;
  /** Blue reflective curtain wall (map + vertex tint + envMap). */
  readonly glass: THREE.MeshStandardMaterial;
  /** Untextured vertex-coloured material for roofs, clutter, accents. */
  readonly detail: THREE.MeshStandardMaterial;
  /** Same look as `detail` for InstancedMesh clutter: white base colour, tinted by the per-instance colour. */
  readonly instanced: THREE.MeshStandardMaterial;
  readonly road: THREE.MeshStandardMaterial;
  readonly ground: THREE.MeshStandardMaterial;
  /** Two blinking beacon materials (opposite phases). */
  readonly beaconA: THREE.PointsMaterial;
  readonly beaconB: THREE.PointsMaterial;
  dispose(): void;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CityMaterials: 2D canvas context unavailable');
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement, repeat: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 16; // clamped to the GPU maximum by the renderer
  t.needsUpdate = true;
  return t;
}

/**
 * White ribbon-window floor tile. Canvas top = top of the floor:
 *   0-15%   slab edge (white, with soft underside shadow)
 *   15-64%  continuous ribbon of blue-tinted glass
 *   64-100% white spandrel
 */
function drawWhiteFacade(ctx: CanvasRenderingContext2D, S: number): void {
  const gT = S * 0.15, gB = S * 0.64;
  // slab
  const slab = ctx.createLinearGradient(0, 0, 0, gT);
  slab.addColorStop(0, '#fcfdfe');
  slab.addColorStop(1, '#e9edf1');
  ctx.fillStyle = slab;
  ctx.fillRect(0, 0, S, gT);
  // glass band
  const glass = ctx.createLinearGradient(0, gT, 0, gB);
  glass.addColorStop(0, '#6f92b2');
  glass.addColorStop(0.4, '#8fb1cc');
  glass.addColorStop(1, '#5e7f9d');
  ctx.fillStyle = glass;
  ctx.fillRect(0, gT, S, gB - gT);
  // soft diagonal sky reflection streak
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(S * 0.12, gB);
  ctx.lineTo(S * 0.34, gB);
  ctx.lineTo(S * 0.52, gT);
  ctx.lineTo(S * 0.3, gT);
  ctx.closePath();
  ctx.fill();
  // head shadow below the slab
  ctx.fillStyle = 'rgba(34,52,72,0.32)';
  ctx.fillRect(0, gT, S, S * 0.03);
  // spandrel (slightly shaded just under the sill)
  const sp = ctx.createLinearGradient(0, gB, 0, S);
  sp.addColorStop(0, '#dfe5ea');
  sp.addColorStop(0.18, '#f6f8fa');
  sp.addColorStop(1, '#f1f4f6');
  ctx.fillStyle = sp;
  ctx.fillRect(0, gB, S, S - gB);
  // bright sill line
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, gB, S, S * 0.012);
  // mullions at the tile seam (drawn half on each side so the tiling is symmetric)
  ctx.fillStyle = '#e6ecf1';
  ctx.fillRect(0, gT, S * 0.012, gB - gT);
  ctx.fillRect(S - S * 0.012, gT, S * 0.012, gB - gT);
}

/** Curtain-wall tile: 3 panels x 1 floor, blue reflective glass with pale mullions and a darker spandrel. */
function drawGlassFacade(ctx: CanvasRenderingContext2D, S: number): void {
  const spandrel = S * 0.78;
  const base = ctx.createLinearGradient(0, 0, 0, spandrel);
  base.addColorStop(0, '#b4d3ec');
  base.addColorStop(0.5, '#86b2d8');
  base.addColorStop(1, '#6a98c4');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, spandrel);
  // spandrel band (floor slab behind tinted glass)
  const sp = ctx.createLinearGradient(0, spandrel, 0, S);
  sp.addColorStop(0, '#4c7ba5');
  sp.addColorStop(1, '#5c88b0');
  ctx.fillStyle = sp;
  ctx.fillRect(0, spandrel, S, S - spandrel);
  // slight per-panel brightness shift: reads as reflective panes without any noise
  const shifts = ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.0)', 'rgba(0,30,70,0.06)'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = shifts[i]!;
    ctx.fillRect((i * S) / 3, 0, S / 3, spandrel);
  }
  // transom between glass and spandrel + top edge
  ctx.fillStyle = '#d9e6f0';
  ctx.fillRect(0, spandrel - S * 0.006, S, S * 0.012);
  ctx.fillRect(0, 0, S, S * 0.008);
  // mullions
  ctx.fillStyle = '#dbe7f1';
  const mw = Math.max(2, Math.round(S * 0.007));
  for (let i = 0; i < 3; i++) {
    const x = Math.round((i * S) / 3);
    ctx.fillRect(x - mw, 0, mw * 2, S);
  }
  ctx.fillRect(S - mw, 0, mw, S);
}

/** Road atlas, see cityRoads.ts for the layout. v repeats, so every column is drawn full height. */
function drawRoadAtlas(ctx: CanvasRenderingContext2D, S: number): void {
  const asphalt = '#808992';
  ctx.fillStyle = asphalt;
  ctx.fillRect(0, 0, S, S);
  // --- street cross-section (0 .. S/2)
  const W = S / 2;
  // curb strips on both sides
  ctx.fillStyle = '#aab3bb';
  ctx.fillRect(0, 0, W * 0.06, S);
  ctx.fillRect(W * 0.94, 0, W * 0.06, S);
  // lane edge lines
  ctx.fillStyle = 'rgba(236,240,244,0.85)';
  ctx.fillRect(W * 0.1, 0, W * 0.014, S);
  ctx.fillRect(W * 0.886, 0, W * 0.014, S);
  // dashed centre line (two dashes per tile)
  ctx.fillStyle = 'rgba(240,243,246,0.9)';
  ctx.fillRect(W * 0.493, S * 0.06, W * 0.014, S * 0.34);
  ctx.fillRect(W * 0.493, S * 0.56, W * 0.014, S * 0.34);
  // --- zebra crossing column (S/2 .. 3S/4): white bars alternate along v
  ctx.fillStyle = asphalt;
  ctx.fillRect(S * 0.5, 0, S * 0.25, S);
  ctx.fillStyle = 'rgba(244,246,248,0.92)';
  ctx.fillRect(S * 0.5, S * 0.08, S * 0.25, S * 0.4);
  // --- plain asphalt column (3S/4 .. S) for intersections
  ctx.fillStyle = asphalt;
  ctx.fillRect(S * 0.75, 0, S * 0.25, S);
}

function drawBeacon(ctx: CanvasRenderingContext2D, S: number): void {
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,240,215,0.85)');
  g.addColorStop(1, 'rgba(255,225,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
}

export function createCityMaterials(envMap: THREE.Texture | null): CityMaterials {
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const w = makeCanvas(512, 512);
  drawWhiteFacade(w.ctx, 512);
  const whiteTex = track(toTexture(w.canvas, true));

  const g = makeCanvas(512, 512);
  drawGlassFacade(g.ctx, 512);
  const glassTex = track(toTexture(g.canvas, true));

  const r = makeCanvas(512, 512);
  drawRoadAtlas(r.ctx, 512);
  const roadTex = track(toTexture(r.canvas, true));

  const bc = makeCanvas(64, 64);
  drawBeacon(bc.ctx, 64);
  const beaconTex = track(new THREE.CanvasTexture(bc.canvas));
  beaconTex.colorSpace = THREE.SRGBColorSpace;
  beaconTex.needsUpdate = true;

  const white = new THREE.MeshStandardMaterial({
    name: 'city-white',
    map: whiteTex,
    vertexColors: true,
    roughness: 0.64,
    metalness: 0,
    envMap,
    envMapIntensity: 0.55,
  });
  const glass = new THREE.MeshStandardMaterial({
    name: 'city-glass',
    map: glassTex,
    vertexColors: true,
    roughness: 0.14,
    metalness: 0.4,
    envMap,
    envMapIntensity: 1.1,
  });
  const detail = new THREE.MeshStandardMaterial({
    name: 'city-detail',
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0.5,
  });
  const instanced = new THREE.MeshStandardMaterial({
    name: 'city-instanced',
    roughness: 0.82,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0.5,
  });
  const road = new THREE.MeshStandardMaterial({
    name: 'city-road',
    map: roadTex,
    roughness: 0.95,
    metalness: 0,
    envMap,
    envMapIntensity: 0.25,
    // coplanar with the ground plane: win the depth test at any distance (depth precision is poor at 1 km+)
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  });
  const ground = new THREE.MeshStandardMaterial({
    name: 'city-ground',
    color: 0xc4cbd2,
    roughness: 1,
    metalness: 0,
    envMap,
    envMapIntensity: 0.25,
  });
  const beacon = (): THREE.PointsMaterial =>
    new THREE.PointsMaterial({
      name: 'city-beacon',
      map: beaconTex,
      color: 0xfff1d8,
      size: 12,
      sizeAttenuation: true,
      transparent: true,
      depthWrite: false,
      opacity: 1,
    });
  const beaconA = beacon();
  const beaconB = beacon();

  return {
    white,
    glass,
    detail,
    instanced,
    road,
    ground,
    beaconA,
    beaconB,
    dispose(): void {
      white.dispose();
      glass.dispose();
      detail.dispose();
      instanced.dispose();
      road.dispose();
      ground.dispose();
      beaconA.dispose();
      beaconB.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
