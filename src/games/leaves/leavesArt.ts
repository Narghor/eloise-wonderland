import type { SceneKind, Zone } from './leavesData';

// -----------------------------------------------
// SCENES AND LEAF SPRITES, drawn once and cached, in a soft picture-book style
// -----------------------------------------------

export const W = 360;
export const H = 480;
/** Every canvas is drawn at this many pixels per scene unit, so curves stay sharp. */
export const SCALE = 2;
/** Leaves only lie below the tree tops. */
export const GROUND_TOP = 96;

type G = CanvasRenderingContext2D;

/** A canvas of w by h scene units, already scaled. */
export function sharpCanvas(w: number, h: number): [HTMLCanvasElement, G] {
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const g = canvas.getContext('2d')!;
  g.scale(SCALE, SCALE);
  return [canvas, g];
}

export function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('')}`;
}

/** A cheap repeatable "random" so a scene looks the same every time. */
function noise(i: number): number {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

// -----------------------------------------------
// LEAVES
// -----------------------------------------------

/** Ginkgo fan, maple, oval, oak. */
export const SHAPE_COUNT = 4;
export const LEAF_SIZE = 16;

const sprites = new Map<string, HTMLCanvasElement>();

function leafPath(g: G, shape: number): void {
  g.beginPath();
  if (shape === 0) {
    g.moveTo(0, 4);
    g.bezierCurveTo(-9, -1, -9, -8, -5, -9);
    g.quadraticCurveTo(-1, -6, 0, -8.5);
    g.quadraticCurveTo(1, -6, 5, -9);
    g.bezierCurveTo(9, -8, 9, -1, 0, 4);
  } else if (shape === 1) {
    const points = [[0, -9], [2, -4], [7, -6], [5, -1], [8, 2], [3, 2], [1, 5], [-1, 5], [-3, 2], [-8, 2], [-5, -1], [-7, -6], [-2, -4]];
    g.moveTo(0, -9);
    for (let i = 1; i <= points.length; i++) {
      const [x, y] = points[i % points.length];
      const [px, py] = points[i - 1];
      g.quadraticCurveTo((px + x) / 2 + (i % 2 ? 0.8 : -0.8), (py + y) / 2, x, y);
    }
  } else if (shape === 2) {
    g.moveTo(0, -9);
    g.bezierCurveTo(6, -5, 6, 2, 0, 5);
    g.bezierCurveTo(-6, 2, -6, -5, 0, -9);
  } else {
    // Oak: an oval with rounded lobes.
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const lobe = 1 + 0.17 * Math.abs(Math.sin(a * 3.5));
      const x = Math.sin(a) * 4.6 * lobe;
      const y = -Math.cos(a) * 7 * lobe - 2;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }
}

/** A leaf sprite of LEAF_SIZE units, cached by shape and colour. */
export function leafSprite(shape: number, color: string): HTMLCanvasElement {
  const key = `${shape}|${color}`;
  const cached = sprites.get(key);
  if (cached) return cached;
  const [canvas, g] = sharpCanvas(LEAF_SIZE, LEAF_SIZE);
  g.translate(LEAF_SIZE / 2, LEAF_SIZE / 2 - 1);
  const base = color;
  const fill = g.createLinearGradient(-4, -9, 4, 5);
  fill.addColorStop(0, shade(base, 1.14));
  fill.addColorStop(1, shade(base, 0.84));
  leafPath(g, shape);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = shade(base, 0.68);
  g.lineWidth = 0.5;
  g.stroke();
  // Veins: a fan for the ginkgo, a midrib for the others.
  g.strokeStyle = shade(base, 0.7);
  g.lineWidth = 0.55;
  if (shape === 0) {
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(0, 3);
      g.lineTo(k * 2.6, -7);
      g.stroke();
    }
  } else {
    g.beginPath();
    g.moveTo(0, 4);
    g.lineTo(0, -7);
    g.stroke();
  }
  g.strokeStyle = '#8a5a2a';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(0, 4);
  g.lineTo(0.5, 7.5);
  g.stroke();
  sprites.set(key, canvas);
  return canvas;
}

// -----------------------------------------------
// DRAWING HELPERS
// -----------------------------------------------

function disc(g: G, x: number, y: number, r: number, c: string | CanvasGradient): void {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function round(g: G, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient): void {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function shadow(g: G, x: number, y: number, rx: number, ry = rx * 0.32, alpha = 0.22): void {
  g.fillStyle = `rgb(40 50 25 / ${alpha})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function vertical(g: G, y0: number, y1: number, top: string, bottom: string): CanvasGradient {
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  return grad;
}

/** Soft lawn: a gradient, sunny patches, little blades. */
function lawn(g: G, top: string, bottom: string, x = 0, y = 0, w = W, h = H): void {
  g.fillStyle = vertical(g, y, y + h, top, bottom);
  g.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 2400; i++) {
    g.fillStyle = `rgb(255 255 220 / ${0.05 + noise(i) * 0.08})`;
    g.beginPath();
    g.ellipse(x + noise(i + 3) * w, y + noise(i + 9) * h, 20 + noise(i + 1) * 30, 8 + noise(i + 2) * 10, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgb(60 110 45 / 0.35)';
  g.lineWidth = 1.2;
  for (let i = 0; i < (w * h) / 700; i++) {
    const bx = x + noise(i + 5) * w;
    const by = y + noise(i + 55) * h;
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx + 1, by - 4, bx + 3, by - 7);
    g.stroke();
  }
}

function flowerBed(g: G, x: number, y: number, count: number, colors: string[]): void {
  shadow(g, x + count * 4.5, y + 14, count * 5, 5, 0.15);
  for (let i = 0; i < count; i++) {
    const fx = x + i * 9;
    const fy = y + noise(i + x) * 10;
    g.strokeStyle = '#4f8a3a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(fx, fy + 12);
    g.lineTo(fx, fy);
    g.stroke();
    g.fillStyle = colors[i % colors.length];
    for (let p = 0; p < 5; p++) {
      g.beginPath();
      g.arc(fx + Math.cos(p * 1.26) * 3.2, fy + Math.sin(p * 1.26) * 3.2, 2.6, 0, Math.PI * 2);
      g.fill();
    }
    disc(g, fx, fy, 2, '#ffd95a');
  }
}

function lamp(g: G, x: number, y: number): void {
  const glow = g.createRadialGradient(x, y - 76, 2, x, y - 76, 42);
  glow.addColorStop(0, 'rgb(255 240 170 / 0.55)');
  glow.addColorStop(1, 'rgb(255 240 170 / 0)');
  disc(g, x, y - 76, 42, glow);
  shadow(g, x + 2, y, 16, 5);
  round(g, x - 3, y - 70, 6, 72, 3, '#3d3a4a');
  round(g, x - 11, y - 86, 22, 18, 6, '#3d3a4a');
  round(g, x - 8, y - 83, 16, 12, 4, '#ffeaa0');
}

function stoneTile(g: G, x: number, y: number, w: number, h: number, light: string, dark: string): void {
  round(g, x, y + 3, w, h, 9, 'rgb(120 90 50 / 0.18)');
  round(g, x, y, w, h, 9, vertical(g, y, y + h, light, dark));
}

function vignette(g: G): void {
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgb(0 0 0 / 0)');
  v.addColorStop(1, 'rgb(60 40 10 / 0.18)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

// -----------------------------------------------
// SCENES
// -----------------------------------------------

/** The ground and everything on it; leaves are drawn over this. */
export function drawBack(zone: Zone): HTMLCanvasElement {
  const [canvas, g] = sharpCanvas(W, H);
  SCENES[zone.scene](g);
  vignette(g);
  return canvas;
}

/** The tree tops along the top: drawn over the leaves, leaves fall from them. */
export function drawFront(zone: Zone): HTMLCanvasElement {
  const [canvas, g] = sharpCanvas(W, H);
  const trees = 4;
  for (let t = 0; t < trees; t++) {
    const cx = (W / trees) * (t + 0.5) + (noise(t) - 0.5) * 30;
    shadow(g, cx + 6, GROUND_TOP + 18, 40, 10, 0.25);
    const trunk = g.createLinearGradient(cx - 8, 0, cx + 8, 0);
    trunk.addColorStop(0, '#8a5e3a');
    trunk.addColorStop(1, '#4e301c');
    g.fillStyle = trunk;
    g.beginPath();
    g.moveTo(cx - 9, GROUND_TOP + 18);
    g.lineTo(cx - 6, 40);
    g.lineTo(cx + 6, 40);
    g.lineTo(cx + 9, GROUND_TOP + 18);
    g.fill();
    // Back puffs darker, front puffs lit from the top left.
    for (let i = 0; i < 12; i++) {
      const x = cx + (noise(t * 50 + i) - 0.5) * 86;
      const y = 28 + (noise(t * 70 + i) - 0.5) * 48;
      const r = 16 + noise(t * 30 + i) * 12;
      const color = zone.palette[i % zone.palette.length];
      const puff = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
      puff.addColorStop(0, shade(color, i < 4 ? 1.0 : 1.22));
      puff.addColorStop(0.6, shade(color, i < 4 ? 0.85 : 1));
      puff.addColorStop(1, shade(color, i < 4 ? 0.62 : 0.76));
      disc(g, x, y, r, puff);
    }
    if (zone.scene === 'orchard') for (let a = 0; a < 6; a++) apple(g, cx + (noise(t * 9 + a) - 0.5) * 70, 20 + noise(t * 11 + a) * 50, 4, '#e8322a');
  }
  if (zone.scene === 'carousel') bunting(g);
  return canvas;
}

/** Little flags strung from tree to tree, for the fair. */
function bunting(g: G): void {
  const colors = ['#e83a46', '#ffd23f', '#5ab4e8', '#3fbf5a', '#ff7fae', '#8e5ad8'];
  const sag = (x: number) => 64 + Math.sin((x / W) * Math.PI * 2 - Math.PI / 2) * -10 + 10;
  g.strokeStyle = '#6a5a4a';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= W; x += 6) {
    if (x === 0) g.moveTo(x, sag(x));
    else g.lineTo(x, sag(x));
  }
  g.stroke();
  for (let x = 6, k = 0; x < W - 6; x += 15, k++) {
    const y0 = sag(x);
    const y1 = sag(x + 10);
    g.fillStyle = colors[k % colors.length];
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x + 10, y1);
    g.lineTo(x + 5, (y0 + y1) / 2 + 12);
    g.closePath();
    g.fill();
  }
}

function apple(g: G, x: number, y: number, r: number, color: string): void {
  const body = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  body.addColorStop(0, shade(color, 1.3));
  body.addColorStop(1, shade(color, 0.75));
  disc(g, x, y, r, body);
  g.strokeStyle = '#5a3a1a';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + 1, y - r - 3);
  g.stroke();
}

function pot(g: G, x: number, y: number, flower: string): void {
  shadow(g, x + 2, y + 22, 16, 5);
  g.fillStyle = vertical(g, y, y + 22, '#d9693a', '#a8452a');
  g.beginPath();
  g.moveTo(x - 14, y);
  g.lineTo(x + 14, y);
  g.lineTo(x + 10, y + 22);
  g.lineTo(x - 10, y + 22);
  g.fill();
  round(g, x - 16, y - 3, 32, 6, 3, '#c4532a');
  const leaves = g.createRadialGradient(x - 4, y - 14, 2, x, y - 9, 15);
  leaves.addColorStop(0, '#8fcf6e');
  leaves.addColorStop(1, '#4f8a3a');
  disc(g, x, y - 9, 14, leaves);
  for (const [dx, dy] of [[-6, -13], [5, -7], [1, -17]]) disc(g, x + dx, y + dy, 3.6, flower);
}

// -----------------------------------------------
// HELPERS FOR THE LATER PLACES
// -----------------------------------------------

/** Sand and pebbles strewn over an area. */
function gravel(g: G, x: number, y: number, w: number, h: number, count: number, seed: number, colors: string[]): void {
  for (let i = 0; i < count; i++) disc(g, x + noise(i + seed) * w, y + noise(i + seed + 500) * h, 0.8 + noise(i + seed + 900) * 1.3, colors[i % colors.length]);
}

/** A raised wooden bed full of dark soil. */
function raisedBed(g: G, x: number, y: number, w: number, h: number): void {
  round(g, x + 3, y + 5, w, h, 7, 'rgb(60 40 20 / 0.22)');
  round(g, x, y, w, h, 7, vertical(g, y, y + h, '#c48e5a', '#8a5a34'));
  g.strokeStyle = 'rgb(90 55 25 / 0.45)';
  g.lineWidth = 1;
  for (const [x0, y0, x1, y1] of [[x + 7, y + 3.5, x + w - 7, y + 3.5], [x + 7, y + h - 3.5, x + w - 7, y + h - 3.5], [x + 3.5, y + 7, x + 3.5, y + h - 7], [x + w - 3.5, y + 7, x + w - 3.5, y + h - 7]]) {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  round(g, x + 7, y + 7, w - 14, h - 14, 4, vertical(g, y, y + h, '#6e4a32', '#4e3222'));
  gravel(g, x + 9, y + 9, w - 18, h - 18, (w * h) / 60, x + y, ['rgb(140 100 70 / 0.6)', 'rgb(40 25 15 / 0.5)']);
}

function cabbage(g: G, x: number, y: number, r: number): void {
  shadow(g, x + 2, y + r * 0.6, r * 1.1, r * 0.4);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + noise(x + k);
    disc(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5, r * 0.55, k % 2 ? '#5f9a78' : '#6fae86');
  }
  const heart = g.createRadialGradient(x - r * 0.25, y - r * 0.3, 1, x, y, r * 0.6);
  heart.addColorStop(0, '#e2f6d0');
  heart.addColorStop(1, '#9ccfa0');
  disc(g, x, y, r * 0.6, heart);
  g.strokeStyle = 'rgb(255 255 255 / 0.5)';
  g.lineWidth = 0.8;
  for (const a of [0.4, 2.2, 4.1]) {
    g.beginPath();
    g.arc(x, y, r * 0.75, a, a + 0.9);
    g.stroke();
  }
}

/** A carrot or lettuce seen from above: its top in the soil and a tuft of leaves. */
function carrotTop(g: G, x: number, y: number): void {
  g.strokeStyle = '#5aa84a';
  g.lineWidth = 1.4;
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + k * 2, y - 4, x + k * 3.2, y - 8 + Math.abs(k));
    g.stroke();
  }
  disc(g, x, y + 1, 2.6, '#f08a2a');
  disc(g, x - 0.8, y + 0.3, 1, '#ffc080');
}

function lettuce(g: G, x: number, y: number, r: number, color: string): void {
  shadow(g, x + 1.5, y + r * 0.5, r, r * 0.35);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    disc(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.45, shade(color, k % 2 ? 0.86 : 1));
  }
  disc(g, x, y, r * 0.5, shade(color, 1.18));
}

function pumpkin(g: G, x: number, y: number, r: number): void {
  shadow(g, x + 2, y + r * 0.65, r * 1.15, r * 0.35);
  for (const [dx, rr] of [[-0.42, 0.6], [0.42, 0.6], [0, 0.68]] as [number, number][]) {
    const body = g.createRadialGradient(x + dx * r - r * 0.25, y - r * 0.3, 1, x + dx * r, y, r * 0.9);
    body.addColorStop(0, '#ffb44a');
    body.addColorStop(1, '#cf5f26');
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(x + dx * r, y, r * rr, r * 0.68, 0, 0, Math.PI * 2);
    g.fill();
  }
  round(g, x - 1.6, y - r * 0.84, 3.2, r * 0.36, 1.2, '#5a7a2a');
}

function wateringCan(g: G, x: number, y: number): void {
  shadow(g, x + 4, y + 9, 18, 5);
  g.strokeStyle = '#3a8aa0';
  g.lineCap = 'round';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x + 9, y);
  g.lineTo(x + 24, y - 12);
  g.stroke();
  g.beginPath();
  g.arc(x - 1, y - 9, 8, Math.PI * 1.05, Math.PI * 1.95);
  g.stroke();
  g.lineCap = 'butt';
  round(g, x - 12, y - 9, 24, 18, 5, vertical(g, y - 9, y + 9, '#6cc4d8', '#3a8aa0'));
  round(g, x - 9, y - 6, 4, 10, 2, 'rgb(255 255 255 / 0.35)');
  disc(g, x + 25, y - 13, 3.6, '#2f7a90');
}

function flyAgaric(g: G, x: number, y: number, r: number, cap = '#e2302a', dots = true): void {
  shadow(g, x + 2, y + 1, r * 1.1, r * 0.35);
  round(g, x - r * 0.32, y - r * 0.95, r * 0.64, r * 0.98, r * 0.3, vertical(g, y - r, y, '#fffaf0', '#e0d4be'));
  const top = g.createRadialGradient(x - r * 0.4, y - r * 1.35, r * 0.1, x, y - r * 0.9, r * 1.2);
  top.addColorStop(0, shade(cap, 1.35));
  top.addColorStop(1, shade(cap, 0.78));
  g.fillStyle = top;
  g.beginPath();
  g.ellipse(x, y - r * 0.85, r, r * 0.78, 0, Math.PI, 0);
  g.closePath();
  g.fill();
  g.fillStyle = shade(cap, 0.62);
  g.beginPath();
  g.ellipse(x, y - r * 0.85, r, r * 0.16, 0, 0, Math.PI);
  g.fill();
  if (dots) for (const [dx, dy, s] of [[-0.45, -1.15, 0.16], [0.15, -1.4, 0.13], [0.5, -1.05, 0.15], [-0.05, -1.05, 0.1]]) disc(g, x + dx * r, y + dy * r, s * r, '#ffffff');
}

/** A fern seen from above: fronds fanning out of one heart. */
function fern(g: G, x: number, y: number, len: number, seed: number): void {
  shadow(g, x + 3, y + 3, len * 0.8, len * 0.4, 0.14);
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + noise(seed + f) * 0.6;
    const l = len * (0.75 + noise(seed + f + 10) * 0.35);
    const dx = Math.cos(a);
    const dy = Math.sin(a) * 0.75;
    g.strokeStyle = f % 2 ? '#3f7a32' : '#4f9a3e';
    g.lineWidth = 1.2;
    for (let t = 0.12; t < 1; t += 0.11) {
      const px = x + dx * l * t;
      const py = y + dy * l * t;
      const leaflet = (1 - t) * 6 + 1.2;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + (dx * 0.5 - dy * side) * leaflet, py + (dy * 0.5 + dx * side) * leaflet);
        g.stroke();
      }
    }
    g.strokeStyle = '#2f5a24';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx * l, y + dy * l);
    g.stroke();
  }
}

/** A cut stump seen from above, its growth rings showing. */
function stump(g: G, x: number, y: number, r: number): void {
  shadow(g, x + 4, y + 5, r * 1.15, r * 0.6);
  disc(g, x, y, r, '#6a4428');
  disc(g, x, y, r * 0.84, vertical(g, y - r, y + r, '#e8c898', '#c8a070'));
  g.strokeStyle = 'rgb(140 95 55 / 0.55)';
  g.lineWidth = 1;
  for (let k = 1; k < 5; k++) {
    g.beginPath();
    g.ellipse(x + 1, y + 1, r * 0.17 * k, r * 0.15 * k, 0.3, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = 'rgb(90 55 25 / 0.5)';
  g.beginPath();
  g.moveTo(x + 2, y);
  g.lineTo(x + r * 0.7, y - r * 0.3);
  g.stroke();
}

/** A fallen log lying across, with its cut end and moss on top. */
function fallenLog(g: G, x: number, y: number, len: number, r: number): void {
  shadow(g, x + len / 2 + 4, y + r + 2, len / 2 + 6, 6);
  round(g, x, y - r, len, r * 2, r, vertical(g, y - r, y + r, '#9a6a42', '#5a3a22'));
  g.strokeStyle = 'rgb(50 30 15 / 0.45)';
  g.lineWidth = 1.2;
  for (let k = 0; k < 7; k++) {
    const bx = x + 10 + noise(k + len) * (len - 24);
    const by = y - r * 0.6 + noise(k + 3) * r * 1.2;
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(bx + 10 + noise(k + 7) * 8, by + (noise(k + 9) - 0.5) * 3);
    g.stroke();
  }
  for (let k = 0; k < 5; k++) disc(g, x + 14 + k * (len - 30) / 4, y - r * 0.7, 4 + noise(k + 20) * 3, k % 2 ? '#6aa84a' : '#7fbf5a');
  g.fillStyle = vertical(g, y - r, y + r, '#ecd2a2', '#c8a070');
  g.beginPath();
  g.ellipse(x + len - r * 0.5, y, r * 0.55, r, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgb(140 95 55 / 0.6)';
  for (const k of [0.35, 0.65]) {
    g.beginPath();
    g.ellipse(x + len - r * 0.5, y, r * 0.55 * k, r * k, 0, 0, Math.PI * 2);
    g.stroke();
  }
}

function pineCone(g: G, x: number, y: number, angle: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  shadow(g, 1, 3, 5, 2.5);
  g.fillStyle = '#7a4e2c';
  g.beginPath();
  g.ellipse(0, 0, 3.6, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#b8844e';
  g.lineWidth = 0.8;
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(-3.2, k * 2.2);
    g.lineTo(0, k * 2.2 + 1.4);
    g.lineTo(3.2, k * 2.2);
    g.stroke();
  }
  g.restore();
}

/** A horse chestnut, shiny, beside its spiky open husk. */
function conker(g: G, x: number, y: number, husk: boolean): void {
  if (husk) {
    shadow(g, x - 5, y + 4, 7, 2.5);
    g.fillStyle = '#8ab04a';
    g.beginPath();
    g.arc(x - 6, y, 6, 0.3, Math.PI + 1.2);
    g.fill();
    g.strokeStyle = '#6a8a32';
    g.lineWidth = 0.9;
    for (let k = 0; k < 7; k++) {
      const a = 0.3 + k * 0.55;
      g.beginPath();
      g.moveTo(x - 6 + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5);
      g.lineTo(x - 6 + Math.cos(a) * 8.5, y + Math.sin(a) * 8.5);
      g.stroke();
    }
    disc(g, x - 6, y, 3.6, '#f2ecd0');
  }
  shadow(g, x + 1, y + 4, 5, 2);
  const body = g.createRadialGradient(x - 1.6, y - 1.6, 0.5, x, y, 5);
  body.addColorStop(0, '#c4703a');
  body.addColorStop(1, '#5a2a14');
  disc(g, x, y, 4.6, body);
  disc(g, x + 1.2, y + 1.6, 2, '#d8c49a');
  disc(g, x - 1.8, y - 1.8, 0.9, 'rgb(255 255 255 / 0.7)');
}

/** A path traced around the n corners of a regular polygon (flat edge at the bottom when n is 8). */
function polygon(g: G, x: number, y: number, r: number, n: number, turn = Math.PI / n): void {
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const a = turn + (k / n) * Math.PI * 2;
    if (k === 0) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

/** A Japanese stone lantern, standing. */
function stoneLantern(g: G, x: number, y: number): void {
  const glow = g.createRadialGradient(x, y - 46, 2, x, y - 46, 30);
  glow.addColorStop(0, 'rgb(255 220 150 / 0.5)');
  glow.addColorStop(1, 'rgb(255 220 150 / 0)');
  disc(g, x, y - 46, 30, glow);
  shadow(g, x + 3, y, 18, 5);
  const stone = (y0: number, y1: number) => vertical(g, y0, y1, '#d2ccc0', '#9a948a');
  round(g, x - 14, y - 8, 28, 9, 3, stone(y - 8, y));
  round(g, x - 5, y - 30, 10, 24, 3, stone(y - 30, y - 6));
  round(g, x - 13, y - 37, 26, 8, 3, stone(y - 37, y - 29));
  round(g, x - 10, y - 55, 20, 19, 2, stone(y - 55, y - 36));
  round(g, x - 5.5, y - 51, 11, 11, 1.5, '#ffd98a');
  round(g, x - 1, y - 51, 2, 11, 0, 'rgb(140 120 90 / 0.7)');
  g.fillStyle = stone(y - 70, y - 54);
  g.beginPath();
  g.moveTo(x - 23, y - 52);
  g.quadraticCurveTo(x - 16, y - 56, x - 8, y - 66);
  g.lineTo(x + 8, y - 66);
  g.quadraticCurveTo(x + 16, y - 56, x + 23, y - 52);
  g.quadraticCurveTo(x, y - 57, x - 23, y - 52);
  g.fill();
  disc(g, x, y - 69, 4.5, stone(y - 74, y - 65));
  for (const [dx, dy] of [[-8, -64], [6, -60]]) disc(g, x + dx, y + dy, 2.2, 'rgb(110 160 70 / 0.8)');
}

/** A carousel horse, side on, galloping toward `dir` (1 right, -1 left). */
function carouselHorse(g: G, x: number, y: number, s: number, dir: number, coat: string, saddle: string): void {
  g.save();
  g.translate(x, y);
  g.scale(s * dir, s);
  const line = (color: string, width: number, pts: number[]) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
    g.lineCap = 'butt';
  };
  const leg = shade(coat, 0.84);
  // Legs: the front ones folded up, the hind ones stretched back, little dark hooves.
  for (const pts of [[7, 2, 11, 5, 9.5, 8.5], [4.5, 3, 7.5, 7, 5.5, 10], [-6, 3, -9, 7, -12.5, 8.5], [-4, 3.5, -6, 8, -8.5, 10.5]]) {
    line(leg, 2.3, pts);
    disc(g, pts[4], pts[5], 1.3, '#3b2a3f');
  }
  // Tail, body, neck and head.
  line(saddle, 2.8, [-9, -2, -14, 0, -15, 5]);
  // Body, neck, head: outlined first, then filled, so only the silhouette keeps its edge.
  const parts = [
    () => g.ellipse(0, 0, 10, 5.4, 0, 0, Math.PI * 2),
    () => {
      g.moveTo(5, -3);
      g.lineTo(9, -11);
      g.lineTo(13, -9);
      g.lineTo(10, 1);
      g.closePath();
    },
    () => g.ellipse(13, -10.5, 4.6, 2.8, 0.45, 0, Math.PI * 2),
  ];
  g.strokeStyle = shade(coat, 0.62);
  g.lineWidth = 1.3;
  g.lineJoin = 'round';
  for (const part of parts) {
    g.beginPath();
    part();
    g.stroke();
  }
  g.fillStyle = vertical(g, -6, 6, shade(coat, 1.08), shade(coat, 0.86));
  for (const part of parts) {
    g.beginPath();
    part();
    g.fill();
  }
  line(saddle, 2.4, [8.5, -12, 6.5, -6, 5.5, -3]);
  disc(g, 13.5, -11.5, 0.9, '#3b2a3f');
  round(g, -4, -6.5, 8, 5, 2, saddle);
  round(g, -1, -7.5, 3, 2, 1, '#ffd34f');
  g.restore();
}

const SCENES: Record<SceneKind, (g: G) => void> = {
  path(g) {
    lawn(g, '#9fd47e', '#78b85c');
    g.fillStyle = '#e3d1ad';
    g.beginPath();
    g.moveTo(120, 0);
    g.bezierCurveTo(90, 160, 150, 300, 120, H);
    g.lineTo(250, H);
    g.bezierCurveTo(280, 300, 220, 160, 250, 0);
    g.fill();
    for (let y = 10, r = 0; y < H; y += 30, r++) {
      for (let k = 0; k < 3; k++) {
        const mid = 185 + Math.sin(y / 80) * 12;
        stoneTile(g, mid - 48 + k * 44 + (r % 2) * 10 + (noise(y + k) - 0.5) * 8, y, 38, 24, '#f6ead0', '#e2cfa8');
      }
    }
    flowerBed(g, 28, 196, 8, ['#ff8fb8', '#ffffff', '#b38df0']);
    flowerBed(g, 282, 330, 7, ['#ffd23f', '#ff8fb8', '#ffffff']);
    lamp(g, 70, 430);
    lamp(g, 290, 260);
  },
  deck(g) {
    g.fillStyle = '#6a4428';
    g.fillRect(0, 0, W, H);
    for (let y = 0, i = 0; y < H; y += 22, i++) {
      round(g, 0, y, W, 20, 3, vertical(g, y, y + 20, i % 2 ? '#d29a64' : '#c88e58', i % 2 ? '#b97d4a' : '#ad7242'));
      g.strokeStyle = 'rgb(110 70 35 / 0.25)';
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(noise(y + k) * W, y + 5 + k * 5);
        g.bezierCurveTo(noise(y + k + 1) * W, y + 3 + k * 5, noise(y + k + 2) * W, y + 8 + k * 5, noise(y + k + 3) * W, y + 6 + k * 5);
        g.stroke();
      }
      for (let x = noise(y) * 90; x < W; x += 110 + noise(y + 3) * 60) round(g, x, y, 2, 20, 1, 'rgb(110 70 35 / 0.45)');
    }
    pot(g, 44, 150, '#ff8fb8');
    pot(g, 318, 140, '#b38df0');
    pot(g, 316, 400, '#ffd23f');
    // A little table with a cup of tea.
    shadow(g, 188, 362, 46, 10);
    round(g, 152, 300, 74, 44, 12, vertical(g, 300, 344, '#f6e8cc', '#e2cfa8'));
    round(g, 160, 342, 6, 20, 3, '#8a5a34');
    round(g, 212, 342, 6, 20, 3, '#8a5a34');
    disc(g, 189, 320, 9, '#ffffff');
    disc(g, 189, 320, 6, '#c98a4a');
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(199, 320, 3.5, -1.2, 1.2);
    g.stroke();
  },
  orchard(g) {
    lawn(g, '#a6da82', '#7fbf62');
    for (let i = 0; i < 9; i++) {
      const x = 30 + noise(i + 40) * 300;
      const y = 140 + noise(i + 60) * 300;
      shadow(g, x + 1, y + 4, 5, 1.8);
      apple(g, x, y, 4.5, i % 3 ? '#d8322a' : '#e8a33a');
    }
    // A crate of apples and a ladder lying in the grass.
    shadow(g, 298, 418, 32, 8);
    round(g, 270, 380, 56, 36, 4, vertical(g, 380, 416, '#c48a55', '#9a6a40'));
    for (let x = 274; x < 326; x += 13) round(g, x, 384, 2, 28, 1, 'rgb(90 55 25 / 0.5)');
    for (const [x, c] of [[284, '#e8322a'], [298, '#f2c94c'], [312, '#e8322a']] as [number, string][]) apple(g, x, 377, 6, c);
    shadow(g, 46, 340, 26, 6);
    g.strokeStyle = '#8a5a34';
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (const dx of [0, 22]) {
      g.beginPath();
      g.moveTo(24 + dx, 300);
      g.lineTo(30 + dx, 340);
      g.stroke();
    }
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(25 + k * 1.5, 306 + k * 10);
      g.lineTo(47 + k * 1.5, 306 + k * 10);
      g.stroke();
    }
    g.lineCap = 'butt';
  },
  fountain(g) {
    g.fillStyle = vertical(g, 0, H, '#ddd3c4', '#c9bead');
    g.fillRect(0, 0, W, H);
    // Paving rings around the basin.
    for (let r = 240; r > 100; r -= 24) {
      g.strokeStyle = 'rgb(160 148 130 / 0.6)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(W / 2, 300, r, 0, Math.PI * 2);
      g.stroke();
      for (let a = 0; a < 6.28; a += 0.42 + noise(r) * 0.1) {
        g.beginPath();
        g.moveTo(W / 2 + Math.cos(a) * r, 300 + Math.sin(a) * r);
        g.lineTo(W / 2 + Math.cos(a) * (r - 24), 300 + Math.sin(a) * (r - 24));
        g.stroke();
      }
    }
    shadow(g, W / 2 + 6, 306, 104, 100, 0.18);
    disc(g, W / 2, 300, 98, vertical(g, 200, 400, '#c8beb0', '#9a9082'));
    const water = g.createRadialGradient(W / 2 - 30, 270, 10, W / 2, 300, 86);
    water.addColorStop(0, '#bfe6f6');
    water.addColorStop(1, '#4f98c8');
    disc(g, W / 2, 300, 86, water);
    g.strokeStyle = 'rgb(255 255 255 / 0.5)';
    g.lineWidth = 1.5;
    for (const r of [34, 52, 70]) {
      g.beginPath();
      g.arc(W / 2, 300, r, 3.6, 5.2);
      g.stroke();
    }
    disc(g, W / 2, 300, 20, vertical(g, 280, 320, '#d6ccbe', '#a89e90'));
    round(g, W / 2 - 5, 254, 10, 44, 5, vertical(g, 254, 298, '#d6ccbe', '#a89e90'));
    disc(g, W / 2, 252, 12, '#bfe6f6');
    disc(g, W / 2 - 3, 249, 4, '#ffffff');
    flowerBed(g, 18, 112, 10, ['#ff8fb8', '#ffd23f', '#ffffff']);
    flowerBed(g, 258, 112, 10, ['#b38df0', '#ff8fb8', '#ffffff']);
  },
  bench(g) {
    g.fillStyle = vertical(g, 0, H, '#e2d6bc', '#cdbf9f');
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) disc(g, noise(i) * W, noise(i + 1000) * H, 1 + noise(i + 2000) * 1.4, ['rgb(170 155 125 / 0.5)', 'rgb(245 238 222 / 0.7)', 'rgb(150 135 105 / 0.4)'][i % 3]);
    lawn(g, '#9fd47e', '#86c86a', 0, 400, W, 80);
    // The bench, seen from above: three slats and iron feet.
    shadow(g, 186, 276, 92, 16, 0.25);
    for (const [y, c] of [[218, '#9a6a40'], [236, '#a87648'], [254, '#9a6a40']] as [number, string][]) round(g, 100, y, 160, 15, 5, vertical(g, y, y + 15, shade(c, 1.15), shade(c, 0.85)));
    for (const x of [104, 248]) round(g, x, 210, 8, 68, 4, '#3d3a4a');
    // A heart carved in the middle slat.
    g.fillStyle = 'rgb(110 60 30 / 0.55)';
    g.beginPath();
    g.moveTo(180, 248);
    g.bezierCurveTo(170, 241, 172, 236, 176, 236);
    g.bezierCurveTo(178, 236, 180, 238, 180, 240);
    g.bezierCurveTo(180, 238, 182, 236, 184, 236);
    g.bezierCurveTo(188, 236, 190, 241, 180, 248);
    g.fill();
    lamp(g, 50, 330);
    flowerBed(g, 232, 420, 12, ['#ff8fb8', '#ffffff', '#ffd23f']);
  },
  bridge(g) {
    lawn(g, '#9fd47e', '#7fbf62');
    const river = g.createLinearGradient(0, 180, 0, 380);
    river.addColorStop(0, '#5aa6d0');
    river.addColorStop(0.5, '#7fc4e8');
    river.addColorStop(1, '#4f98c8');
    g.fillStyle = river;
    g.beginPath();
    g.moveTo(0, 186);
    g.bezierCurveTo(120, 170, 240, 200, W, 182);
    g.lineTo(W, 376);
    g.bezierCurveTo(240, 392, 120, 362, 0, 380);
    g.fill();
    g.strokeStyle = 'rgb(255 255 255 / 0.45)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const x = noise(i + 300) * W;
      const y = 200 + noise(i + 400) * 160;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 8, y - 3, x + 16, y);
      g.stroke();
    }
    // Reeds on both banks.
    for (let i = 0; i < 9; i++) {
      for (const [bx, by] of [[18 + i * 8, 186], [284 + i * 8, 378]]) {
        g.strokeStyle = '#4f8a3a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + 2, by - 14, bx + (noise(i + bx) - 0.5) * 8, by - 26);
        g.stroke();
        round(g, bx - 1.5, by - 22, 3, 8, 1.5, '#8a5a34');
      }
    }
    // The wooden bridge.
    shadow(g, 186, 280, 70, 130, 0.22);
    for (let y = 150; y < 410; y += 16) round(g, 122, y, 116, 14, 3, vertical(g, y, y + 14, '#d29a64', '#ad7242'));
    for (const x of [112, 238]) round(g, x, 140, 10, 282, 5, vertical(g, 140, 422, '#8a5e3a', '#6a4428'));
  },
  garden(g) {
    lawn(g, '#a3d67f', '#7cbc5e');
    // A gravel path down the middle, between the beds.
    g.fillStyle = vertical(g, 0, H, '#e8d8b6', '#d2be98');
    g.beginPath();
    g.moveTo(164, 0);
    g.bezierCurveTo(158, 160, 170, 320, 162, H);
    g.lineTo(206, H);
    g.bezierCurveTo(212, 320, 200, 160, 204, 0);
    g.fill();
    gravel(g, 164, 0, 42, H, 320, 700, ['rgb(170 150 115 / 0.6)', 'rgb(252 244 226 / 0.85)']);
    // Cabbages, carrots, lettuces.
    raisedBed(g, 20, 110, 132, 142);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cabbage(g, 50 + c * 36 + (r % 2) * 6, 138 + r * 42, 14);
    raisedBed(g, 20, 274, 132, 134);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) carrotTop(g, 38 + c * 14 + (r % 2) * 5, 300 + r * 28);
    raisedBed(g, 214, 110, 124, 150);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) lettuce(g, 238 + c * 26, 134 + r * 34, 10, (r + c) % 2 ? '#a8dc7a' : '#b8566e');
    // The pumpkin patch, its vine curling in the grass.
    g.strokeStyle = '#4f8a3a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(226, 300);
    g.bezierCurveTo(300, 280, 330, 340, 270, 360);
    g.bezierCurveTo(220, 378, 240, 430, 318, 420);
    g.stroke();
    for (let k = 0; k < 9; k++) {
      const lx = 232 + noise(k + 77) * 96;
      const ly = 292 + noise(k + 88) * 130;
      const lr = 6 + noise(k + 99) * 2.5;
      const leaf = g.createRadialGradient(lx - 3, ly - 3, 1, lx, ly, lr * 1.8);
      leaf.addColorStop(0, '#8fcf6e');
      leaf.addColorStop(1, '#4f8a3a');
      // Five rounded lobes, like a real pumpkin leaf, and its veins.
      for (let p = 0; p < 5; p++) {
        const a = -Math.PI / 2 + ((p - 2) / 5) * Math.PI * 1.6 + noise(k + 55) * 0.6;
        disc(g, lx + Math.cos(a) * lr * 0.7, ly + Math.sin(a) * lr * 0.7, lr * 0.62, leaf);
      }
      disc(g, lx, ly, lr * 0.7, leaf);
      g.strokeStyle = 'rgb(220 255 190 / 0.45)';
      g.lineWidth = 0.8;
      for (let p = 0; p < 5; p++) {
        const a = -Math.PI / 2 + ((p - 2) / 5) * Math.PI * 1.6 + noise(k + 55) * 0.6;
        g.beginPath();
        g.moveTo(lx, ly + lr * 0.3);
        g.lineTo(lx + Math.cos(a) * lr * 1.1, ly + Math.sin(a) * lr * 1.1);
        g.stroke();
      }
    }
    pumpkin(g, 262, 318, 20);
    pumpkin(g, 300, 372, 15);
    pumpkin(g, 246, 410, 12);
    wateringCan(g, 186, 440);
    // A little label at the end of each bed.
    for (const [x, y, c] of [[30, 250, '#e2f6d0'], [30, 406, '#f08a2a'], [224, 258, '#b8566e']] as [number, number, string][]) {
      round(g, x + 1, y - 18, 2.4, 18, 1, '#8a5a34');
      round(g, x - 6, y - 26, 16, 10, 2, '#fff6e0');
      disc(g, x + 2, y - 21, 3, c);
    }
  },
  forest(g) {
    lawn(g, '#7fae5c', '#5a8c44');
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgb(60 100 40 / ${0.18 + noise(i + 600) * 0.2})`;
      g.beginPath();
      g.ellipse(noise(i + 610) * W, 100 + noise(i + 620) * 380, 14 + noise(i + 630) * 22, 6 + noise(i + 640) * 8, 0, 0, Math.PI * 2);
      g.fill();
    }
    // The earth path winding through the wood.
    g.fillStyle = 'rgb(90 60 30 / 0.35)';
    g.beginPath();
    g.moveTo(146, 0);
    g.bezierCurveTo(240, 150, 84, 300, 136, H);
    g.lineTo(232, H);
    g.bezierCurveTo(182, 300, 330, 150, 226, 0);
    g.fill();
    g.fillStyle = vertical(g, 0, H, '#c9a070', '#a98054');
    g.beginPath();
    g.moveTo(152, 0);
    g.bezierCurveTo(244, 150, 90, 300, 142, H);
    g.lineTo(226, H);
    g.bezierCurveTo(176, 300, 324, 150, 220, 0);
    g.fill();
    gravel(g, 120, 0, 140, H, 260, 1200, ['rgb(120 85 50 / 0.45)', 'rgb(236 214 176 / 0.7)']);
    // Roots crossing the path.
    g.strokeStyle = '#6e4a2a';
    g.lineCap = 'round';
    for (const [x0, y0, x1, y1, w] of [[118, 150, 230, 170, 3.5], [150, 330, 250, 312, 3], [90, 420, 190, 440, 3.2]]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.bezierCurveTo(x0 + 30, y0 - 10, x1 - 30, y1 + 12, x1, y1);
      g.stroke();
    }
    g.lineCap = 'butt';
    fallenLog(g, 14, 300, 110, 13);
    stump(g, 300, 252, 26);
    fern(g, 44, 150, 26, 1);
    fern(g, 318, 196, 22, 2);
    fern(g, 290, 360, 28, 3);
    fern(g, 50, 400, 24, 4);
    for (const [x, y, r] of [[64, 218, 11], [80, 228, 8], [50, 230, 7], [280, 296, 9], [296, 302, 6], [210, 456, 7], [252, 408, 10]] as [number, number, number][]) flyAgaric(g, x, y, r);
    for (const [x, y, r] of [[108, 356, 9], [120, 362, 6], [322, 300, 8]] as [number, number, number][]) flyAgaric(g, x, y, r, '#8a5a2e', false);
    for (const [x, y, a] of [[100, 270, 0.6], [264, 200, -0.4], [330, 420, 1.2], [72, 462, -1]] as [number, number, number][]) pineCone(g, x, y, a);
    for (let i = 0; i < 12; i++) {
      const px = noise(i + 1500) * W;
      const py = 110 + noise(i + 1510) * 360;
      shadow(g, px + 1, py + 2, 4, 1.6);
      disc(g, px, py, 3 + noise(i + 1520) * 2, vertical(g, py - 4, py + 4, '#d8d2c6', '#a09888'));
    }
  },
  school(g) {
    g.fillStyle = vertical(g, 0, H, '#b6b3ae', '#9a9792');
    g.fillRect(0, 0, W, H);
    gravel(g, 0, 0, W, H, 1100, 2000, ['rgb(80 78 74 / 0.35)', 'rgb(230 228 222 / 0.45)', 'rgb(120 116 110 / 0.4)']);
    // A strip of grass under the chestnut trees, behind a low curb.
    lawn(g, '#9fd47e', '#80bf62', 0, 0, W, 126);
    round(g, -4, 124, W + 8, 7, 3, vertical(g, 124, 131, '#e4e0d8', '#bcb8b0'));
    // Hopscotch in white chalk, up to the sky.
    const chalk = 'rgb(255 255 255 / 0.85)';
    g.strokeStyle = chalk;
    g.lineWidth = 2.4;
    g.lineJoin = 'round';
    g.font = '600 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const box = 32;
    const cells: [number, number, string][] = [[0, 0, '1'], [0, 1, '2'], [-0.5, 2, '3'], [0.5, 2, '4'], [0, 3, '5'], [-0.5, 4, '6'], [0.5, 4, '7'], [0, 5, '8']];
    for (const [cx, row, label] of cells) {
      const x = 96 + cx * box - box / 2;
      const y = 440 - row * box - box;
      g.strokeRect(x, y, box, box);
      g.fillStyle = chalk;
      g.fillText(label, x + box / 2, y + box / 2 + 1);
    }
    g.beginPath();
    g.arc(96, 440 - 6 * box, box * 0.85, Math.PI, 0);
    g.closePath();
    g.stroke();
    g.font = '600 12px system-ui, sans-serif';
    g.fillText('CIEL', 96, 440 - 6 * box - 10);
    // Pink and yellow chalk: a heart, a sun, a flower.
    g.strokeStyle = 'rgb(255 160 200 / 0.85)';
    g.beginPath();
    g.moveTo(188, 214);
    g.bezierCurveTo(172, 202, 176, 188, 188, 196);
    g.bezierCurveTo(200, 188, 204, 202, 188, 214);
    g.stroke();
    g.strokeStyle = 'rgb(255 226 110 / 0.9)';
    g.beginPath();
    g.arc(300, 196, 13, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(300 + Math.cos(a) * 18, 196 + Math.sin(a) * 18);
      g.lineTo(300 + Math.cos(a) * 25, 196 + Math.sin(a) * 25);
      g.stroke();
    }
    g.strokeStyle = 'rgb(180 220 255 / 0.85)';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath();
      g.arc(214 + Math.cos(a) * 7, 300 + Math.sin(a) * 7, 5, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(214, 312);
    g.lineTo(214, 336);
    g.stroke();
    // The painted circle of a ball game.
    g.strokeStyle = 'rgb(255 214 80 / 0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(286, 330, 44, 0, Math.PI * 2);
    g.stroke();
    // A green bench, seen from above.
    shadow(g, 290, 168, 50, 9, 0.22);
    for (const [y, c] of [[140, '#4f9a5a'], [152, '#5aa864']] as [number, string][]) round(g, 240, y, 100, 10, 4, vertical(g, y, y + 10, shade(c, 1.15), shade(c, 0.85)));
    for (const x of [246, 328]) round(g, x, 136, 6, 30, 3, '#3d3a4a');
    // A satchel, a red ball, conkers everywhere.
    shadow(g, 222, 438, 22, 6);
    round(g, 202, 410, 40, 28, 5, vertical(g, 410, 438, '#e05a5a', '#b03a3a'));
    round(g, 202, 410, 40, 14, 5, vertical(g, 410, 424, '#f07a6a', '#d04a4a'));
    round(g, 202, 422, 40, 2, 1, 'rgb(120 30 30 / 0.5)');
    for (const x of [210, 228]) round(g, x, 419, 6, 6, 1.5, '#ffd34f');
    // A skipping rope left lying about.
    g.strokeStyle = '#ff7fae';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(158, 352);
    g.bezierCurveTo(200, 400, 250, 330, 214, 372);
    g.bezierCurveTo(190, 400, 240, 410, 262, 386);
    g.stroke();
    for (const [x, y, a] of [[158, 352, 0.9], [262, 386, -0.8]] as [number, number, number][]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      round(g, -2.5, -10, 5, 11, 2.5, vertical(g, -10, 1, '#f2c88a', '#c4904e'));
      g.restore();
    }
    g.strokeStyle = '#7a2a2a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(206, 412);
    g.bezierCurveTo(196, 392, 248, 392, 238, 412);
    g.stroke();
    shadow(g, 290, 340, 14, 4.5);
    const ball = g.createRadialGradient(284, 324, 2, 288, 330, 13);
    ball.addColorStop(0, '#ff8a7a');
    ball.addColorStop(1, '#c8302a');
    disc(g, 288, 330, 12, ball);
    g.strokeStyle = 'rgb(255 255 255 / 0.8)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(288, 330, 12, -0.9, 0.9);
    g.stroke();
    for (const [x, y, husk] of [[40, 150, true], [62, 160, false], [176, 140, false], [212, 166, true], [150, 250, false], [330, 250, true], [262, 446, false], [176, 380, true], [30, 210, false]] as [number, number, boolean][]) conker(g, x, y, husk);
    // A drain grate.
    round(g, 300, 236, 26, 16, 2, '#6a6762');
    for (let k = 0; k < 5; k++) round(g, 303 + k * 4.6, 239, 2.4, 10, 1, '#3d3b38');
  },
  bandstand(g) {
    g.fillStyle = vertical(g, 0, H, '#e6dabe', '#cfc2a2');
    g.fillRect(0, 0, W, H);
    gravel(g, 0, 0, W, H, 800, 3000, ['rgb(170 155 125 / 0.5)', 'rgb(245 238 222 / 0.7)', 'rgb(150 135 105 / 0.4)']);
    lawn(g, '#9fd47e', '#86c86a', 0, 0, W, 136);
    g.fillStyle = '#e6dabe';
    for (let x = -10; x < W + 20; x += 24) {
      g.beginPath();
      g.arc(x, 140, 13, Math.PI, 0);
      g.fill();
    }
    const cx = W / 2;
    const cy = 296;
    // Stone base, steps on the near side, the wooden floor.
    shadow(g, cx + 8, cy + 10, 124, 112, 0.2);
    for (let s = 2; s >= 0; s--) round(g, cx - 34 - s * 6, cy + 104 + s * 9, 68 + s * 12, 14, 3, vertical(g, cy + 104 + s * 9, cy + 118 + s * 9, '#e2dace', '#b4aa9c'));
    polygon(g, cx, cy, 118, 8);
    g.fillStyle = vertical(g, cy - 118, cy + 118, '#e2dace', '#ada294');
    g.fill();
    polygon(g, cx, cy, 106, 8);
    g.fillStyle = vertical(g, cy - 106, cy + 106, '#d8a46c', '#b07a46');
    g.fill();
    // Floor boards, side by side, with their butt joints.
    g.save();
    polygon(g, cx, cy, 106, 8);
    g.clip();
    for (let y = cy - 106, i = 0; y < cy + 106; y += 11, i++) {
      round(g, cx - 110, y + 9.5, 220, 1.5, 0, 'rgb(110 70 35 / 0.35)');
      for (let x = cx - 110 + noise(i + 40) * 60; x < cx + 110; x += 70 + noise(i + 41) * 30) round(g, x, y, 1.2, 10, 0, 'rgb(110 70 35 / 0.3)');
      if (i % 3 === 1) round(g, cx - 110, y, 220, 9.5, 0, 'rgb(255 230 190 / 0.12)');
    }
    g.restore();
    // The railing between the iron columns, open where the steps are.
    const corner = (k: number) => {
      const a = Math.PI / 8 + (k / 8) * Math.PI * 2;
      return [cx + Math.cos(a) * 101, cy + Math.sin(a) * 101];
    };
    for (let k = 0; k < 8; k++) {
      if (k === 1) continue;
      const [x0, y0] = corner(k);
      const [x1, y1] = corner(k + 1);
      g.strokeStyle = '#2f5a48';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      for (let t = 0.1; t < 0.95; t += 0.1) disc(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.5, '#3f7a62');
    }
    for (let k = 0; k < 8; k++) {
      const [x, y] = corner(k);
      shadow(g, x + 2, y + 3, 6, 2.5);
      disc(g, x, y, 5.5, '#2f5a48');
      disc(g, x - 1.5, y - 1.5, 2, '#6aa890');
    }
    // The band's chairs and music stands, round the conductor.
    disc(g, cx, cy + 34, 12, vertical(g, cy + 22, cy + 46, '#c8403a', '#962a26'));
    for (let k = 0; k < 6; k++) {
      const a = Math.PI * (1.08 + (k / 5) * 0.84);
      const sx = cx + Math.cos(a) * 58;
      const sy = cy + 20 + Math.sin(a) * 52;
      shadow(g, sx + 2, sy + 4, 8, 3);
      round(g, sx - 7, sy - 6, 14, 12, 3, '#6a4428');
      round(g, sx - 6, sy - 5, 12, 4, 2, '#8a5e3a');
      const px = cx + Math.cos(a) * 38;
      const py = cy + 20 + Math.sin(a) * 34;
      g.save();
      g.translate(px, py);
      g.rotate(a + Math.PI / 2);
      round(g, -8, -3, 16, 6, 1, '#3d3a4a');
      round(g, -6.5, -2, 13, 3.5, 0.5, '#fffaf0');
      g.restore();
    }
    // A big drum and a brass horn left on the floor.
    shadow(g, cx + 54, cy + 60, 16, 5);
    disc(g, cx + 52, cy + 52, 15, '#e8322a');
    disc(g, cx + 52, cy + 52, 12, vertical(g, cy + 40, cy + 64, '#fffaf0', '#e6dcc8'));
    disc(g, cx + 52, cy + 52, 2, '#c8b8a0');
    // A tuba lying on its side: coiled tubing and a wide bell.
    const hx = cx - 58;
    const hy = cy + 56;
    shadow(g, hx + 4, hy + 10, 18, 5);
    g.strokeStyle = '#b8862a';
    g.lineWidth = 4.4;
    g.beginPath();
    g.ellipse(hx, hy, 11, 8, -0.3, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#ffd34f';
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(hx, hy, 11, 8, -0.3, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    g.strokeStyle = '#d9a52a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(hx + 8, hy - 4);
    g.quadraticCurveTo(hx + 16, hy - 10, hx + 22, hy - 6);
    g.stroke();
    const bell = g.createRadialGradient(hx + 24, hy - 8, 1, hx + 25, hy - 6, 10);
    bell.addColorStop(0, '#7a5214');
    bell.addColorStop(0.55, '#b8862a');
    bell.addColorStop(0.8, '#ffe27a');
    bell.addColorStop(1, '#d9a52a');
    disc(g, hx + 25, hy - 6, 9, bell);
    for (const k of [0, 1, 2]) disc(g, hx - 4 + k * 4, hy - 10 - k, 1.6, '#fff3a0');
    lamp(g, 34, 214);
    lamp(g, 326, 238);
    flowerBed(g, 40, 430, 6, ['#ff8fb8', '#ffffff', '#ffd23f']);
    flowerBed(g, 268, 432, 6, ['#b38df0', '#ffffff', '#ff8fb8']);
  },
  zen(g) {
    const sand = vertical(g, 0, H, '#eee8da', '#ddd4c0');
    g.fillStyle = sand;
    g.fillRect(0, 0, W, H);
    // Raked lines over the whole garden.
    const rake = (x0: number, x1: number, y: number) => {
      g.beginPath();
      g.moveTo(x0, y);
      for (let x = x0; x <= x1; x += 12) g.lineTo(x, y + Math.sin(x / 26 + y / 40) * 1.4);
      g.stroke();
    };
    for (let y = 100; y < H; y += 7) {
      g.strokeStyle = 'rgb(160 145 118 / 0.45)';
      g.lineWidth = 1.3;
      rake(0, W + 12, y);
      g.strokeStyle = 'rgb(255 255 255 / 0.55)';
      g.lineWidth = 1;
      rake(0, W + 12, y + 1.8);
    }
    // Rocks, each with raked rings around it.
    const rocks: [number, number, number, [number, number, number][]][] = [
      [236, 206, 54, [[226, 202, 22], [258, 216, 13]]],
      [86, 190, 40, [[86, 190, 16]]],
    ];
    for (const [rx, ry, zone, stones] of rocks) {
      disc(g, rx, ry, zone, sand);
      for (let r = zone - 4; r > 18; r -= 7) {
        g.strokeStyle = 'rgb(160 145 118 / 0.45)';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(rx, ry, r, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = 'rgb(255 255 255 / 0.55)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(rx, ry, r - 1.8, 0, Math.PI * 2);
        g.stroke();
      }
      for (const [sx, sy, sr] of stones) {
        shadow(g, sx + 4, sy + sr * 0.5, sr * 1.1, sr * 0.45, 0.25);
        g.fillStyle = vertical(g, sy - sr, sy + sr * 0.6, '#b8b4ac', '#76726c');
        g.beginPath();
        g.moveTo(sx - sr, sy + sr * 0.4);
        g.bezierCurveTo(sx - sr * 1.1, sy - sr * 0.6, sx - sr * 0.3, sy - sr * 1.1, sx + sr * 0.2, sy - sr * 0.9);
        g.bezierCurveTo(sx + sr * 1.1, sy - sr * 0.7, sx + sr * 1.1, sy + sr * 0.3, sx + sr * 0.6, sy + sr * 0.5);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgb(110 160 70 / 0.75)';
        g.beginPath();
        g.ellipse(sx - sr * 0.2, sy - sr * 0.65, sr * 0.45, sr * 0.22, -0.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    // A pond with koi, edged with round stones.
    const pond = () => {
      g.beginPath();
      g.moveTo(20, 380);
      g.bezierCurveTo(20, 320, 120, 316, 170, 334);
      g.bezierCurveTo(220, 350, 226, 420, 170, 438);
      g.bezierCurveTo(110, 456, 20, 440, 20, 380);
    };
    pond();
    g.fillStyle = '#8a8478';
    g.lineWidth = 12;
    g.strokeStyle = '#a8a294';
    g.stroke();
    const water = g.createRadialGradient(90, 360, 10, 120, 386, 120);
    water.addColorStop(0, '#9fd4d0');
    water.addColorStop(1, '#3f8a8c');
    g.fillStyle = water;
    g.fill();
    for (let k = 0; k < 22; k++) {
      const t = k / 22;
      const a = t * Math.PI * 2;
      disc(g, 122 + Math.cos(a) * 104, 386 + Math.sin(a) * 58, 5 + noise(k + 50) * 2.5, k % 2 ? '#bab4a8' : '#cfc9bd');
    }
    for (const [x, y, a, c] of [[64, 372, 0.3, '#ff8a3a'], [186, 392, 2.6, '#fffaf0'], [96, 412, -0.6, '#ff6a3a']] as [number, number, number, string][]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(0, 0, 9, 3.6, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(-14, -4);
      g.lineTo(-14, 4);
      g.fill();
      disc(g, 2, -1, 1.8, c === '#fffaf0' ? '#ff6a3a' : '#fffaf0');
      g.restore();
    }
    for (const [x, y, r] of [[46, 400, 9], [184, 360, 7], [58, 352, 6]] as [number, number, number][]) {
      g.fillStyle = '#5aa84a';
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, r, 0.4, Math.PI * 2 - 0.1);
      g.closePath();
      g.fill();
    }
    disc(g, 50, 397, 3, '#ffc4dd');
    // The red lacquered bridge across the pond, highest in the middle.
    shadow(g, 134, 392, 30, 66, 0.2);
    const deck = g.createLinearGradient(0, 320, 0, 460);
    deck.addColorStop(0, '#b8282a');
    deck.addColorStop(0.5, '#f04a3a');
    deck.addColorStop(1, '#a8202a');
    round(g, 114, 318, 40, 140, 6, deck);
    g.strokeStyle = 'rgb(110 20 20 / 0.4)';
    g.lineWidth = 1;
    for (let y = 326; y < 456; y += 8) {
      g.beginPath();
      g.moveTo(116, y);
      g.lineTo(152, y);
      g.stroke();
    }
    for (const x of [108, 154]) {
      round(g, x, 314, 7, 148, 3, vertical(g, 314, 462, '#c8302a', '#8a1a20'));
      for (let y = 318; y < 462; y += 24) {
        disc(g, x + 3.5, y, 4.4, '#2a1a1a');
        disc(g, x + 2.6, y - 1, 1.4, '#ffd34f');
      }
    }
    // Stepping stones from the bridge to the rocks.
    for (const [x, y] of [[148, 296], [170, 272], [184, 246], [178, 220], [190, 160], [172, 136]] as [number, number][]) {
      shadow(g, x + 2, y + 4, 13, 4.5);
      g.fillStyle = vertical(g, y - 7, y + 7, '#d8d2c6', '#a8a296');
      g.beginPath();
      g.ellipse(x, y, 12, 7.5, noise(x) - 0.5, 0, Math.PI * 2);
      g.fill();
    }
    // A moss mound with bamboo, and two stone lanterns.
    g.fillStyle = vertical(g, 280, 340, '#8fcf6e', '#4f8a3a');
    g.beginPath();
    g.ellipse(300, 318, 46, 24, 0, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 6; k++) {
      const bx = 280 + k * 8;
      const top = 248 + noise(k + 30) * 22;
      round(g, bx, top, 5, 316 - top, 2, vertical(g, top, 316, '#9ad86a', '#4f9a3a'));
      for (let y = top + 14; y < 312; y += 14) round(g, bx - 0.5, y, 6, 2, 1, '#3f7a2a');
      g.fillStyle = '#5aa84a';
      g.beginPath();
      g.ellipse(bx + 7, top + 4, 7, 2.2, -0.5, 0, Math.PI * 2);
      g.fill();
    }
    stoneLantern(g, 322, 432);
    stoneLantern(g, 36, 288);
  },
  carousel(g) {
    lawn(g, '#a3d67f', '#7fbf62');
    const cx = W / 2;
    // The paved round under the carousel.
    g.fillStyle = vertical(g, 260, 460, '#ece2d0', '#d2c6b0');
    g.beginPath();
    g.ellipse(cx, 350, 172, 92, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgb(160 140 110 / 0.45)';
    g.lineWidth = 1.2;
    for (const k of [0.62, 0.82]) {
      g.beginPath();
      g.ellipse(cx, 350, 172 * k, 92 * k, 0, 0, Math.PI * 2);
      g.stroke();
    }
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 172 * 0.62, 350 + Math.sin(a) * 92 * 0.62);
      g.lineTo(cx + Math.cos(a) * 172, 350 + Math.sin(a) * 92);
      g.stroke();
    }
    // The turning platform: its painted rim, then its floor.
    const py = 352;
    shadow(g, cx + 8, py + 26, 134, 30, 0.25);
    g.fillStyle = vertical(g, py, py + 48, '#c83a4a', '#8a2234');
    g.beginPath();
    g.ellipse(cx, py + 14, 128, 34, 0, 0, Math.PI);
    g.lineTo(cx - 128, py);
    g.ellipse(cx, py, 128, 34, 0, Math.PI, 0, true);
    g.fill();
    for (let k = 1; k < 16; k++) {
      const a = (k / 16) * Math.PI;
      disc(g, cx + Math.cos(a) * 128, py + 8 + Math.sin(a) * 34, 2, '#ffd34f');
    }
    g.fillStyle = vertical(g, py - 34, py + 34, '#e8c08a', '#c08a52');
    g.beginPath();
    g.ellipse(cx, py, 128, 34, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgb(120 75 35 / 0.3)';
    g.lineWidth = 1;
    for (const k of [0.4, 0.7]) {
      g.beginPath();
      g.ellipse(cx, py, 128 * k, 34 * k, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // Poles with their horses, the far ones first.
    const coats = ['#fffaf0', '#f2d2a8', '#fffaf0', '#c8a888', '#fffaf0', '#f4e0ee', '#fffaf0', '#d8c0a0'];
    const saddles = ['#e8322a', '#5ab4e8', '#8e5ad8', '#3fbf5a', '#ff7fae', '#ffb04a', '#e8322a', '#5ab4e8'];
    const poles = Array.from({ length: 8 }, (_, k) => Math.PI / 8 + (k / 8) * Math.PI * 2).sort((a, b) => Math.sin(a) - Math.sin(b));
    const pole = (a: number, k: number) => {
      const x = cx + Math.cos(a) * 104;
      const base = py + Math.sin(a) * 27;
      const top = 230 + Math.sin(a) * 22;
      const near = (Math.sin(a) + 1) / 2;
      g.fillStyle = vertical(g, top, base, '#ffe27a', '#b8862a');
      g.fillRect(x - 1.6, top, 3.2, base - top);
      const s = 1.35 + near * 0.5;
      const hy = top + (base - top) * (0.52 + Math.sin(k * 2.1) * 0.12);
      shadow(g, x + 3, base, 12 * s, 3 * s, 0.18);
      carouselHorse(g, x, hy, s, Math.sin(a) > 0 ? -1 : 1, coats[k], saddles[k]);
      g.fillStyle = vertical(g, top, base, '#ffe27a', '#b8862a');
      g.fillRect(x - 1.6, hy - 9 * s, 3.2, 14 * s);
    };
    poles.forEach((a, k) => {
      if (Math.sin(a) < 0) pole(a, k);
    });
    // The mirrored column in the middle.
    round(g, cx - 20, 226, 40, py - 226, 6, vertical(g, 226, py, '#e04a5a', '#a82a3e'));
    for (const [x, w] of [[-14, 10], [4, 10]] as [number, number][]) round(g, cx + x, 244, w, py - 270, 3, vertical(g, 244, py - 26, '#e6f4ff', '#a8c8e0'));
    round(g, cx - 20, 236, 40, 5, 2, '#ffd34f');
    poles.forEach((a, k) => {
      if (Math.sin(a) >= 0) pole(a, k);
    });
    // The striped roof, its scalloped edge and the flag on top.
    const ry = 228;
    const apex = 138;
    const wedges = 16;
    const order = Array.from({ length: wedges }, (_, k) => k).sort((p, q) => Math.sin(((p + 0.5) / wedges) * Math.PI * 2) - Math.sin(((q + 0.5) / wedges) * Math.PI * 2));
    for (const k of order) {
      const a0 = (k / wedges) * Math.PI * 2;
      const a1 = ((k + 1) / wedges) * Math.PI * 2;
      const lit = 1.08 - Math.cos((a0 + a1) / 2) * 0.12;
      g.fillStyle = shade(k % 2 ? '#fff2dc' : '#e83a46', lit);
      g.beginPath();
      g.moveTo(cx, apex);
      g.lineTo(cx + Math.cos(a0) * 140, ry + Math.sin(a0) * 32);
      g.ellipse(cx, ry, 140, 32, 0, a0, a1);
      g.closePath();
      g.fill();
    }
    for (let k = 0; k < 14; k++) {
      const a = ((k + 0.5) / 14) * Math.PI;
      const x = cx + Math.cos(a) * 140;
      const y = ry + Math.sin(a) * 32;
      g.fillStyle = k % 2 ? '#fff2dc' : '#e83a46';
      g.beginPath();
      g.arc(x, y, 10.5, 0, Math.PI);
      g.fill();
      disc(g, x, y + 5, 1.8, '#ffd34f');
    }
    g.strokeStyle = '#d9a52a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(cx, ry, 140, 32, 0, 0, Math.PI);
    g.stroke();
    g.strokeStyle = '#8a6a2a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(cx, apex);
    g.lineTo(cx, apex - 30);
    g.stroke();
    g.fillStyle = '#5ab4e8';
    g.beginPath();
    g.moveTo(cx, apex - 30);
    g.quadraticCurveTo(cx + 12, apex - 30, cx + 20, apex - 24);
    g.quadraticCurveTo(cx + 10, apex - 22, cx, apex - 19);
    g.fill();
    disc(g, cx, apex - 1, 6, vertical(g, apex - 7, apex + 5, '#fff3a0', '#d9a52a'));
    // Candy floss and balloons by the lawn.
    shadow(g, 104, 460, 30, 6);
    round(g, 78, 428, 52, 30, 5, vertical(g, 428, 458, '#7fc4e8', '#4f94b8'));
    round(g, 78, 428, 52, 7, 3, '#ffffff');
    for (const x of [86, 122]) disc(g, x, 458, 5, '#3d3a4a');
    g.strokeStyle = 'rgb(80 70 60 / 0.7)';
    g.lineWidth = 0.8;
    const balloons: [number, number, string][] = [[90, 396, '#ff7fae'], [106, 388, '#ffd23f'], [120, 400, '#5ab4e8'], [100, 408, '#8e5ad8']];
    for (const [x, y] of balloons) {
      g.beginPath();
      g.moveTo(106, 428);
      g.quadraticCurveTo(x + 2, y + 20, x, y + 9);
      g.stroke();
    }
    for (const [x, y, c] of balloons) {
      const b = g.createRadialGradient(x - 2.5, y - 3, 1, x, y, 9);
      b.addColorStop(0, shade(c, 1.35));
      b.addColorStop(1, shade(c, 0.85));
      g.fillStyle = b;
      g.beginPath();
      g.ellipse(x, y, 7, 8.5, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (const [x, c] of [[136, '#ffc4dd'], [146, '#cfe8ff']] as [number, string][]) {
      round(g, x - 0.8, 418, 1.6, 12, 0.8, '#fffaf0');
      disc(g, x, 414, 6, c);
      disc(g, x - 2, 412, 2.5, 'rgb(255 255 255 / 0.7)');
    }
    lamp(g, 26, 300);
    flowerBed(g, 226, 436, 7, ['#ff8fb8', '#ffd23f', '#ffffff']);
  },
};
