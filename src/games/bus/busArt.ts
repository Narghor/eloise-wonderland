// -----------------------------------------------
// BUS BAZAR: DRAWINGS
// -----------------------------------------------
// The crowd and the road are drawn on a canvas; the buses waiting below are inline SVG.

const OUTLINE = '#3b2a3f';
const GLASS = '#bfe8ff';
const GLASS_DARK = '#2c4a78';

// -----------------------------------------------
// BUS SKINS: won by finishing levels, the colour stays the passengers'
// -----------------------------------------------

export type BusSkin = 'classic' | 'stripes' | 'flowers' | 'cat' | 'stars' | 'crown';

export const BUS_SKINS: readonly { id: BusSkin; name: string; unlock: number }[] = [
  { id: 'classic', name: 'Classique', unlock: 0 },
  { id: 'stripes', name: 'Rayé', unlock: 3 },
  { id: 'flowers', name: 'Fleuri', unlock: 6 },
  { id: 'cat', name: 'Chat', unlock: 10 },
  { id: 'stars', name: 'Étoilé', unlock: 15 },
  { id: 'crown', name: 'Royal', unlock: 25 },
];

export function isBusSkin(value: unknown): value is BusSkin {
  return BUS_SKINS.some((skin) => skin.id === value);
}

const GOLD = '#ffc928';
const PETAL = '#ff8fc7';

function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(hex: string, other: string, amount: number): string {
  const a = rgb(hex);
  const b = rgb(other);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

export function shade(hex: string, amount: number): string {
  return mix(hex, '#000000', amount);
}

export function tint(hex: string, amount: number): string {
  return mix(hex, '#ffffff', amount);
}

/** Pale colours (white crowd, yellow) need dark writing. */
export function isLight(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/** A white bus would vanish on the light road: its body gets a soft grey-blue instead. */
function bodyOf(color: string): string {
  return color.toLowerCase() === '#ffffff' ? '#eef1ff' : color;
}

/** One person of the crowd seen from above: a shiny ball, drawn once per colour and reused. */
export function personSprite(color: string, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.max(2, Math.ceil(size));
  const ctx = canvas.getContext('2d')!;
  const r = size / 2;
  const light = isLight(color);
  // A soft shadow under the ball, then the ball a touch higher.
  ctx.fillStyle = 'rgb(50 25 80 / 0.2)';
  ctx.beginPath();
  ctx.ellipse(r, r * 1.5, r * 0.72, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  const cy = r * 0.94;
  const body = ctx.createRadialGradient(r * 0.7, cy * 0.6, r * 0.1, r, cy, r);
  body.addColorStop(0, tint(color, 0.4));
  body.addColorStop(0.55, color);
  body.addColorStop(1, shade(color, light ? 0.22 : 0.32));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(r, cy, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  if (light) {
    ctx.strokeStyle = 'rgb(60 40 90 / 0.25)';
    ctx.lineWidth = Math.max(0.6, size * 0.05);
    ctx.stroke();
  }
  if (size >= 6) {
    ctx.fillStyle = 'rgb(255 255 255 / 0.8)';
    ctx.beginPath();
    ctx.ellipse(r * 0.68, cy * 0.55, r * 0.26, r * 0.17, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/**
 * A bus seen from above on the road, nose along `angle`: roof, windscreen, mirrors. `label` (the
 * seats left, or a tick when full) is written upright on the roof.
 */
export function drawRoadBus(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string,
  label: string,
  scale = 1,
  alpha = 1,
  skin: BusSkin = 'classic',
): void {
  const body = bodyOf(color);
  const front = length / 2;
  const back = -length / 2;
  const line = Math.max(1.2, width * 0.1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.rotate(angle);
  // Shadow.
  ctx.fillStyle = 'rgb(40 20 60 / 0.22)';
  roundRect(ctx, back + 1.5, -width / 2 + 2.5, length, width, width * 0.3);
  ctx.fill();
  // Mirrors, then the body.
  ctx.fillStyle = OUTLINE;
  for (const side of [-1, 1]) {
    roundRect(ctx, front - length * 0.13, side > 0 ? width / 2 - 0.5 : -width / 2 - width * 0.16 + 0.5, length * 0.05, width * 0.16, 1);
    ctx.fill();
  }
  ctx.fillStyle = body;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = line;
  roundRect(ctx, back, -width / 2, length, width, width * 0.3);
  ctx.fill();
  ctx.stroke();
  // Roof, lighter, with a rim of side windows.
  ctx.fillStyle = GLASS;
  roundRect(ctx, back + length * 0.07, -width / 2 + line * 0.9, length * 0.72, width - line * 1.8, width * 0.18);
  ctx.fill();
  ctx.fillStyle = tint(body, 0.4);
  roundRect(ctx, back + length * 0.08, -width / 2 + width * 0.2, length * 0.7, width * 0.6, width * 0.15);
  ctx.fill();
  // Windscreen at the nose, rear window at the back.
  ctx.fillStyle = GLASS_DARK;
  roundRect(ctx, front - length * 0.17, -width / 2 + line, length * 0.13, width - 2 * line, width * 0.18);
  ctx.fill();
  ctx.fillStyle = 'rgb(255 255 255 / 0.5)';
  roundRect(ctx, front - length * 0.15, -width / 2 + line * 1.5, length * 0.04, width * 0.35, 1);
  ctx.fill();
  ctx.fillStyle = GLASS_DARK;
  roundRect(ctx, back + line * 0.8, -width * 0.3, length * 0.04, width * 0.6, 1);
  ctx.fill();
  // Headlights.
  ctx.fillStyle = '#fff3a6';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(front - line * 0.6, side * width * 0.32, Math.max(1, width * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }
  roofDecor(ctx, skin, length, width);
  ctx.restore();
  // The number stays upright to be read.
  const light = isLight(body);
  ctx.font = `800 ${Math.max(10, Math.round(width * 0.62))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = light ? '#ffffff' : shade(body, 0.55);
  ctx.strokeText(label, 0, 1);
  ctx.fillStyle = light ? OUTLINE : '#ffffff';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

/** The skin seen from above, nose to the right; the middle stays free for the number. */
function roofDecor(ctx: CanvasRenderingContext2D, skin: BusSkin, length: number, width: number): void {
  const back = -length / 2;
  const small = Math.max(1.6, width * 0.13);
  switch (skin) {
    case 'stripes':
      ctx.fillStyle = '#ffffff';
      for (const y of [-width * 0.24, width * 0.24 - 1.6]) {
        roundRect(ctx, back + length * 0.08, y, length * 0.7, 1.6, 0.8);
        ctx.fill();
      }
      return;
    case 'flowers':
      for (const y of [-width * 0.2, width * 0.2]) flower(ctx, back + length * 0.16, y, small);
      return;
    case 'cat':
      // Ears near the nose, a tail at the back.
      ctx.fillStyle = OUTLINE;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(length / 2 - length * 0.3, (side * width) / 2);
        ctx.lineTo(length / 2 - length * 0.24, side * (width / 2 + width * 0.3));
        ctx.lineTo(length / 2 - length * 0.18, (side * width) / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = Math.max(1.5, width * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(back, 0);
      ctx.quadraticCurveTo(back - width * 0.45, -width * 0.1, back - width * 0.35, -width * 0.45);
      ctx.stroke();
      return;
    case 'stars':
      for (const y of [-width * 0.2, width * 0.2]) star(ctx, back + length * 0.16, y, small * 1.3);
      return;
    case 'crown': {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.5;
      roundRect(ctx, back + 2.5, -width / 2 + 2.5, length - 5, width - 5, width * 0.28);
      ctx.stroke();
      // A little crown on the back of the roof, its points to the back.
      const x = back + length * 0.1;
      const h = width * 0.34;
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + h, -h);
      ctx.lineTo(x, -h * 1.1);
      ctx.lineTo(x + h * 0.45, -h * 0.4);
      ctx.lineTo(x - h * 0.15, 0);
      ctx.lineTo(x + h * 0.45, h * 0.4);
      ctx.lineTo(x, h * 1.1);
      ctx.lineTo(x + h, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }
    default:
      return;
  }
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = PETAL;
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Star points for an SVG polygon. */
function starPoints(x: number, y: number, r: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? r : r * 0.45;
    return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`;
  }).join(' ');
}

function svgFlower(x: number, y: number, r: number): string {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 5;
    return `<circle cx="${(x + Math.cos(a) * r * 0.7).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.7).toFixed(1)}" r="${(r * 0.55).toFixed(1)}" fill="${PETAL}"/>`;
  }).join('');
  return `${petals}<circle cx="${x}" cy="${y}" r="${(r * 0.45).toFixed(1)}" fill="${GOLD}"/>`;
}

/** The skin seen from the side, over the bus of depotBusSvg (viewBox 100 x 74, nose to the right). */
function sideDecor(skin: BusSkin, body: string): string {
  switch (skin) {
    case 'stripes':
      return `<rect x="5" y="32" width="90" height="3.5" fill="#ffffff"/><rect x="5" y="49" width="90" height="2.5" fill="#ffffff"/>`;
    case 'flowers':
      // On the roof, clear of the number.
      return [18, 40, 62].map((x) => svgFlower(x, 5, 4.5)).join('');
    case 'cat':
      return `<polygon points="56,8 61,-4 68,8" fill="${body}" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="72,8 78,-4 84,8" fill="${body}" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="59,7 61,1 65,7" fill="${PETAL}"/><polygon points="75,7 78,1 81,7" fill="${PETAL}"/>
        <path d="M4 30 q-7 -2 -4 -14" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        <path d="M88 44 h9 M88 48 h9" stroke="${OUTLINE}" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'stars':
      return [18, 40, 62].map((x) => `<polygon points="${starPoints(x, 5, 5.5)}" fill="${GOLD}" stroke="${OUTLINE}" stroke-width="1"/>`).join('');
    case 'crown':
      return `<polygon points="36,8 36,-3 42,2 48,-5 54,2 60,-3 60,8" fill="${GOLD}" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="5" y="51" width="90" height="2.5" fill="${GOLD}"/>`;
    default:
      return '';
  }
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A waiting bus seen from the side, nose to the right: windows, door, wheels, the seats painted big on its side (a "?" for a mystery bus). */
export function depotBusSvg(color: string, seats: number, skin: BusSkin = 'classic', hidden = false): string {
  // A mystery bus: grey-lilac, a question mark for its seats; its colour shows at the front.
  const body = hidden ? '#b3a9cf' : bodyOf(color);
  const light = isLight(body);
  const dark = shade(body, 0.35);
  const text = light ? OUTLINE : '#ffffff';
  const label = hidden ? '?' : String(seats);
  const font = label.length >= 3 ? 19 : 23;
  const windows = [8, 24, 40].map((x) => `<rect x="${x}" y="13" width="13" height="15" rx="3" fill="${GLASS}"/><path d="M${x + 3} 16 l4 0" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`).join('');
  const wheel = (cx: number) =>
    `<circle cx="${cx}" cy="58" r="10" fill="${OUTLINE}"/><circle cx="${cx}" cy="58" r="4.5" fill="#d9d4e8"/><circle cx="${cx}" cy="58" r="1.6" fill="${OUTLINE}"/>`;
  return `<svg class="bus-depot-svg" viewBox="-4 -6 108 80" aria-hidden="true">
    <ellipse cx="50" cy="68" rx="46" ry="4" fill="rgb(40 20 60 / 0.2)"/>
    <path d="M4 14 Q4 6 12 6 H84 Q90 6 93 12 L96 22 Q97 25 97 30 V52 Q97 56 93 56 H7 Q4 56 4 52 Z" fill="${body}" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M6 14 Q6 8 12 8 H84 Q89 8 91 12 L92 14 Z" fill="${tint(body, 0.45)}"/>
    ${windows}
    <rect x="57" y="13" width="13" height="38" rx="3" fill="${GLASS}" stroke="${dark}" stroke-width="1.5"/>
    <path d="M63.5 14 V50" stroke="${dark}" stroke-width="1.5"/>
    <path d="M75 13 H88 Q90 13 91 15 L94 25 Q94.5 28 92 28 H75 Z" fill="${GLASS}"/>
    <path d="M78 16 l4 0" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <rect x="4" y="50" width="93" height="6" rx="2" fill="${dark}"/>
    <rect x="91" y="38" width="6" height="7" rx="2" fill="#fff3a6" stroke="${OUTLINE}" stroke-width="1"/>
    <rect x="4" y="38" width="4" height="7" rx="1.5" fill="#ff5a5a"/>
    ${sideDecor(skin, body)}
    ${wheel(22)}${wheel(78)}
    <text x="30" y="${41 + font * 0.36}" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="${font}" fill="${text}" stroke="${light ? '#ffffff' : dark}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${label}</text>
  </svg>`;
}

/** The home tile and menu icon: a red bus and a little crowd above it. */
export function busIcon(): string {
  const people = ['#ffd23f', '#3f86f2', '#ff72b6', '#3fb35c', '#9a5ce6'];
  const heads = people.map((color, i) => `<circle cx="${14 + i * 13}" cy="12" r="6" fill="${color}" stroke="${OUTLINE}" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${heads}
    <g transform="translate(1 26) scale(0.72)">${depotBusSvg('#ef4b55', 24).replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
}
