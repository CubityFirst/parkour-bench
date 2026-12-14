import * as THREE from 'three';

function canvasTexture(size = 512): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, context, texture };
}

export function makeConcreteTexture(): THREE.CanvasTexture {
  const { context, texture } = canvasTexture(512);
  context.fillStyle = '#e9edec';
  context.fillRect(0, 0, 512, 512);
  let seed = 731;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 17000; i++) {
    const shade = random() > 0.5 ? 255 : 80;
    context.fillStyle = `rgba(${shade},${shade},${shade},${0.012 + random() * 0.025})`;
    const size = random() * 2 + 0.4;
    context.fillRect(random() * 512, random() * 512, size, size);
  }
  context.strokeStyle = 'rgba(90,110,115,.18)';
  context.lineWidth = 2;
  context.strokeRect(2, 2, 508, 508);
  context.strokeStyle = 'rgba(255,255,255,.55)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(4, 5);
  context.lineTo(508, 5);
  context.stroke();
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function makeFacadeTexture(variant = 0, city = false): THREE.CanvasTexture {
  const { context, texture } = canvasTexture(512);
  const bases = ['#cbd6da', '#e1e5e3', '#91b4c4'];
  const glasses = ['#345e72', '#416f83', '#264d62'];
  context.fillStyle = bases[variant % bases.length];
  context.fillRect(0, 0, 512, 512);
  const columns = city ? 6 : 8;
  const rows = city ? 12 : 10;
  const cellW = 512 / columns;
  const cellH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * cellW;
      const y = row * cellH;
      const gradient = context.createLinearGradient(x, y, x + cellW, y + cellH);
      gradient.addColorStop(0, glasses[variant % glasses.length]);
      gradient.addColorStop(0.55, variant === 2 ? '#54869b' : '#47778a');
      gradient.addColorStop(1, '#7fa5b2');
      context.fillStyle = gradient;
      context.fillRect(x + cellW * 0.13, y + cellH * 0.19, cellW * 0.74, cellH * 0.55);
      context.fillStyle = 'rgba(220,245,255,.17)';
      context.fillRect(x + cellW * 0.18, y + cellH * 0.22, cellW * 0.07, cellH * 0.47);
      if ((row * 7 + column * 13 + variant) % 17 === 0) {
        context.fillStyle = 'rgba(220,238,215,.32)';
        context.fillRect(x + cellW * 0.15, y + cellH * 0.21, cellW * 0.7, cellH * 0.5);
      }
    }
    context.fillStyle = 'rgba(255,255,255,.6)';
    context.fillRect(0, row * cellH + cellH * 0.83, 512, 2);
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function makeSignTexture(title: string, subtitle = '', background = '#df332a', foreground = '#ffffff', wide = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide ? 1024 : 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = foreground;
  context.fillRect(30, 28, 7, 200);
  context.font = `800 ${wide ? 90 : 68}px Arial, sans-serif`;
  context.textBaseline = 'middle';
  context.fillText(title, 62, subtitle ? 103 : 130);
  if (subtitle) {
    context.font = '500 27px Arial, sans-serif';
    context.globalAlpha = 0.82;
    context.fillText(subtitle, 66, 177);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function makeCheckerTexture(): THREE.CanvasTexture {
  const { context, texture } = canvasTexture(256);
  const size = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      context.fillStyle = (x + y) % 2 ? '#edf1ef' : '#18232a';
      context.fillRect(x * size, y * size, size, size);
    }
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  return texture;
}
