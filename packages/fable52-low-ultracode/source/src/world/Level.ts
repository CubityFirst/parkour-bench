/**
 * ROOFTOP FLOW - the level.
 *
 * One continuous rooftop route heading down -Z. Everything is axis-aligned
 * boxes; every solid visual is registered as a collider through LevelBuilder.
 *
 * Roofs (x range, z range from near edge to far edge, top Y):
 *   A  start / tutorial   x[-11, 11]  z[   6.0,  -44.0]  y  0.0
 *   B  rooftop jumps      x[ -9,  9]  z[ -47.0,  -65.0]  y  0.0
 *   C                     x[ -3, 13]  z[ -69.0,  -85.0]  y  0.6
 *   D                     x[-12,  4]  z[ -89.5, -103.5]  y -1.2
 *   bridge (1.4 m wide)   x[-4.7,-3.3] z[-103.5, -114.5] y -1.2
 *   E                     x[-12,  6]  z[-114.5, -130.5]  y -1.2
 *   F  sliding + wall run x[ -8,  8]  z[-134.0, -184.0]  y -0.4
 *   H  combination start  x[ -8,  8]  z[-195.5, -212.0]  y -1.0
 *   I  vault + wall run   x[ -8,  6]  z[-216.5, -236.5]  y -1.5
 *   J  slide + ledge      x[ -8,  6]  z[-247.5, -275.0]  y -2.0
 *   K  final sprint start x[ -9,  7]  z[-275.0, -291.0]  y -0.3
 *   L                     x[ -5,  7]  z[-295.5, -308.5]  y -1.1
 *   M                     x[ -3,  9]  z[-314.5, -327.5]  y -2.9
 *   N                     x[ -4,  8]  z[-332.5, -345.5]  y -3.7
 *   O  finish             x[-12, 14]  z[-350.0, -384.0]  y -4.7
 *
 * Gap check against TUNING (sprint 9.6 m/s, jump 8.0 m/s, gravity 24):
 * reach = 9.6 * t, where t solves 8t - 12t^2 = dY.
 *
 *   #  from -> to     take-off z  landing z   gap    dY     reach   how
 *   1  A -> B           -44.0      -47.0      3.0    0.0    6.4 m   jump (walk jump 4.0 also clears)
 *   2  B -> C           -65.0      -69.0      4.0   +0.6    5.6 m   sprint jump
 *   3  C -> D           -85.0      -89.5      4.5   -1.8    8.1 m   sprint jump, 14 m landing roof
 *   4  D -> E          -103.5     -114.5      0     0.0     -       11 m bridge, 1.4 m wide
 *   5  E -> F          -130.5     -134.0      3.5   +0.8    5.2 m   sprint jump
 *   6  F -> H          -184.0     -195.5     11.5   -0.6   16 m     wall run, panel on the RIGHT
 *                                                                   (face x = 8.0, z -181 .. -198.5)
 *   7  H -> I          -212.0     -216.5      4.5   -0.5    6.9 m   sprint jump
 *   8  I -> J          -236.5     -247.5     11.0   -0.5   16 m     wall run, panel on the LEFT
 *                                                                   (face x = -8.0, z -233.5 .. -250.5)
 *   9  J -> K          -275.0     -275.0      0     +1.7    -       mantle (max 2.25, jump apex 1.33)
 *  10  K -> L          -291.0     -295.5      4.5   -0.8    7.2 m   sprint jump
 *  11  L -> M          -308.5     -314.5      6.0   -1.8    8.1 m   sprint jump, 13 m landing roof
 *  12  M -> N          -327.5     -332.5      5.0   -0.8    7.2 m   sprint jump
 *  13  N -> O          -345.5     -350.0      4.5   -1.0    7.5 m   sprint jump, 22 m run-in to the gate
 *
 * Slide openings are 1.15 m high (slide collider 0.9, standing 1.8) and the
 * structure above each one is 3.0 m tall, above the 2.25 m mantle limit.
 * Route length is about 385 m.
 */
import * as THREE from 'three';
import type { CheckpointDef, HintZone, ICollisionWorld, ILevel, RouteNode, SpawnPoint } from '../types';
import { CityGenerator } from './CityGenerator';
import { BoxBatch, GROUND_Y, LevelBuilder } from './LevelBuilder';
import { createLevelMaterials, mulberry32, SKY_COLORS, type LevelMaterials } from './Materials';

interface Roof {
  x0: number; x1: number;
  /** Near edge (towards the start, larger z) and far edge (smaller z). */
  zNear: number; zFar: number;
  top: number;
}

const A: Roof = { x0: -11, x1: 11, zNear: 6, zFar: -44, top: 0 };
const B: Roof = { x0: -9, x1: 9, zNear: -47, zFar: -65, top: 0 };
const C: Roof = { x0: -3, x1: 13, zNear: -69, zFar: -85, top: 0.6 };
const D: Roof = { x0: -12, x1: 4, zNear: -89.5, zFar: -103.5, top: -1.2 };
const E: Roof = { x0: -12, x1: 6, zNear: -114.5, zFar: -130.5, top: -1.2 };
const F: Roof = { x0: -8, x1: 8, zNear: -134, zFar: -184, top: -0.4 };
const H: Roof = { x0: -8, x1: 8, zNear: -195.5, zFar: -212, top: -1.0 };
const I: Roof = { x0: -8, x1: 6, zNear: -216.5, zFar: -236.5, top: -1.5 };
const J: Roof = { x0: -8, x1: 6, zNear: -247.5, zFar: -275, top: -2.0 };
const K: Roof = { x0: -9, x1: 7, zNear: -275, zFar: -291, top: -0.3 };
const L: Roof = { x0: -5, x1: 7, zNear: -295.5, zFar: -308.5, top: -1.1 };
const M: Roof = { x0: -3, x1: 9, zNear: -314.5, zFar: -327.5, top: -2.9 };
const N: Roof = { x0: -4, x1: 8, zNear: -332.5, zFar: -345.5, top: -3.7 };
const O: Roof = { x0: -12, x1: 14, zNear: -350, zFar: -384, top: -4.7 };
const ROOFS: Roof[] = [A, B, C, D, E, F, H, I, J, K, L, M, N, O];

const BRIDGE = { x0: -4.7, x1: -3.3, zNear: -103.5, zFar: -114.5, top: -1.2 };

/** Finish gate on roof O. */
const GATE = { z: -372.1, openX0: -4, openX1: 6, pillar: 1.2, height: 7.2, clear: 6.0 };

/** Direction towards the sun (behind and to the left of the runner). */
const SUN_DIR = new THREE.Vector3(-0.55, 0.78, 0.36).normalize();
const SHADOW_HALF = 70;
const SHADOW_MAP = 2048;
const SUN_DISTANCE = 240;

/** Yaw that looks from one XZ point towards another (yaw 0 = -Z). */
function yawTo(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(-(toX - fromX), -(toZ - fromZ));
}

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  // rotate with the camera but never translate, and pin to the far plane
  vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
  gl_Position = p.xyww;
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vDir;

float hash( vec2 p ) {
  return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
float noise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = hash( i );
  float b = hash( i + vec2( 1.0, 0.0 ) );
  float c = hash( i + vec2( 0.0, 1.0 ) );
  float d = hash( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}
float fbm( vec2 p ) {
  float v = 0.0;
  float a = 0.5;
  for ( int i = 0; i < 4; i ++ ) {
    v += a * noise( p );
    p = p * 2.03 + vec2( 17.0, 9.0 );
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize( vDir );
  float h = clamp( d.y, 0.0, 1.0 );
  // bright blue zenith falling to a pale hazy horizon
  vec3 col = mix( uZenith, uHorizon, pow( 1.0 - h, 3.2 ) );

  // a few soft clouds, projected on a plane high above
  vec2 cuv = d.xz / ( d.y + 0.18 ) * 0.55 + vec2( uTime * 0.004, 0.0 );
  float n = fbm( cuv );
  float cloud = smoothstep( 0.56, 0.82, n ) * smoothstep( 0.03, 0.28, d.y );
  col = mix( col, vec3( 1.0 ), cloud * 0.8 );

  // sun disc and glow
  float s = max( dot( d, uSunDir ), 0.0 );
  col += vec3( 1.0, 0.96, 0.86 ) * ( pow( s, 1400.0 ) * 6.0 + pow( s, 24.0 ) * 0.22 );

  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

interface Marker {
  material: THREE.MeshStandardMaterial;
  reached: boolean;
}

export class Level implements ILevel {
  readonly spawn: SpawnPoint;
  readonly checkpoints: CheckpointDef[] = [];
  readonly hints: HintZone[] = [];
  readonly finishMin: THREE.Vector3;
  readonly finishMax: THREE.Vector3;
  readonly killY: number;
  readonly route: RouteNode[] = [];

  private readonly scene: THREE.Scene;
  private readonly group = new THREE.Group();
  private readonly materials: LevelMaterials;
  private readonly city: CityGenerator;
  private readonly ownedGeometries: THREE.BufferGeometry[] = [];
  private readonly ownedMaterials: THREE.Material[] = [];
  private readonly markers: Marker[] = [];
  private readonly sun: THREE.DirectionalLight;
  private readonly sunRight = new THREE.Vector3();
  private readonly sunUp = new THREE.Vector3();
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly beaconMaterial: THREE.MeshStandardMaterial;
  private readonly beamMaterial: THREE.MeshBasicMaterial;
  private readonly prevFog: THREE.Scene['fog'];
  private readonly prevBackground: THREE.Scene['background'];

  constructor(scene: THREE.Scene, world: ICollisionWorld) {
    this.scene = scene;
    this.group.name = 'level';
    this.materials = createLevelMaterials(SUN_DIR);
    const b = new LevelBuilder(world, this.materials);

    // ------------------------------------------------------------ atmosphere
    this.prevFog = scene.fog;
    this.prevBackground = scene.background;
    const horizon = new THREE.Color(SKY_COLORS.horizon);
    scene.fog = new THREE.FogExp2(horizon.getHex(), 0.0018);
    scene.background = horizon.clone();

    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uZenith: { value: new THREE.Color(SKY_COLORS.zenith) },
        uHorizon: { value: horizon.clone() },
        uSunDir: { value: SUN_DIR.clone() },
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyGeo = new THREE.SphereGeometry(1, 32, 16);
    const sky = new THREE.Mesh(skyGeo, this.skyMaterial);
    sky.name = 'sky';
    sky.frustumCulled = false;
    sky.renderOrder = -1000;
    this.ownedGeometries.push(skyGeo);
    this.ownedMaterials.push(this.skyMaterial);
    this.group.add(sky);

    // ---------------------------------------------------------------- lights
    const hemi = new THREE.HemisphereLight(0xc4ddff, 0xe9e4da, 1.25);
    this.group.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff2de, 3.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    const sc = this.sun.shadow.camera;
    sc.left = -SHADOW_HALF;
    sc.right = SHADOW_HALF;
    sc.top = SHADOW_HALF;
    sc.bottom = -SHADOW_HALF;
    sc.near = 20;
    sc.far = SUN_DISTANCE + 220;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 2.5;
    this.group.add(this.sun);
    this.group.add(this.sun.target);
    // light-space basis used to snap the shadow camera to whole texels
    this.sunRight.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize();
    this.sunUp.crossVectors(SUN_DIR, this.sunRight).normalize();

    // ------------------------------------------------------- route buildings
    for (const r of ROOFS) b.building(r.x0, r.x1, r.zFar, r.zNear, r.top, 'white', 'roof');
    this.buildParapets(b);
    this.buildSection1(b);
    this.buildSection2(b);
    this.buildSection3(b);
    this.buildSection4(b);
    this.buildSection5(b);
    this.buildSection6(b);
    this.buildSurroundings(b);

    // ----------------------------------------------------------- game data
    this.spawn = { position: new THREE.Vector3(0, A.top, 2), yaw: 0 };
    this.killY = O.top - 14;
    this.finishMin = new THREE.Vector3(GATE.openX0, O.top - 0.5, GATE.z - 1.3);
    this.finishMax = new THREE.Vector3(GATE.openX1, O.top + GATE.clear, GATE.z + 1.3);
    this.buildCheckpoints(b);
    this.buildHints();
    this.buildRoute();

    // --------------------------------------------------------------- meshes
    for (const mesh of b.buildMeshes()) {
      this.ownedGeometries.push(mesh.geometry);
      this.group.add(mesh);
    }
    this.beaconMaterial = new THREE.MeshStandardMaterial({
      color: 0xff3a24, emissive: 0xff2410, emissiveIntensity: 1.4, roughness: 0.5,
    });
    this.beamMaterial = new THREE.MeshBasicMaterial({
      color: 0xff3020, transparent: true, opacity: 0.26, depthWrite: false, fog: false,
    });
    this.ownedMaterials.push(this.beaconMaterial, this.beamMaterial);
    this.buildBeacon();

    this.city = new CityGenerator(this.materials, {
      seed: 20471,
      groundY: GROUND_Y,
      corridor: { minX: -46, maxX: 46, minZ: -420, maxZ: 40 },
      centerX: 0,
      centerZ: -190,
    });
    this.group.add(this.city.group);

    scene.add(this.group);
    this.updateSun(this.spawn.position);
    world.build();
  }

  // ------------------------------------------------------------- geometry

  /** Raised lips on the side edges of every roof, left open where the route or a wall-run tower needs the edge. */
  private buildParapets(b: LevelBuilder): void {
    const both = (r: Roof): void => {
      b.lip(r.x0, -1, r.zFar, r.zNear, r.top);
      b.lip(r.x1, 1, r.zFar, r.zNear, r.top);
    };
    for (const r of [A, B, C, D, E, K, L, M, N, O]) both(r);
    // F: plant housings occupy the middle, the wall-run lane uses the right rear edge
    b.lip(F.x0, -1, -143, F.zNear, F.top);
    b.lip(F.x1, 1, -143, F.zNear, F.top);
    b.lip(F.x0, -1, F.zFar, -170, F.top);
    // H: the landing lane runs along the right edge beside the tower
    b.lip(H.x0, -1, H.zFar, H.zNear, H.top);
    b.lip(H.x1, 1, H.zFar, -200, H.top);
    // I / J: the second wall-run lane is on the left edge
    b.lip(I.x1, 1, I.zFar, I.zNear, I.top);
    b.lip(I.x0, -1, -231, I.zNear, I.top);
    b.lip(J.x1, 1, J.zFar, J.zNear, J.top);
    b.lip(J.x0, -1, J.zFar, -262, J.top);
  }

  /** Section 1 - movement tutorial on roof A: vault box, slide duct, short gap. */
  private buildSection1(b: LevelBuilder): void {
    const t = A.top;
    b.railingX(A.x0, A.x1, A.zNear - 0.08, t);
    b.hut(4.5, 8.5, 1, 5, t, '-x');
    b.ac(-8, -4.5, t);
    b.ac(-8, -7.6, t);
    b.vent(-6.2, 2.6, t);

    // low wall across the roof; the red centre is the vault cue
    b.solid('white', A.x0, t, -15.4, -3, t + 0.9, -14.6, 'lowWall');
    b.solid('white', 3, t, -15.4, A.x1, t + 0.9, -14.6, 'lowWall');
    b.solid('red', -3, t, -15.5, 3, t + 0.9, -14.5, 'vaultBox');

    b.skylight(7, -22.5, t, 3, 5);
    b.skylight(-7, -22.5, t, 3, 5);

    // screen wall with a slide-under duct in the middle
    b.solid('white', A.x0, t, -30.6, -3, t + 3, -29.4, 'wall');
    b.solid('white', 3, t, -30.6, A.x1, t + 3, -29.4, 'wall');
    b.slideDuct(-3, 3, -30.6, -29.4, t);

    b.ac(8, -38, t, 2.4, 1.8);
    b.vent(-8.6, -38.5, t);
    b.vent(-8.6, -40.6, t);
    // red pipe along the right side pointing at the first jump
    b.solid('red', 9.9, t, -43.6, 10.12, t + 0.22, -31, 'pipe');
    b.strip(-3, 3, A.zFar, t);
  }

  /** Section 2 - rooftop jumps B, C, D, the narrow bridge and E. */
  private buildSection2(b: LevelBuilder): void {
    b.ac(-6, -52, B.top);
    b.ac(-6, -55.2, B.top);
    b.skylight(-5, -61, B.top, 3, 4);
    b.vent(7.6, -50, B.top);
    b.strip(1, 5, B.zFar, B.top);

    b.hut(8.2, 12.2, -80.5, -76.5, C.top, '-x');
    b.ac(10.4, -72, C.top);
    b.vent(11.6, -83.6, C.top);
    b.strip(-1, 3, C.zFar, C.top);

    b.ac(-9.5, -93, D.top);
    b.ac(-9.5, -96.2, D.top);
    b.vent(2.9, -98.5, D.top);
    // railings funnel the runner onto the bridge
    b.railingX(D.x0, BRIDGE.x0 - 0.2, D.zFar + 0.06, D.top);
    b.railingX(BRIDGE.x1 + 0.2, D.x1, D.zFar + 0.06, D.top);
    b.strip(BRIDGE.x0, BRIDGE.x1, D.zFar, D.top, 1.2);

    // narrow red girder bridge
    b.solid('red', BRIDGE.x0, BRIDGE.top - 0.5, BRIDGE.zFar, BRIDGE.x1, BRIDGE.top, BRIDGE.zNear, 'bridge');

    b.railingX(E.x0, BRIDGE.x0 - 0.2, E.zNear - 0.06, E.top);
    b.railingX(BRIDGE.x1 + 0.2, E.x1, E.zNear - 0.06, E.top);
    b.hut(-11, -7.4, -127.5, -123.5, E.top, '+x');
    b.ac(4.2, -118, E.top);
    b.skylight(-8.5, -119, E.top, 3, 4);
    b.solid('red', -11.4, E.top, -122.5, -11.18, E.top + 0.22, -115.2, 'pipe');
    b.strip(-1, 3, E.zFar, E.top);
  }

  /** Section 3 - sliding challenge on roof F: a channel between plant housings crossed by three ducts. */
  private buildSection3(b: LevelBuilder): void {
    const t = F.top;
    b.vent(-6.4, -136.6, t);
    b.ac(-5, -140.4, t);

    // plant housings form a 6 m wide channel, x 0..6
    b.solid('panel', F.x0, t, -170, 0, t + 3, -143, 'plant');
    b.solid('panel', 6, t, -170, F.x1, t + 3, -143, 'plant');
    b.solid('white', F.x0, t + 3, -170, 0, t + 3.12, -143, 'plant');
    b.solid('white', 6, t + 3, -170, F.x1, t + 3.12, -143, 'plant');
    b.ac(-4, -150, t + 3.12);
    b.ac(-4, -160, t + 3.12);
    b.vent(-6, -166, t + 3.12);
    b.antenna(-2, -145, t + 3.12, 4.2);

    b.slideDuct(0, 6, -149.6, -148, t);
    b.slideDuct(0, 6, -159.5, -156.5, t);
    b.slideDuct(0, 6, -167.6, -166, t);
    // red guide line on the channel floor
    b.deco('red', 2.9, t, -170, 3.1, t + 0.02, -143.5);
  }

  /** Section 4 - wall run from the rear of F to H along the glass tower on the right. */
  private buildSection4(b: LevelBuilder): void {
    const t = F.top;
    b.hut(-7.4, -3.4, -181.5, -177.5, t, '+x');
    b.ac(-5.4, -173.4, t);
    b.railingX(F.x0, 5.2, F.zFar + 0.06, t);
    b.strip(5.6, F.x1, F.zFar, t, 1.2);

    // glass tower whose face carries the red wall-run panel (one continuous collider)
    b.building(8.15, 26, -198.5, -181, 32, 'glass', 'tower');
    b.solid('red', 8, t - 6, -198.5, 8.15, t + 10, -181, 'wallRunPanel', true);
  }

  /** Section 5 - combination: jump, vault, wall run on the left, slide, mantle. */
  private buildSection5(b: LevelBuilder): void {
    b.ac(-5.4, -199, H.top);
    b.skylight(-4.5, -206.5, H.top, 3, 4);
    b.vent(6.8, -209.6, H.top);
    b.strip(-0.5, 3.5, H.zFar, H.top);

    // vault wall on I
    const ti = I.top;
    b.solid('white', I.x0, ti, -225.3, -5, ti + 0.95, -224.5, 'lowWall');
    b.solid('white', 1, ti, -225.3, I.x1, ti + 0.95, -224.5, 'lowWall');
    b.solid('red', -5, ti, -225.4, 1, ti + 0.95, -224.4, 'vaultBox');
    b.ac(4, -220.4, ti);
    b.vent(4.6, -228, ti);
    b.hut(2.2, 5.6, -234.6, -230.8, ti, '-x');
    b.strip(I.x0, -5.6, I.zFar, ti, 1.2);

    // second wall-run tower, on the left this time
    b.building(-26, -8.15, -250.5, -233.5, 30, 'glass', 'tower');
    b.solid('red', -8.15, ti - 6, -250.5, -8, ti + 10, -233.5, 'wallRunPanel', true);

    // J: slide duct after a 12 m landing zone, then the mantle ledge up to K
    const tj = J.top;
    b.ac(3.6, -251.4, tj);
    b.ac(3.6, -254.6, tj);
    b.solid('white', -1, tj, -261, J.x1, tj + 3, -259.4, 'wall');
    b.slideDuct(J.x0, -1, -261, -259.4, tj);
    b.vent(4.6, -263.6, tj);
    b.skylight(3, -268.5, tj, 3, 4);
    // red cap marking the climbable ledge on K's front edge (3 cm proud, not solid)
    b.deco('red', -6, K.top - 0.45, K.zNear, 0, K.top + 0.02, K.zNear + 0.03);
    b.deco('red', -6, K.top, K.zNear - 0.5, 0, K.top + 0.02, K.zNear);
  }

  /** Section 6 - final sprint over K, L, M, N to the finish gate on O. */
  private buildSection6(b: LevelBuilder): void {
    b.hut(3, 6.4, -287.2, -283.6, K.top, '-x');
    b.ac(-7, -285, K.top);
    b.strip(-2, 2, K.zFar, K.top);

    b.ac(-3.4, -302, L.top);
    b.vent(5.9, -299, L.top);
    b.strip(0, 4, L.zFar, L.top);

    b.ac(7.3, -321, M.top, 1.6, 1.5);
    b.vent(-2, -318, M.top);
    b.strip(1, 5, M.zFar, M.top);

    b.skylight(6.2, -339, N.top, 2.2, 4);
    b.vent(-3, -336, N.top);
    b.strip(0, 4, N.zFar, N.top);

    // finish gate: red portal flanked by white walls so it cannot be bypassed
    const t = O.top;
    const z0 = GATE.z - 0.6, z1 = GATE.z + 0.6;
    const pL0 = GATE.openX0 - GATE.pillar, pR1 = GATE.openX1 + GATE.pillar;
    b.solid('red', pL0, t, z0, GATE.openX0, t + GATE.height, z1, 'finishGate');
    b.solid('red', GATE.openX1, t, z0, pR1, t + GATE.height, z1, 'finishGate');
    b.solid('red', GATE.openX0, t + GATE.clear, z0, GATE.openX1, t + GATE.height, z1, 'finishGate');
    b.solid('white', O.x0, t, GATE.z - 0.3, pL0, t + 3.2, GATE.z + 0.3, 'wall');
    b.solid('white', pR1, t, GATE.z - 0.3, O.x1, t + 3.2, GATE.z + 0.3, 'wall');
    b.deco('red', GATE.openX0, t, z0, GATE.openX1, t + 0.03, z1);
    // red runway lines leading into the gate
    b.deco('red', GATE.openX0 + 0.1, t, z1, GATE.openX0 + 0.3, t + 0.02, O.zNear - 6);
    b.deco('red', GATE.openX1 - 0.3, t, z1, GATE.openX1 - 0.1, t + 0.02, O.zNear - 6);

    b.ac(-9, -356, t);
    b.ac(-9, -359.2, t);
    b.skylight(10.4, -361, t, 3, 5);
    b.hut(8.6, 12.6, -382, -378, t, '+z');
    b.ac(-8, -379.5, t, 2.4, 1.8);
    b.railingX(O.x0, O.x1, O.zFar + 0.08, t);
  }

  /** Glass office towers beside the route and lower white blocks filling the corridor. */
  private buildSurroundings(b: LevelBuilder): void {
    const towers: [number, number, number, number, number][] = [
      // x0, x1, zMin, zMax, top
      [-34, -18, -30, -8, 38],
      [20, 36, -78, -56, 55],
      [-38, -20, -128, -104, 26],
      [-36, -16, -172, -150, 44],
      [22, 40, -236, -214, 60],
      [16, 32, -300, -280, 40],
      [-34, -16, -336, -312, 50],
      [24, 42, -372, -350, 70],
      [-44, -26, -402, -380, 36],
    ];
    for (const [x0, x1, z0, z1, top] of towers) {
      b.building(x0, x1, z0, z1, top, 'glass', 'tower');
      // white service core on the roof
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      b.deco('white', cx - 3, top, cz - 3, cx + 3, top + 2.4, cz + 3);
      b.antenna(cx, cz, top + 2.4, 7);
    }

    // Lower white blocks between the towers. Their roofs are all below the
    // kill plane, so a fall never ends on one of them.
    const rng = mulberry32(7731);
    const columns: [number, number][] = [[-43.5, -30.5], [-28.5, -15.5], [15.5, 28.5], [30.5, 43.5], [-8, 8]];
    for (const [x0, x1] of columns) {
      for (let z = 36; z > -416; z -= 24) {
        const depth = 16 + rng() * 5;
        const top = -24 - rng() * 30;
        const shade = 0.9 + rng() * 0.1;
        const zMin = z - depth;
        if (b.overlapsFootprint(x0, x1, zMin, z, 1.5)) continue;
        b.building(x0, x1, zMin, z, top, 'white', 'building', shade);
        const cx = (x0 + x1) / 2, cz = z - depth / 2;
        b.deco('metal', cx - 2.5, top, cz - 2, cx + 1.5, top + 1.4, cz + 1.5);
        b.deco('white', cx + 2.5, top, cz + 2, cx + 5, top + 2.6, cz + 5);
      }
    }
  }

  /** Finish beacon: glowing strips on the gate, a mast and a tall light beam. */
  private buildBeacon(): void {
    const t = O.top;
    const batch = new BoxBatch(1);
    const zFront = GATE.z + 0.6;
    const cx = (GATE.openX0 + GATE.openX1) / 2;
    // strips on the faces that look back along the route
    batch.add(GATE.openX0 - 0.75, t + 0.4, zFront, GATE.openX0 - 0.45, t + GATE.clear, zFront + 0.03);
    batch.add(GATE.openX1 + 0.45, t + 0.4, zFront, GATE.openX1 + 0.75, t + GATE.clear, zFront + 0.03);
    batch.add(GATE.openX0, t + GATE.clear + 0.45, zFront, GATE.openX1, t + GATE.clear + 0.75, zFront + 0.03);
    // mast above the lintel
    batch.add(cx - 0.22, t + GATE.height, GATE.z - 0.22, cx + 0.22, t + GATE.height + 7, GATE.z + 0.22);
    batch.add(cx - 0.6, t + GATE.height + 7, GATE.z - 0.6, cx + 0.6, t + GATE.height + 8.2, GATE.z + 0.6);
    const geo = batch.build();
    const mesh = new THREE.Mesh(geo, this.beaconMaterial);
    mesh.name = 'finish-beacon';
    this.ownedGeometries.push(geo);
    this.group.add(mesh);

    const beamGeo = new THREE.BoxGeometry(1.1, 120, 1.1);
    const beam = new THREE.Mesh(beamGeo, this.beamMaterial);
    beam.position.set(cx, t + GATE.height + 8.2 + 60, GATE.z);
    beam.name = 'finish-beam';
    this.ownedGeometries.push(beamGeo);
    this.group.add(beam);
  }

  // ----------------------------------------------------------- game data

  private buildCheckpoints(b: LevelBuilder): void {
    interface Def {
      name: string; roof: Roof;
      x: number; z: number; lookX: number; lookZ: number;
      trigNear: number; trigFar: number;
      lineZ: number; posts: number[];
    }
    const defs: Def[] = [
      { name: 'START', roof: A, x: 0, z: 2, lookX: 0, lookZ: -14, trigNear: 6, trigFar: -3, lineZ: -1.5, posts: [-10.2, 10.2] },
      { name: 'ROOFTOP JUMPS', roof: B, x: 0, z: -51, lookX: 3, lookZ: -64.7, trigNear: -47, trigFar: -54, lineZ: -49.5, posts: [-8.2, 8.2] },
      { name: 'SLIDING CHALLENGE', roof: F, x: 2.5, z: -138, lookX: 3, lookZ: -146, trigNear: -134, trigFar: -141.5, lineZ: -136.4, posts: [-7.2, 7.2] },
      { name: 'WALL RUN', roof: F, x: 4.5, z: -174, lookX: 7.3, lookZ: -183.7, trigNear: -170.5, trigFar: -177, lineZ: -172, posts: [-7.2] },
      { name: 'PARKOUR COMBINATION', roof: H, x: 3, z: -203, lookX: 1.5, lookZ: -211.7, trigNear: -195.5, trigFar: -206, lineZ: -201, posts: [-7.2] },
      { name: 'FINAL SPRINT', roof: K, x: -1, z: -279.5, lookX: 0, lookZ: -290.7, trigNear: -275, trigFar: -283, lineZ: -278, posts: [-8.2, 6.2] },
    ];
    for (let id = 0; id < defs.length; id++) {
      const d = defs[id];
      const r = d.roof;
      this.checkpoints.push({
        id,
        name: d.name,
        spawn: { position: new THREE.Vector3(d.x, r.top, d.z), yaw: yawTo(d.x, d.z, d.lookX, d.lookZ) },
        // full roof width, and tall enough to catch a runner arriving in the air
        min: new THREE.Vector3(r.x0, r.top - 0.5, d.trigFar),
        max: new THREE.Vector3(r.x1, r.top + 15, d.trigNear),
      });

      // marker: a glowing line across the roof and slim light posts at the edge
      const batch = new BoxBatch(1);
      batch.add(r.x0 + 0.4, r.top, d.lineZ - 0.12, r.x1 - 0.4, r.top + 0.025, d.lineZ + 0.12);
      for (const px of d.posts) {
        batch.add(px - 0.09, r.top, d.lineZ - 0.09, px + 0.09, r.top + 2.3, d.lineZ + 0.09);
        batch.add(px - 0.16, r.top + 2.3, d.lineZ - 0.16, px + 0.16, r.top + 2.62, d.lineZ + 0.16);
        b.collider(px - 0.16, r.top, d.lineZ - 0.16, px + 0.16, r.top + 2.62, d.lineZ + 0.16, 'checkpointPost');
      }
      const material = new THREE.MeshStandardMaterial({
        color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6,
      });
      const geo = batch.build();
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = `checkpoint-${id}`;
      this.ownedGeometries.push(geo);
      this.ownedMaterials.push(material);
      this.group.add(mesh);
      this.markers.push({ material, reached: false });
    }
  }

  private buildHints(): void {
    const hint = (r: Roof, zNear: number, zFar: number, text: string): void => {
      this.hints.push({
        min: new THREE.Vector3(r.x0, r.top - 1, zFar),
        max: new THREE.Vector3(r.x1, r.top + 8, zNear),
        text,
      });
    };
    hint(A, 6, -8, 'WASD TO MOVE — HOLD SHIFT TO SPRINT');
    hint(A, -8, -14.6, 'PRESS E TO VAULT THE RED BOX');
    hint(A, -19, -29.4, 'SPRINT, THEN CTRL OR C TO SLIDE UNDER THE DUCT');
    hint(A, -34, -44, 'SPACE TO JUMP THE GAP — HOLD FOR MORE HEIGHT');
    hint(B, -47, -56, 'R RESTARTS FROM THE LAST CHECKPOINT');
    hint(B, -57, -65, 'SPRINT AND JUMP AT THE RED EDGE');
    hint(D, -96.5, -103.5, 'NARROW BRIDGE — KEEP IT STRAIGHT');
    hint(F, -134, -148, 'SLIDE UNDER THE RED DUCTS — KEEP YOUR SPEED');
    hint(F, -170.5, -184, 'JUMP AT THE RED WALL — HOLD W TO WALL RUN, SPACE TO LEAP OFF');
    hint(H, -199, -212, 'CHAIN IT: JUMP, VAULT, WALL RUN, SLIDE');
    hint(I, -226, -236.5, 'WALL RUN ALONG THE RED WALL ON YOUR LEFT');
    hint(J, -249, -259.4, 'CTRL OR C — SLIDE UNDER THE DUCT');
    hint(J, -266, -275, 'JUMP AT THE RED LEDGE TO CLIMB UP');
    hint(K, -275.5, -291, 'FINAL SPRINT — RUN FOR THE RED GATE');
  }

  private buildRoute(): void {
    const n = (x: number, y: number, z: number, action: RouteNode['action'], note?: string): void => {
      this.route.push({ position: new THREE.Vector3(x, y, z), action, note });
    };
    // section 1
    n(0, A.top, 2, 'run', 'spawn');
    n(0, A.top, -13.5, 'run', 'in front of the red vault box');
    n(0, A.top, -16.6, 'vault', 'over the vault box');
    n(0, A.top, -26, 'run', 'sprint up to the slide entry');
    n(0, A.top, -32.6, 'slide', 'under the tutorial duct');
    n(0, A.top, -43.7, 'run', 'take-off edge A');
    n(0, B.top, -48.6, 'jump', 'land on B');
    // section 2
    n(3, B.top, -64.7, 'run', 'take-off edge B');
    n(3, C.top, -70.6, 'jump', 'land on C (+0.6)');
    n(1, C.top, -84.7, 'run', 'take-off edge C');
    n(1, D.top, -91.6, 'jump', 'land on D (-1.8)');
    n(-4, D.top, -102.8, 'run', 'bridge entry');
    n(-4, E.top, -115.2, 'run', 'bridge exit on E');
    n(1, E.top, -130.2, 'run', 'take-off edge E');
    n(2, F.top, -135.6, 'jump', 'land on F (+0.8)');
    // section 3
    n(3, F.top, -145.8, 'run', 'slide entry, duct 1');
    n(3, F.top, -151, 'slide', 'under duct 1');
    n(3, F.top, -154.4, 'run', 'slide entry, duct 2');
    n(3, F.top, -160.9, 'slide', 'under duct 2');
    n(3, F.top, -164, 'run', 'slide entry, duct 3');
    n(3, F.top, -169, 'slide', 'under duct 3');
    // section 4
    n(5, F.top, -174, 'run', 'leave the channel, head for the red wall');
    n(7.3, F.top, -183.7, 'run', 'wall-run take-off, right edge of F');
    n(7.6, F.top + 0.9, -186.2, 'jump', 'jump onto the red wall (wall on the right)');
    n(7.6, H.top, -197.5, 'wallrun-right', 'end of the wall run, land on H');
    // section 5
    n(3, H.top, -203, 'run', 'checkpoint on H');
    n(1.5, H.top, -211.7, 'run', 'take-off edge H');
    n(1, I.top, -218, 'jump', 'land on I (-0.5)');
    n(-2, I.top, -223.4, 'run', 'in front of the red vault box');
    n(-2, I.top, -226.5, 'vault', 'over the vault box');
    n(-7.3, I.top, -236.2, 'run', 'wall-run take-off, left edge of I');
    n(-7.6, I.top + 0.9, -238.7, 'jump', 'jump onto the red wall (wall on the left)');
    n(-7.6, J.top, -249.5, 'wallrun-left', 'end of the wall run, land on J');
    n(-5, J.top, -257, 'run', 'slide entry');
    n(-5, J.top, -262.6, 'slide', 'under the duct');
    n(-3, J.top, -274.4, 'run', 'base of the red ledge');
    n(-3, K.top, -276.2, 'mantle', 'climb the 1.7 m ledge onto K');
    // section 6
    n(0, K.top, -290.7, 'run', 'take-off edge K');
    n(0.5, L.top, -297, 'jump', 'land on L (-0.8)');
    n(2, L.top, -308.2, 'run', 'take-off edge L');
    n(2.5, M.top, -316.6, 'jump', 'land on M (-1.8, 6 m gap)');
    n(3, M.top, -327.2, 'run', 'take-off edge M');
    n(2.5, N.top, -334.6, 'jump', 'land on N (-0.8)');
    n(2, N.top, -345.2, 'run', 'take-off edge N');
    n(1.5, O.top, -352, 'jump', 'land on O (-1.0)');
    n(1, O.top, GATE.z, 'run', 'through the finish gate');
  }

  // ------------------------------------------------------------- runtime

  /**
   * Keep the single shadow map centred on the player. The centre is snapped to
   * whole shadow texels in light space, so shadow edges do not crawl as the
   * player moves.
   */
  private updateSun(p: THREE.Vector3): void {
    const texel = (SHADOW_HALF * 2) / SHADOW_MAP;
    const r = Math.round(p.dot(this.sunRight) / texel) * texel;
    const u = Math.round(p.dot(this.sunUp) / texel) * texel;
    const f = Math.round(p.dot(SUN_DIR));
    const R = this.sunRight, U = this.sunUp;
    const target = this.sun.target;
    target.position.set(
      R.x * r + U.x * u + SUN_DIR.x * f,
      R.y * r + U.y * u + SUN_DIR.y * f,
      R.z * r + U.z * u + SUN_DIR.z * f,
    );
    this.sun.position.copy(target.position).addScaledVector(SUN_DIR, SUN_DISTANCE);
    target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  update(dt: number, elapsed: number, playerPosition: THREE.Vector3): void {
    this.updateSun(playerPosition);
    this.skyMaterial.uniforms.uTime.value = elapsed;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
    this.beaconMaterial.emissiveIntensity = 1.1 + pulse * 1.1;
    this.beamMaterial.opacity = 0.2 + pulse * 0.14;

    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i];
      m.material.emissiveIntensity = m.reached
        ? 1.0 + 0.12 * Math.sin(elapsed * 1.5 + i)
        : 0.4 + 0.3 * (0.5 + 0.5 * Math.sin(elapsed * 2.6 + i * 1.3));
    }
  }

  setCheckpointReached(id: number): void {
    const m = this.markers[id];
    if (!m || m.reached) return;
    m.reached = true;
    m.material.color.setHex(0x8fd0ff);
    m.material.emissive.setHex(0x2f9bff);
    m.material.emissiveIntensity = 1.0;
  }

  resetVisuals(): void {
    for (const m of this.markers) {
      m.reached = false;
      m.material.color.setHex(0xffffff);
      m.material.emissive.setHex(0xffffff);
      m.material.emissiveIntensity = 0.5;
    }
  }

  dispose(): void {
    this.scene.remove(this.group);
    this.scene.fog = this.prevFog;
    this.scene.background = this.prevBackground;
    this.city.dispose();
    this.sun.shadow.dispose();
    this.sun.dispose();
    for (const g of this.ownedGeometries) g.dispose();
    for (const m of this.ownedMaterials) m.dispose();
    this.materials.dispose();
    this.group.clear();
  }
}
