import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
} from 'three';
import { SIGN_ATLAS_SIZE, SIGNS, type SignId, type SignSpec } from './signs.ts';

const FONT = '"Archivo Variable", "Helvetica Neue", Arial, sans-serif';
const RED = '#e2120c';
const INK = '#161c23';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

function text(
  c: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  options: {
    weight?: number;
    color?: string;
    align?: CanvasTextAlign;
    stretch?: CanvasFontStretch;
    spacing?: number;
  } = {},
): void {
  c.font = `${options.weight ?? 700} ${size}px ${FONT}`;
  if ('fontStretch' in c) c.fontStretch = options.stretch ?? 'normal';
  if ('letterSpacing' in c) c.letterSpacing = `${options.spacing ?? 0}px`;
  c.fillStyle = options.color ?? INK;
  c.textAlign = options.align ?? 'left';
  c.textBaseline = 'alphabetic';
  c.fillText(value, x, y);
}

/** Large stencilled numeral in a ring segment, one for each section. */
const numeral = (value: string, color = RED): Draw => (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.strokeStyle = color;
  c.lineWidth = w * 0.05;
  c.beginPath();
  c.arc(w / 2, h / 2, w * 0.44, Math.PI * 0.62, Math.PI * 2.38);
  c.stroke();
  text(c, value, w / 2, h * 0.715, w * 0.6, { weight: 800, color, align: 'center', stretch: 'expanded' });
  // Stencil bridge.
  c.clearRect(0, h * 0.475, w, h * 0.022);
};

const label = (title: string, note: string, warn = false): Draw => (c, w, h) => {
  c.fillStyle = warn ? RED : '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = warn ? '#ffffff' : INK;
  c.fillRect(h * 0.16, h * 0.16, h * 0.1, h * 0.68);
  const color = warn ? '#ffffff' : INK;
  text(c, title, h * 0.42, h * 0.52, h * 0.36, { weight: 800, color, stretch: 'expanded' });
  text(c, note, h * 0.43, h * 0.8, h * 0.2, { weight: 500, color });
};

/** Artwork for invented companies in an invented city. */
const ART: Record<SignId, Draw> = {
  kite(c, w, h) {
    const sky = c.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#0f5fb8');
    sky.addColorStop(1, '#2fa3ea');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const kite = (x: number, y: number, s: number, a: string, b: string): void => {
      c.save();
      c.translate(x, y);
      c.rotate(-0.42);
      c.fillStyle = a;
      c.beginPath();
      c.moveTo(0, -s);
      c.lineTo(s * 0.62, 0);
      c.lineTo(0, s * 1.25);
      c.fill();
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(0, -s);
      c.lineTo(-s * 0.62, 0);
      c.lineTo(0, s * 1.25);
      c.fill();
      c.restore();
    };
    kite(w * 0.82, h * 0.47, h * 0.31, '#ffffff', '#cfe6f8');
    kite(w * 0.95, h * 0.2, h * 0.09, '#ffffff', '#cfe6f8');
    text(c, 'Air Calder', w * 0.06, h * 0.56, h * 0.225, { weight: 700, color: '#fff', stretch: 'expanded', spacing: -4 });
    text(c, 'Eleven cities before lunch', w * 0.066, h * 0.76, h * 0.095, { weight: 400, color: '#dcefff' });
  },
  tea(c, w, h) {
    c.fillStyle = '#f28a1c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd9a3';
    c.beginPath();
    c.arc(w * 0.83, h * 0.5, h * 0.28, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff6ea';
    c.beginPath();
    c.arc(w * 0.83, h * 0.5, h * 0.28, 0, Math.PI);
    c.fill();
    c.fillStyle = '#b8500a';
    c.fillRect(w * 0.83 - h * 0.28, h * 0.485, h * 0.56, h * 0.03);
    text(c, 'Yarrow', w * 0.05, h * 0.55, h * 0.28, { weight: 850, color: '#fff', stretch: 'expanded', spacing: -6 });
    text(c, 'Mountain tea,', w * 0.056, h * 0.71, h * 0.095, { weight: 500, color: '#fff' });
    text(c, 'since breakfast', w * 0.056, h * 0.83, h * 0.095, { weight: 500, color: '#fff' });
  },
  pool(c, w, h) {
    c.fillStyle = '#1688c9';
    c.fillRect(0, 0, w, h);
    c.lineWidth = h * 0.035;
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.75)';
      c.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = h * (0.08 + i * 0.115) + Math.sin(x / 62 + i * 1.3) * h * 0.028;
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.fillRect(w * 0.06, h * 0.26, w * 0.62, h * 0.48);
    text(c, 'Halcyon Baths', w * 0.09, h * 0.5, h * 0.137, { weight: 750, color: '#10588a', stretch: 'semi-expanded' });
    text(c, 'Floor 61. Bring a towel.', w * 0.092, h * 0.64, h * 0.085, { weight: 450, color: '#10588a' });
  },
  radio(c, w, h) {
    c.fillStyle = '#f6c12a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = INK;
    for (let i = 0; i < 4; i++) {
      c.lineWidth = w * 0.045;
      c.beginPath();
      c.arc(w * 0.16, h * 0.86, w * (0.11 + i * 0.095), -Math.PI / 2, 0);
      c.stroke();
    }
    c.fillStyle = INK;
    c.beginPath();
    c.arc(w * 0.16, h * 0.86, w * 0.05, 0, Math.PI * 2);
    c.fill();
    text(c, '94.3', w * 0.94, h * 0.32, h * 0.29, { weight: 850, align: 'right', stretch: 'expanded', spacing: -6 });
    text(c, 'Radio Calder', w * 0.94, h * 0.44, h * 0.085, { weight: 600, align: 'right' });
  },
  electric(c, w, h) {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f7fd0';
    c.fillRect(0, h * 0.62, w, h * 0.38);
    c.fillStyle = '#f6c12a';
    c.beginPath();
    c.arc(w * 0.5, h * 0.62, w * 0.27, Math.PI, 0);
    c.fill();
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(w * 0.5, h * 0.62);
      c.rotate(-Math.PI / 2 + ((i - 4) * Math.PI) / 9.6);
      c.fillRect(w * 0.31, -w * 0.012, w * 0.09, w * 0.024);
      c.restore();
    }
    text(c, 'Solstice', w * 0.5, h * 0.8, h * 0.14, { weight: 750, color: '#fff', align: 'center', stretch: 'expanded' });
    text(c, 'electric company', w * 0.5, h * 0.91, h * 0.07, { weight: 450, color: '#e3f1fd', align: 'center' });
  },
  arrow(c, w, h) {
    c.fillStyle = '#f4f6f8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = RED;
    // Bars that gather into an arrowhead pointing right.
    const mid = h / 2;
    for (let i = 0; i < 7; i++) {
      const x = w * 0.06 + i * w * 0.062;
      c.fillRect(x, mid - h * 0.115, w * (0.012 + i * 0.0062), h * 0.23);
    }
    c.fillRect(w * 0.5, mid - h * 0.115, w * 0.2, h * 0.23);
    c.beginPath();
    c.moveTo(w * 0.66, h * 0.1);
    c.lineTo(w * 0.95, mid);
    c.lineTo(w * 0.66, h * 0.9);
    c.fill();
  },
  library(c, w, h) {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w * 0.68, h * 0.95);
    c.rotate(-Math.PI / 2);
    text(c, 'City Library', 0, 0, w * 0.365, { weight: 800, color: '#1a3a63', stretch: 'semi-expanded', spacing: -3 });
    c.restore();
    const colors = ['#f28a1c', '#1f7fd0', '#f6c12a', '#1a3a63'];
    colors.forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(w * (0.12 + i * 0.2), h * 0.03, w * 0.16, h * (0.08 + (i % 3) * 0.02));
    });
  },
  transit(c, w, h) {
    c.fillStyle = '#1a3a63';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f6c12a';
    c.lineWidth = w * 0.09;
    c.beginPath();
    c.moveTo(w * 0.28, h * 0.03);
    c.lineTo(w * 0.28, h * 0.055);
    c.lineTo(w * 0.72, h * 0.115);
    c.lineTo(w * 0.72, h * 0.14);
    c.stroke();
    c.save();
    c.translate(w * 0.68, h * 0.95);
    c.rotate(-Math.PI / 2);
    text(c, 'Calder Line', 0, 0, w * 0.38, { weight: 750, color: '#fff', stretch: 'semi-expanded' });
    c.restore();
  },
  roofAccess: label('Roof access', 'Close the door behind you'),
  lowDuct: label('Low duct', 'Clearance 1.2 m', true),
  serviceOnly: label('Service only', 'Port Calder Works Dept.'),
  mindTheEdge: label('Mind the edge', 'It is a long way down'),
  type(c, w, h) {
    c.fillStyle = INK;
    c.fillRect(0, 0, w, h);
    text(c, 'Pell', w * 0.08, h * 0.44, h * 0.32, { weight: 300, color: '#fff', spacing: -6 });
    text(c, '& Ito', w * 0.08, h * 0.74, h * 0.32, { weight: 300, color: '#fff', spacing: -6 });
    text(c, 'Architects of quiet', w * 0.095, h * 0.89, h * 0.065, { weight: 450, color: '#9fb0bb' });
  },
  one: numeral('1'),
  two: numeral('2'),
  three: numeral('3'),
  four: numeral('4'),
  five: numeral('5'),
  six: numeral('6', '#ffffff'),
  finish(c, w, h) {
    c.clearRect(0, 0, w, h);
    text(c, 'FINISH', w / 2, h * 0.65, h * 0.41, { weight: 850, color: '#fff', align: 'center', stretch: 'expanded', spacing: 2 });
  },
};

function paintAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIGN_ATLAS_SIZE;
  canvas.height = SIGN_ATLAS_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  for (const id of Object.keys(SIGNS) as SignId[]) {
    const [x, y, w, h] = SIGNS[id];
    context.save();
    context.beginPath();
    context.rect(x, y, w, h);
    context.clip();
    context.translate(x, y);
    ART[id](context, w, h);
    context.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** All signs as one mesh. Call after the fonts have loaded. */
export function createSigns(signs: readonly SignSpec[]): Mesh<BufferGeometry, MeshLambertMaterial> {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  signs.forEach((sign, i) => {
    const [px, py, pw, ph] = SIGNS[sign.id];
    const inset = 1.5;
    const u0 = (px + inset) / SIGN_ATLAS_SIZE;
    const u1 = (px + pw - inset) / SIGN_ATLAS_SIZE;
    const v0 = 1 - (py + ph - inset) / SIGN_ATLAS_SIZE;
    const v1 = 1 - (py + inset) / SIGN_ATLAS_SIZE;
    const rightX = Math.cos(sign.yaw);
    const rightZ = -Math.sin(sign.yaw);
    const outX = Math.sin(sign.yaw);
    const outZ = Math.cos(sign.yaw);
    const corners = [
      [-0.5, -0.5, u0, v0],
      [0.5, -0.5, u1, v0],
      [0.5, 0.5, u1, v1],
      [-0.5, 0.5, u0, v1],
    ] as const;
    for (const [a, b, u, v] of corners) {
      const across = a * sign.width;
      const up = b * sign.height;
      if (sign.floor) {
        positions.push(sign.x + rightX * across - outX * up, sign.y + 0.016, sign.z + rightZ * across - outZ * up);
        normals.push(0, 1, 0);
      } else {
        positions.push(sign.x + rightX * across, sign.y + up, sign.z + rightZ * across);
        normals.push(outX, 0, outZ);
      }
      uvs.push(u, v);
    }
    const first = i * 4;
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const map = paintAtlas();
  const mesh = new Mesh(
    geometry,
    new MeshLambertMaterial({
      map,
      // Backlit a little: most signs face the player from the shaded side.
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.34,
      alphaTest: 0.35,
      alphaToCoverage: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  mesh.name = 'signs';
  mesh.receiveShadow = true;
  return mesh;
}
