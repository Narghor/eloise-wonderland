// -----------------------------------------------
// LES CANETONS PRESSÉS: ART
// -----------------------------------------------
// Ducks are seen from above, facing +x in their own frame: the beak shows where a family is going.

const OUTLINE = '#4a3550';

/** Ribbon colours: the mother's bow, the family's path on the grass and the arrow in front. */
export const RIBBONS = ['#ff7eb0', '#5eb8ff', '#a77bff', '#ff9f43', '#3ccf9a', '#ff6b6b', '#e9c21c', '#7f8cff', '#f06fd8', '#38c6d9'] as const;

export interface DuckLook {
  mother: boolean;
  ribbon: string;
  /** 0 on the grass, 1 swimming. */
  swim: number;
  /** Side-to-side sway while walking, in radians. */
  sway: number;
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rotation = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
}

/** One duck centred on (x, y), `cell` pixels per cell. */
export function drawDuck(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, cell: number, look: DuckLook): void {
  const k = cell * (look.mother ? 0.44 : 0.34);
  const body = look.mother ? '#fffaf0' : '#ffd84a';
  const wing = look.mother ? '#efe3cf' : '#f5c12e';
  const line = Math.max(1, cell * 0.035);
  ctx.save();
  ctx.translate(x, y);
  if (look.swim > 0) {
    // A ring of water around a swimming duck.
    ctx.globalAlpha = 0.55 * look.swim;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = line * 1.4;
    ellipse(ctx, 0, 0, k * 1.15, k * 0.95, angle);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(40, 70, 20, 0.18)';
    ellipse(ctx, k * 0.08, k * 0.18, k * 0.95, k * 0.72, angle);
    ctx.fill();
  }
  ctx.rotate(angle + look.sway);
  ctx.lineWidth = line;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';

  // Tail.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-k * 1.0, 0);
  ctx.lineTo(-k * 0.55, -k * 0.3);
  ctx.lineTo(-k * 0.55, k * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Body.
  ellipse(ctx, -k * 0.12, 0, k * 0.78, k * 0.62);
  ctx.fill();
  ctx.stroke();
  // Wings, folded on the sides.
  ctx.fillStyle = wing;
  for (const side of [-1, 1]) {
    ellipse(ctx, -k * 0.22, side * k * 0.4, k * 0.46, k * 0.17, side * -0.22);
    ctx.fill();
  }
  // Head.
  ctx.fillStyle = body;
  ellipse(ctx, k * 0.5, 0, k * 0.42, k * 0.4);
  ctx.fill();
  ctx.stroke();
  // Beak.
  ctx.fillStyle = '#ff9a1f';
  ellipse(ctx, k * 0.95, 0, k * 0.22, k * 0.15);
  ctx.fill();
  ctx.stroke();
  // Eyes, with a shine.
  for (const side of [-1, 1]) {
    ctx.fillStyle = OUTLINE;
    ellipse(ctx, k * 0.64, side * k * 0.22, k * 0.08, k * 0.08);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, k * 0.67, side * k * 0.2, k * 0.03, k * 0.03);
    ctx.fill();
  }
  if (look.mother) {
    // A bow on her head, in the family's colour.
    ctx.fillStyle = look.ribbon;
    ctx.beginPath();
    ctx.moveTo(k * 0.32, 0);
    ctx.lineTo(k * 0.12, -k * 0.3);
    ctx.lineTo(k * 0.04, -k * 0.06);
    ctx.lineTo(k * 0.04, k * 0.06);
    ctx.lineTo(k * 0.12, k * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, k * 0.3, 0, k * 0.09, k * 0.09);
    ctx.fill();
    ctx.stroke();
  } else {
    // A tuft of fluff.
    ctx.strokeStyle = '#e0a800';
    ctx.lineWidth = line * 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k * 0.36, 0);
    ctx.lineTo(k * 0.2, -k * 0.1);
    ctx.moveTo(k * 0.36, 0);
    ctx.lineTo(k * 0.2, k * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

/** The little arrow on the grass in front of a mother. */
export function drawChevron(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, cell: number, color: string): void {
  const k = cell * 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-k, -k * 1.2);
  ctx.lineTo(k * 0.4, 0);
  ctx.lineTo(-k, k * 1.2);
  ctx.stroke();
  ctx.restore();
}

/** A small flower for an empty cell; `seed` picks its colour and turn. */
export function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, seed: number): void {
  const colors = ['#ffffff', '#ffd1e8', '#fff0a6', '#d8c8ff'];
  const r = cell * 0.09;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(seed * 1.3);
  ctx.fillStyle = colors[seed % colors.length];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ellipse(ctx, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r, r);
    ctx.fill();
  }
  ctx.fillStyle = '#ffb627';
  ellipse(ctx, 0, 0, r * 0.8, r * 0.8);
  ctx.fill();
  ctx.restore();
}

/** A lily pad floating on the pond. */
export function drawLilyPad(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, flower: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = '#5fbf6a';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, 0.35, Math.PI * 2 - 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4aa356';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.7, -r * 0.3);
  ctx.moveTo(0, 0);
  ctx.lineTo(-r * 0.6, r * 0.4);
  ctx.stroke();
  if (flower) {
    ctx.fillStyle = '#ffc2dc';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.22, r * 0.12, a);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe066';
    ellipse(ctx, 0, 0, r * 0.14, r * 0.14);
    ctx.fill();
  }
  ctx.restore();
}

/** The family on the menu card and the home tile. */
export function duckIcon(): string {
  const duck = (x: number, y: number, s: number, mother: boolean) => {
    const body = mother ? '#fffaf0' : '#ffd84a';
    return `<g transform="translate(${x} ${y}) scale(${s})">
<path d="M-15 4 C-15 -8 -4 -12 6 -10 C14 -8 16 2 14 8 C12 14 4 16 -4 16 C-12 16 -15 12 -15 4 Z" fill="${body}" stroke="${OUTLINE}" stroke-width="2"/>
<path d="M-17 2 L-24 -4 L-20 8 Z" fill="${body}" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="8" cy="-12" r="8" fill="${body}" stroke="${OUTLINE}" stroke-width="2"/>
<path d="M15 -12 q7 1 8 4 q-5 2 -9 0 z" fill="#ff9a1f" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
<circle cx="10" cy="-13" r="1.6" fill="${OUTLINE}"/>
<ellipse cx="-3" cy="4" rx="7" ry="4" fill="${mother ? '#efe3cf' : '#f5c12e'}"/>
${mother ? '<path d="M4 -19 l-6 -4 l1 7 z M4 -19 l6 -5 l-1 7 z" fill="#ff7eb0" stroke="#4a3550" stroke-width="1.4" stroke-linejoin="round"/><circle cx="4" cy="-19" r="2" fill="#ff7eb0" stroke="#4a3550" stroke-width="1.2"/>' : ''}
</g>`;
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
<ellipse cx="50" cy="82" rx="46" ry="10" fill="#7fd3f5"/>
${duck(17, 66, 0.6, false)}${duck(38, 66, 0.6, false)}${duck(68, 60, 1, true)}
</svg>`;
}
