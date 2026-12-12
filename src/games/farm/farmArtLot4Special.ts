import { mulberry32 } from '../../random';
import type { Lot4ShowpieceId, Lot4TreasureId } from './data/types';
import { C, IRON, IRON_LIGHT, OUTLINE, ROOF_RED, ROSE, ROSE_DARK, ROSE_LIGHT, SPARKLE, WATER_MIST, sprite, twinkle } from './farmPaint';
import type { DecorAnimation, Painter, Sprite, Tones, View } from './farmPaint';
import type { Glow } from './farmArtDecor';
import type { DecorRecipe, Put } from './farmArtStyles';

// -----------------------------------------------
// LEVELS 31 TO 50: THE SHOWPIECES AND THE PARCELS' NEW TREASURES (docs/ferme.md 30)
// -----------------------------------------------
// Same recipe as the other decorations (docs/ferme.md 16, step 3): one light from the top left, three or four tones per
// material, the dark outline added by `sprite`. A drawing stands on the bottom row of its footprint and may rise above
// it; its width stays within the footprint (footprint × 16 - 2, the margin taking the rest).
// The jewels move a little (LOT4_SPECIAL_ANIMATIONS): each drawing takes the frame and moves only what lives.

export type Lot4Special = Lot4ShowpieceId | Lot4TreasureId;

const SPECIAL = new Set<string>([
  'hotAirBalloon', 'ferrisWheel', 'fairyCastle', 'fairyTree',
  'mushroomHouse', 'hedgehogs', 'owlStump', 'rockingHorse', 'teddyPicnic', 'fairyRing', 'rainbowFountain',
] satisfies Lot4Special[]);

export function isLot4Special(id: string): id is Lot4Special {
  return SPECIAL.has(id);
}

/** Seen the same from every side: one drawing for both views (mirrored when turned the other way). */
export const LOT4_SPECIAL_SYMMETRIC: ReadonlySet<Lot4Special> = new Set<Lot4Special>([
  'hotAirBalloon', 'ferrisWheel', 'fairyCastle', 'fairyTree',
  'mushroomHouse', 'hedgehogs', 'owlStump', 'rockingHorse', 'fairyRing', 'rainbowFountain',
]);

/** Tall pieces standing on their base row whichever way they are turned, like the golden fountain. */
export const LOT4_SPECIAL_TURNS_IN_PLACE: ReadonlySet<Lot4Special> = new Set<Lot4Special>(['rainbowFountain']);

/** The pieces that move, and how (DecorAnimation): lot4Special(id, view, frame) draws each frame. */
export const LOT4_SPECIAL_ANIMATIONS: Partial<Record<Lot4Special, DecorAnimation>> = {
  // The balloon bobs a pixel on its tethers, the burner's flame flickers.
  hotAirBalloon: { frames: 8, ms: 180 },
  // The wheel turns (an eighth of a turn, the cabins all alike), the cabins hanging upright.
  ferrisWheel: { frames: 8, ms: 240 },
  // The pennants wave, the tower window's candle flickers.
  fairyCastle: { frames: 4, ms: 300 },
  // Fireflies drift, the lanterns breathe, the crown's edge stirs in the wind.
  fairyTree: { frames: 4, ms: 320 },
  // The owl blinks now and then.
  owlStump: { frames: 8, ms: 400 },
  // The horse rocks forward and back.
  rockingHorse: { frames: 4, ms: 280 },
  // The ring's magic breathes: motes rise, the caps' spots glow and fade.
  fairyRing: { frames: 4, ms: 300 },
  // The water runs: drops fall from the bowl, the jet bubbles, the basin shimmers.
  rainbowFountain: { frames: 6, ms: 140 },
};

export function lot4Special(id: Lot4Special, view: View, frame = 0): Sprite {
  switch (id) {
    case 'hotAirBalloon': return hotAirBalloon(frame);
    case 'ferrisWheel': return ferrisWheel(frame);
    case 'fairyCastle': return fairyCastle(frame);
    case 'fairyTree': return fairyTree(frame);
    case 'mushroomHouse': return mushroomHouse();
    case 'hedgehogs': return hedgehogs();
    case 'owlStump': return owlStump(frame);
    case 'rockingHorse': return rockingHorse(frame);
    case 'teddyPicnic': return view === 'face' ? teddyPicnicFace() : teddyPicnicProfile();
    case 'fairyRing': return fairyRing(frame);
    case 'rainbowFountain': return rainbowFountain(frame);
  }
}

/** Where they glow at night: a point of the drawing as drawn (margin included, not mirrored) and its reach. */
export function lot4SpecialGlows(id: Lot4Special, _view: View): Glow[] {
  switch (id) {
    case 'hotAirBalloon': return [{ x: 24, y: 46, r: 12 }];
    case 'ferrisWheel': return WHEEL_BULBS.map(([x, y]) => ({ x: x + 1, y: y + 1, r: 8 }));
    case 'fairyCastle': return CASTLE_WINDOWS.map(([x, y, w, h]) => ({ x: x + 1 + (w >> 1), y: y + 1 + (h >> 1), r: 12 }));
    case 'fairyTree': return [
      ...TREE_WINDOWS.map(([x, y]) => ({ x: x + 1, y: y + 1, r: 12 })),
      { x: TREE_LANTERN[0] + 1, y: TREE_LANTERN[1] + 1, r: 12 },
      ...TREE_LIGHTS.map(([x, y, tint]) => ({ x: x + 1, y: y + 1, r: 8, tint })),
    ];
    case 'mushroomHouse': return [{ x: 5, y: 15, r: 10 }];
    case 'fairyRing': return [{ x: 16, y: 15, r: 20, tint: '210, 170, 255' }];
    case 'rainbowFountain': return [{ x: 17, y: 9, r: 18, tint: '255, 200, 240' }];
    default: return [];
  }
}

// -----------------------------------------------
// SHARED PIECES
// -----------------------------------------------

type Three = readonly [string, string, string];

const PINK: Three = ['#ffd6e4', '#ff9ec4', '#e8789e'];
const YELLOW: Three = ['#fff6c0', '#ffd84a', '#e0ae2a'];
const MINT: Three = ['#d4f5e6', '#8fd6b8', '#5fae8a'];
const LILAC: Three = ['#efe4ff', '#c9a8f0', '#9d7fd0'];
const SKY: Three = ['#e0f0ff', '#9cc8ef', '#6a98cc'];
const CREAM: Three = ['#ffffff', '#fff6e0', '#e6d6b8'];
const ROPE = '#c9a477';
const ROPE_DARK = '#a8845a';
/** Pastel rainbow, red to violet: light, base, dark. */
const RAINBOW: readonly Three[] = [
  ['#ffc2c2', '#f27a7a', '#cf5656'], ['#ffd9b0', '#f7a95a', '#d9853a'], ['#fff3b0', '#ffd84a', '#e0b02a'],
  ['#d4f2bf', '#86c95e', '#5fa543'], ['#c6dcfa', '#79a3dc', '#5a80bb'], ['#e3d3f7', '#b394e0', '#8f6ec2'],
];

// Four tones per material for the big rounded pieces: light, base, shade, deep.
const PINK4: Tones = ['#ffe6f0', '#ffb8d2', '#f28cb2', '#d46a92'];
const PEACH4: Tones = ['#fff0e0', '#ffcca2', '#f5a672', '#da8654'];
const YELLOW4: Tones = ['#fffbd8', '#ffe784', '#f6c94c', '#d9a630'];
const MINT4: Tones = ['#e4faef', '#aae7cd', '#78caa7', '#549f81'];
const SKY4: Tones = ['#eaf5ff', '#b5d7f6', '#86b4e4', '#6190c6'];
const LILAC4: Tones = ['#f5edff', '#d8c1f6', '#b59ae4', '#8e74c6'];
const CREAM4: Tones = ['#ffffff', '#fff6e2', '#efdcc0', '#d6bf9c'];
const GOLD4: Tones = [C.goldLight, C.gold, C.goldDark, '#b07d22'];
const LEAF4: Tones = [C.leafPale, C.leafLight, C.leaf, C.leafDark];
const RED_CAP: Tones = ['#ff9aa8', '#ef5a6e', '#cf3d52', '#a72c3e'];

/** How much a point of a round surface faces the light from the top left: about -0.6 (away) to 1 (towards it). */
function lit(nx: number, ny: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return -0.55 * nx - 0.5 * ny + 0.67 * nz;
}

/** The tone of a lit value: 0 light, 1 base, 2 shade, 3 deep. */
function rank(l: number): 0 | 1 | 2 | 3 {
  return l > 0.84 ? 0 : l > 0.42 ? 1 : l > 0.02 ? 2 : 3;
}

/** One tone darker, at most the deepest. */
const deeper = (r: number, by = 1): 0 | 1 | 2 | 3 => Math.min(3, r + by) as 0 | 1 | 2 | 3;

/** A round surface (ball, dome) filled pixel by pixel with its four tones, lit from the top left. */
function ball(P: Painter, cx: number, cy: number, rx: number, ry: number, t: Tones, clipBottom = Infinity): void {
  for (let y = Math.ceil(cy - ry - 0.45); y <= Math.floor(cy + ry + 0.45); y++) {
    if (y > clipBottom) break;
    for (let x = Math.ceil(cx - rx - 0.45); x <= Math.floor(cx + rx + 0.45); x++) {
      const nx = (x - cx) / (rx + 0.45);
      const ny = (y - cy) / (ry + 0.45);
      if (nx * nx + ny * ny > 1) continue;
      P.px(x, y, t[rank(lit(nx * 0.92, ny * 0.92))]);
    }
  }
}

/** A Painter that moves every pixel through `to` (a rocking tilt): shapes are drawn pixel by pixel. */
function warped(P: Painter, to: (x: number, y: number) => readonly [number, number]): Painter {
  const W: Painter = {
    px(x, y, col) {
      const [a, b] = to(Math.round(x), Math.round(y));
      P.px(a, b, col);
    },
    rect(x, y, w, h, col) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) W.px(x + i, y + j, col);
    },
    ellipse(cx, cy, rx, ry, col) {
      for (let y = -ry; y <= ry; y++) {
        for (let x = -rx; x <= rx; x++) {
          if ((x * x) / ((rx + 0.45) * (rx + 0.45)) + (y * y) / ((ry + 0.45) * (ry + 0.45)) <= 1) W.px(cx + x, cy + y, col);
        }
      }
    },
    disc: (cx, cy, r, col) => W.ellipse(cx, cy, r, r, col),
    line(x0, y0, x1, y1, col) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) W.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, col);
    },
    map(x, y, rows, pal) {
      rows.forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch !== '.' && pal[ch]) W.px(x + i, y + j, pal[ch]);
      }));
    },
  };
  return W;
}

/** A small flower: four petals round a gold heart. */
function flower(P: Painter, x: number, y: number, col: Three): void {
  P.px(x, y - 1, col[0]);
  P.px(x - 1, y, col[1]);
  P.px(x + 1, y, col[1]);
  P.px(x, y + 1, col[2]);
  P.px(x, y, C.gold);
}

/** A leafy bush with a few flowers on it, standing on row `foot`. */
function bush(P: Painter, cx: number, foot: number, r: number, bloom: Three): void {
  ball(P, cx, foot - r, r + 0.6, r, LEAF4, foot);
  P.px(cx - 1, foot - r - 1, C.leafPale);
  flower(P, cx - 1, foot - r, bloom);
}

/** A toadstool: a round cap with white spots on a pale stem; `spot` paints the spots (they glow on the fairy ring). */
function toadstool(P: Painter, x: number, y: number, r: number, cap: Three, spot = '#ffffff'): void {
  P.rect(x - (r > 1 ? 1 : 0), y - 1, r > 1 ? 2 : 1, 3, '#f6ecd8');
  if (r > 1) P.px(x, y + 1, '#e3d3b8');
  if (r > 1) P.px(x, y - 1, '#e3d3b8');
  for (let dy = -r; dy <= 0; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy) + 0.3);
    for (let dx = -w; dx <= w; dx++) P.px(x + dx, y - 2 + dy, dx < 0 && dy < 0 ? cap[0] : dx > w - 1 || dy === 0 ? cap[2] : cap[1]);
  }
  if (r > 1) P.rect(x - r, y - 2, 2 * r + 1, 1, cap[2]);
  P.px(x - 1, y - 2 - Math.max(1, r - 1), spot);
  if (r > 1) {
    P.px(x + 1, y - 3, spot);
    P.px(x - r + 1, y - 3, spot);
  }
}

// -----------------------------------------------
// SHOWPIECES
// -----------------------------------------------

/** The balloon's gores, left to right: a pastel rainbow. */
const GORES: readonly Tones[] = [PINK4, PEACH4, YELLOW4, MINT4, SKY4, LILAC4];
/** How high the balloon floats in each frame: a pixel up and down on its tethers. */
const BALLOON_LIFT = [0, 0, -1, -1, -1, -1, 0, 0];

function hotAirBalloon(frame: number): Sprite {
  const b = BALLOON_LIFT[frame % BALLOON_LIFT.length];
  return sprite(46, 66, (P) => {
    const cx = 23;
    // The envelope: a round top that narrows into the skirt, in rainbow gores, shaded as a ball lit from the top left.
    const half = (y: number) => (y <= 26 ? Math.sqrt(Math.max(0, 19.5 * 19.5 - (y - 21) * (y - 21))) : 19 - (13 * (y - 26)) / 14);
    const goreOf = (x: number, h: number) => {
      const t = Math.max(-1, Math.min(1, (x - cx) / (h + 0.5)));
      return Math.min(5, Math.floor(((Math.asin(t) / (Math.PI / 2)) + 1) * 3));
    };
    for (let y = 2; y <= 40; y++) {
      const h = Math.round(half(y));
      for (let x = cx - h; x <= cx + h; x++) {
        const nx = (x - cx) / (h + 0.5);
        const ny = y <= 26 ? (y - 21) / 20.5 : 0.25 + (0.6 * (y - 26)) / 14;
        const g = goreOf(x, h);
        const l = lit(nx * 0.95, ny * 0.9);
        let r: 0 | 1 | 2 | 3 = l > 0.97 ? 0 : l > 0.5 ? 1 : l > 0.08 ? 2 : 3;
        if (h > 3 && (goreOf(x + 1, h) !== g)) r = deeper(r);
        if (y >= 37) r = deeper(r);
        P.px(x, y + b, GORES[g][r]);
      }
    }
    // The vent's gold cap on top, a shine on the upper left.
    P.rect(cx - 3, 1 + b, 7, 2, C.gold);
    P.rect(cx - 2, 1 + b, 3, 1, C.goldLight);
    P.rect(cx + 2, 2 + b, 2, 1, C.goldDark);
    P.ellipse(13, 13 + b, 1, 3, '#ffffff');
    P.px(14, 9 + b, '#ffffff');
    P.px(16, 7 + b, '#ffffff');
    P.px(12, 17 + b, PINK4[0]);
    // A cream band round its belly, hearts on it, between two gold piping lines.
    for (let x = cx - 19; x <= cx + 19; x++) {
      const nx = (x - cx) / 19.5;
      const r = rank(lit(nx * 0.95, 0.2));
      P.px(x, 24 + b, GOLD4[Math.min(3, r)]);
      for (let y = 25; y <= 27; y++) P.px(x, y + b, CREAM4[r]);
      P.px(x, 28 + b, GOLD4[Math.min(3, r + 1)]);
    }
    for (let k = -3; k <= 3; k++) {
      const x = cx + k * 6 - 1;
      const r = rank(lit(((x + 1 - cx) / 19.5) * 0.95, 0.2));
      const heart = r >= 2 ? ROSE_DARK : ROSE;
      P.px(x, 25 + b, heart);
      P.px(x + 2, 25 + b, heart);
      P.rect(x, 26 + b, 3, 1, heart);
      P.px(x + 1, 27 + b, heart);
      if (r < 2) P.px(x, 25 + b, ROSE_LIGHT);
    }
    // Scallops hanging under the band.
    for (let x = cx - 18; x <= cx + 18; x++) if ((x - cx + 18) % 4 !== 3) P.px(x, 29 + b, (x - cx + 18) % 4 === 1 ? ROSE : ROSE_DARK);
    // The skirt's mouth and its gold load ring.
    P.rect(17, 40 + b, 13, 2, ROSE_DARK);
    P.rect(17, 40 + b, 4, 1, ROSE);
    P.rect(17, 42 + b, 13, 1, C.goldDark);
    P.rect(17, 42 + b, 6, 1, C.gold);
    // The ropes down to the basket, the burner hanging in their middle and its flame.
    for (const x of [17, 29]) P.rect(x, 43 + b, 1, 7, ROPE);
    P.px(17, 43 + b, ROPE_DARK);
    P.px(29, 43 + b, ROPE_DARK);
    P.px(21, 49 + b, IRON);
    P.px(25, 49 + b, IRON);
    P.rect(21, 47 + b, 5, 2, IRON);
    P.rect(21, 47 + b, 5, 1, IRON_LIGHT);
    P.px(23, 48 + b, '#3f3331');
    const flame = [[3, 0], [4, 1], [3, 1], [2, 0], [4, 0], [3, 1], [4, 1], [2, 1]][frame % 8];
    const [tall, lean] = flame;
    for (let i = 0; i < tall; i++) {
      const y = 46 + b - i;
      const x = 23 + (i === tall - 1 ? lean : 0);
      P.px(x, y, i === 0 ? '#fff3c4' : i < tall - 1 ? C.glow : '#ff9e4a');
      if (i < tall - 2) {
        P.px(x - 1, y, '#ff9e4a');
        P.px(x + 1, y, '#ffb860');
      }
    }
    // Flowers peeking over the basket's rim, either side of the burner.
    for (const [x, col] of [[19, PINK], [27, YELLOW]] as const) {
      P.px(x, 49 + b, C.leaf);
      P.px(x, 48 + b, col[1]);
      P.px(x - 1, 48 + b, col[0]);
      P.px(x + 1, 49 + b, C.leafLight);
    }
    // The wicker basket: woven in light and shade, a leather rim, a darker foot.
    for (let y = 52; y < 58; y++) {
      for (let x = 17; x < 30; x++) {
        const weave = ((x >> 1) + (y >> 1)) % 2 === 0;
        const side = x < 19 ? 0 : x > 26 ? 2 : 1;
        P.px(x, y + b, side === 0 ? (weave ? '#ecc88a' : '#d9ac6a') : side === 2 ? (weave ? '#b58448' : '#9a6c38') : weave ? '#d9ac6a' : '#c08f50');
      }
    }
    P.rect(18, 58 + b, 11, 1, '#9a6c38');
    P.rect(16, 50 + b, 15, 2, C.woodDark);
    P.rect(16, 50 + b, 15, 1, '#b07a52');
    P.rect(16, 50 + b, 4, 1, '#c99466');
    P.rect(17, 54 + b, 13, 1, ROSE);
    P.rect(17, 54 + b, 3, 1, ROSE_LIGHT);
    P.rect(27, 54 + b, 3, 1, ROSE_DARK);
    // Sandbags hooked on its sides.
    for (const x of [15, 31]) {
      P.px(x, 52 + b, ROPE);
      P.ellipse(x, 55 + b, 1, 2, '#e6d6b8');
      P.px(x - (x < 20 ? 0 : 1), 54 + b, '#fff6e0');
      P.px(x, 57 + b, '#cbb592');
    }
    // Tethered to two pegs: it hovers just above the grass.
    P.line(18, 58 + b, 7, 63, ROPE_DARK);
    P.line(28, 58 + b, 39, 63, ROPE_DARK);
    for (const x of [5, 39]) {
      P.rect(x, 62, 2, 4, C.wood);
      P.px(x, 62, C.woodLight);
      P.px(x + 1, 64, C.woodDark);
    }
    for (const x of [2, 43]) {
      P.ellipse(x, 64, 2, 1, '#d8c6a6');
      P.px(x - 1, 63, '#f6e6c8');
    }
    twinkle(P, 4, 6);
    twinkle(P, 41, 14);
  });
}

/** The wheel: its hub, its rim's radius; the rim's lights as points of the drawing (the night halos). */
const WHEEL_CX = 23;
const WHEEL_CY = 26;
const WHEEL_R = 19;
const WHEEL_BULBS: readonly [number, number][] = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return [Math.round(WHEEL_CX + Math.cos(a) * WHEEL_R), Math.round(WHEEL_CY + Math.sin(a) * WHEEL_R)] as [number, number];
});
const CABIN: Tones = SKY4;

function ferrisWheel(frame: number): Sprite {
  // An eighth of a turn over the frames: every cabin then stands where the next one stood.
  const turn = ((frame % 8) / 8) * (Math.PI / 4);
  return sprite(46, 72, (P) => {
    const STEEL: Tones = ['#ffffff', '#f3ead8', '#d6c6a8', '#b8a684'];
    const at = (a: number, r: number) => [Math.round(WHEEL_CX + Math.cos(a) * r), Math.round(WHEEL_CY + Math.sin(a) * r)] as const;
    // The back legs, in shade.
    for (const x of [14, 32]) P.line(WHEEL_CX, WHEEL_CY, x, 65, STEEL[2]);
    // Eight white spokes, from the rosette to the rim.
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * Math.PI * 2 + Math.PI / 8;
      const [x0, y0] = at(a, 4);
      const [x1, y1] = at(a, WHEEL_R - 2);
      P.line(x0, y0, x1, y1, STEEL[rank(lit(Math.cos(a) * 0.6, Math.sin(a) * 0.6))]);
    }
    // The rim: a band of rose round a white ring; a lilac ring halfway.
    for (let y = -WHEEL_R - 1; y <= WHEEL_R + 1; y++) {
      for (let x = -WHEEL_R - 1; x <= WHEEL_R + 1; x++) {
        const d = Math.sqrt(x * x + y * y);
        const l = rank(lit((x / WHEEL_R) * 0.9, (y / WHEEL_R) * 0.9));
        if (d >= WHEEL_R - 0.4 && d < WHEEL_R + 0.7) P.px(WHEEL_CX + x, WHEEL_CY + y, PINK4[deeper(l)]);
        else if (d >= WHEEL_R - 1.4 && d < WHEEL_R - 0.4) P.px(WHEEL_CX + x, WHEEL_CY + y, PINK4[l]);
        else if (d >= WHEEL_R - 2.4 && d < WHEEL_R - 1.4) P.px(WHEEL_CX + x, WHEEL_CY + y, STEEL[l]);
        else if (d >= 10.5 && d < 11.6) P.px(WHEEL_CX + x, WHEEL_CY + y, LILAC4[l]);
      }
    }
    // Bulbs all round the rim, gold and pale in turn.
    for (let i = 0; i < 16; i++) {
      const [x, y] = at(turn + (i / 16) * Math.PI * 2 + Math.PI / 16, WHEEL_R - 0.6);
      P.px(x, y, i % 2 ? '#fff3c4' : C.glow);
    }
    // The front legs over the wheel, a brace between them.
    for (const [x, lightSide] of [[6, true], [39, false]] as const) {
      P.line(WHEEL_CX, WHEEL_CY, x, 65, STEEL[1]);
      P.line(WHEEL_CX, WHEEL_CY + 1, x + 1, 65, lightSide ? STEEL[0] : STEEL[2]);
    }
    P.rect(12, 50, 23, 1, STEEL[2]);
    P.rect(12, 50, 6, 1, STEEL[1]);
    // The hub: a pink rosette turning with the wheel, a gold heart in it.
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * Math.PI * 2;
      const [x, y] = at(a, 3);
      P.px(x, y, PINK4[rank(lit(Math.cos(a) * 0.7, Math.sin(a) * 0.7))]);
    }
    P.disc(WHEEL_CX, WHEEL_CY, 3, PINK4[2]);
    P.disc(WHEEL_CX - 1, WHEEL_CY - 1, 2, PINK4[1]);
    P.px(WHEEL_CX - 2, WHEEL_CY - 2, PINK4[0]);
    P.px(WHEEL_CX - 1, WHEEL_CY - 1, C.gold);
    P.px(WHEEL_CX + 1, WHEEL_CY - 1, C.gold);
    P.rect(WHEEL_CX - 1, WHEEL_CY, 3, 1, C.gold);
    P.px(WHEEL_CX - 1, WHEEL_CY - 1, C.goldLight);
    P.px(WHEEL_CX, WHEEL_CY + 1, C.goldDark);
    // The cabins, hanging upright from the rim: a white roof, a sky-blue body, windows, a gold trim.
    for (let k = 0; k < 8; k++) {
      const [x, y] = at(turn + (k / 8) * Math.PI * 2 + Math.PI / 8, WHEEL_R);
      P.px(x, y, C.goldDark);
      P.px(x, y + 1, IRON);
      P.rect(x - 2, y + 2, 5, 1, CREAM4[1]);
      P.px(x - 2, y + 2, CREAM4[0]);
      P.rect(x - 3, y + 3, 7, 1, CREAM4[2]);
      P.rect(x - 3, y + 4, 7, 4, CABIN[1]);
      P.rect(x - 3, y + 4, 1, 4, CABIN[0]);
      P.rect(x + 2, y + 4, 2, 4, CABIN[2]);
      P.rect(x - 2, y + 5, 2, 1, '#eef8ff');
      P.rect(x + 1, y + 5, 2, 1, '#cfe6f2');
      P.rect(x - 3, y + 7, 7, 1, C.gold);
      P.rect(x - 2, y + 8, 5, 1, CABIN[3]);
    }
    // The platform: a cream deck, a striped skirt with a gold trim, steps in the middle, flower pots at its ends.
    P.rect(2, 64, 42, 2, CREAM4[1]);
    P.rect(2, 64, 42, 1, CREAM4[0]);
    P.rect(2, 66, 42, 5, PINK4[1]);
    for (let x = 2; x < 44; x += 6) {
      P.rect(x, 66, 3, 5, CREAM4[1]);
      P.px(x + 2, 70, CREAM4[2]);
    }
    P.rect(2, 66, 42, 1, C.gold);
    P.rect(2, 70, 42, 1, PINK4[3]);
    P.rect(38, 66, 6, 5, PINK4[2]);
    P.rect(19, 64, 9, 7, CREAM4[2]);
    for (const y of [64, 66, 68]) {
      P.rect(19, y, 9, 1, CREAM4[0]);
      P.rect(19, y + 1, 9, 1, CREAM4[2]);
    }
    for (const x of [4, 41]) {
      P.rect(x - 1, 61, 3, 3, C.brick);
      P.px(x - 1, 61, '#e08a6a');
      P.rect(x - 1, 59, 3, 2, C.leaf);
      P.px(x, 58, ROSE);
      P.px(x - 1, 59, ROSE_LIGHT);
      P.px(x + 1, 59, C.leafDark);
    }
    twinkle(P, 3, 6);
    twinkle(P, 43, 44);
  });
}

/** The castle's lit windows: x, y, w, h (the last one, the middle tower's, holds the flickering candle). */
const CASTLE_WINDOWS: readonly [number, number, number, number][] = [
  [7, 43, 3, 5], [52, 43, 3, 5], [7, 60, 3, 5], [52, 60, 3, 5], [19, 54, 3, 5], [40, 54, 3, 5], [28, 51, 6, 5], [29, 23, 4, 6],
];
const CASTLE_WALL: Tones = ['#fff7fa', '#fde3eb', '#f5c8d6', '#e2a8bc'];
const CASTLE_ROOF: Tones = ['#d4e6ff', '#96bbec', '#7099d4', '#5778b4'];
const CASTLE_FOOT = 85;

/** A pointed roof in fish-scale tiles, from its tip down to its widest row, round under the light; a gold eave. */
function spire(P: Painter, cx: number, top: number, rows: number, half: number, t: Tones): void {
  for (let i = 0; i < rows; i++) {
    const h = 0.5 + (half - 0.5) * (i / (rows - 1)) ** 1.15;
    for (let x = Math.ceil(cx - h); x <= Math.floor(cx + h); x++) {
      const nx = (x - cx) / (h + 0.6);
      let r = rank(lit(nx * 0.95, -0.15));
      if (i < 2) r = 0;
      const u = Math.round(x - cx + 0.5 + (Math.floor(i / 3) % 2 ? 1.5 : 0) + 30) % 3;
      if (i > 2 && i % 3 === 2 && u !== 1) r = deeper(r);
      P.px(x, top + i, t[r]);
    }
  }
  const x0 = Math.ceil(cx - half) - 1;
  const w = Math.floor(cx + half) + 2 - x0;
  P.rect(x0, top + rows, w, 1, C.gold);
  P.rect(x0, top + rows, Math.ceil(w / 3), 1, C.goldLight);
  P.rect(x0 + w - 3, top + rows, 3, 1, C.goldDark);
  P.rect(x0, top + rows + 1, w, 1, t[3]);
  // The finial: a gold ball on the tip.
  P.px(Math.round(cx - 0.5), top - 1, C.gold);
}

/** A pennant on a gold pole, its cloth waving: `phase` picks the wave. */
function pennant(P: Painter, x: number, y: number, col: Three, phase: number): void {
  P.rect(x, y, 1, 6, C.goldDark);
  P.px(x, y, C.goldLight);
  const wave = [[0, 0, 0, 0, 0], [0, 0, 1, 1, 1], [0, 1, 1, 1, 0], [0, 0, 0, 1, 1]][phase % 4];
  for (let c = 1; c <= 5; c++) {
    const dy = wave[c - 1];
    const len = c < 5 ? 2 : 1;
    P.px(x + c, y + dy, c < 3 ? col[0] : col[1]);
    if (len > 1) P.px(x + c, y + 1 + dy, col[c < 3 ? 1 : 2]);
  }
}

/** An arched window, lit from inside, with a pale stone frame and a pink sill; `bright` for the candle's flicker. */
function archWindow(P: Painter, x: number, y: number, w: number, h: number, bright = 0): void {
  P.rect(x - 1, y, w + 2, h + 1, CASTLE_WALL[0]);
  P.rect(x, y - 1, w, 1, CASTLE_WALL[0]);
  const glow = [C.glow, '#ffe39a', '#fff0b8'][bright];
  P.rect(x, y + 1, w, h - 1, glow);
  P.rect(x + 1, y, w - 2, 1, glow);
  P.rect(x, y + h - 2, w, 2, '#ffb347');
  P.px(x, y + 1, '#fff3c4');
  if (w > 3) P.rect(x + (w >> 1), y + 1, 1, h - 1, '#e8a26a');
  P.rect(x - 1, y + h, w + 2, 1, PINK[1]);
  P.px(x - 1, y + h, PINK[0]);
}

function fairyCastle(frame: number): Sprite {
  const f = frame % 4;
  return sprite(62, 86, (P) => {
    const F = CASTLE_FOOT;
    /** A round tower lit on its left, its stone courses, a band of corbels under its top. */
    const round = (x0: number, w: number, top: number) => {
      for (let x = x0; x < x0 + w; x++) {
        const nx = ((x - x0) / (w - 1)) * 2 - 1;
        const r = rank(lit(nx * 0.97, 0));
        P.rect(x, top, 1, F + 1 - top, CASTLE_WALL[r]);
        for (let y = top + 5; y <= F; y += 5) {
          P.px(x, y, CASTLE_WALL[deeper(r)]);
          if ((x - x0 + (y / 5) * 3) % 6 === 0 && y + 1 <= F) P.rect(x, y + 1, 1, Math.min(4, F - y), CASTLE_WALL[deeper(r)]);
        }
      }
      for (let x = x0 - 1; x <= x0 + w; x++) {
        const nx = ((x - x0) / (w - 1)) * 2 - 1;
        const r = rank(lit(Math.max(-1, Math.min(1, nx)) * 0.97, 0));
        P.px(x, top, CASTLE_WALL[r]);
        P.px(x, top + 1, (x - x0) % 2 ? CASTLE_WALL[3] : CASTLE_WALL[r]);
        P.px(x, top + 2, CASTLE_WALL[deeper(r)]);
      }
    };
    // The middle tower at the back, its tall roof, its window with a balcony, its pennant.
    round(25, 12, 19);
    spire(P, 30.5, 4, 13, 7.5, CASTLE_ROOF);
    pennant(P, 30, 0, PINK, f);
    archWindow(P, 29, 23, 4, 6, [0, 1, 2, 1][f]);
    P.px(30, 26, '#c46a3a');
    P.px(30, 25, f === 2 ? '#ffffff' : '#fff3c4');
    P.rect(27, 30, 8, 1, C.gold);
    P.rect(27, 30, 3, 1, C.goldLight);
    for (let x = 27; x < 35; x += 2) P.px(x, 31, C.goldDark);
    P.rect(27, 32, 8, 1, CASTLE_WALL[2]);
    // The keep's front wall: stone courses, battlements on top.
    for (let x = 15; x < 47; x++) P.rect(x, 36, 1, F - 35, x < 18 ? CASTLE_WALL[2] : x === 18 ? CASTLE_WALL[1] : x < 21 ? CASTLE_WALL[0] : CASTLE_WALL[1]);
    for (let y = 41; y <= F; y += 6) {
      P.rect(15, y, 32, 1, CASTLE_WALL[2]);
      P.rect(15, y + 1, 32, 1, CASTLE_WALL[0]);
      for (let x = 15 + ((y / 6) % 2 ? 3 : 0); x < 47; x += 7) P.rect(x, y - 5, 1, 5, CASTLE_WALL[2]);
    }
    for (let x = 15; x < 47; x += 5) {
      P.rect(x, 32, 3, 4, CASTLE_WALL[1]);
      P.px(x, 32, CASTLE_WALL[0]);
      P.rect(x + 2, 33, 1, 3, CASTLE_WALL[2]);
    }
    P.rect(15, 36, 32, 1, '#ffffff');
    P.rect(15, 37, 32, 1, CASTLE_WALL[2]);
    // Two banners hanging from the battlements, a gold star on each.
    for (const [x, col] of [[18, PINK4], [39, LILAC4]] as const) {
      P.rect(x, 38, 5, 10, col[1]);
      P.rect(x, 38, 1, 10, col[0]);
      P.rect(x + 4, 38, 1, 10, col[2]);
      P.px(x + 2, 48, col[1]);
      P.px(x + 1, 48, col[2]);
      P.px(x + 3, 48, col[2]);
      P.px(x, 48, col[2]);
      P.px(x + 4, 48, col[3]);
      P.rect(x - 1, 38, 7, 1, C.goldDark);
      P.rect(x - 1, 38, 3, 1, C.gold);
      P.px(x + 2, 41, C.gold);
      P.rect(x + 1, 42, 3, 1, C.gold);
      P.px(x + 2, 43, C.goldLight);
      P.px(x + 1, 44, C.gold);
      P.px(x + 3, 44, C.gold);
    }
    // The two round towers at the corners, their blue spires, gold bands and pennants.
    round(2, 13, 28);
    round(47, 13, 28);
    spire(P, 8, 11, 15, 7, CASTLE_ROOF);
    spire(P, 53, 11, 15, 7, CASTLE_ROOF);
    pennant(P, 8, 5, YELLOW, f + 1);
    pennant(P, 53, 5, MINT, f + 2);
    for (const x of [2, 47]) {
      P.rect(x, 38, 13, 1, C.gold);
      P.rect(x, 38, 4, 1, C.goldLight);
      P.rect(x, 39, 13, 1, C.goldDark);
    }
    // The big door: a stone arch, two leaves of pink wood with gold hinges, a heart window over it.
    for (let y = 61; y <= F; y++) {
      const half = y < 64 ? [3, 4, 5][y - 61] : 6;
      P.rect(31 - half, y, 2 * half, 1, CASTLE_WALL[0]);
    }
    P.rect(36, 64, 1, F - 63, CASTLE_WALL[2]);
    for (let y = 63; y <= F; y++) {
      const half = y < 65 ? [3, 4][y - 63] : 5;
      for (let x = 31 - half; x < 31 + half; x++) {
        const plank = (x - 26) % 3 === 2;
        P.px(x, y, x === 30 || x === 31 ? '#cc5f86' : plank ? '#d46a92' : x < 28 ? '#ff9ec4' : '#e8789e');
      }
    }
    for (const y of [68, 78]) {
      P.rect(26, y, 4, 1, C.gold);
      P.rect(32, y, 4, 1, C.goldDark);
    }
    P.px(29, 73, C.goldLight);
    P.px(32, 73, C.gold);
    P.px(30, 60, C.gold);
    P.px(31, 60, C.goldLight);
    // The heart window in a rose frame.
    for (const [x, y, w] of [[27, 50, 4], [31, 50, 4], [26, 51, 10], [26, 52, 10], [26, 53, 10], [27, 54, 8], [28, 55, 6], [29, 56, 4], [30, 57, 2]] as const) P.rect(x, y, w, 1, PINK4[2]);
    P.rect(27, 50, 2, 1, PINK4[1]);
    P.px(26, 51, PINK4[1]);
    for (const [x, y, w] of [[28, 51, 2], [32, 51, 2], [27, 52, 8], [28, 53, 6], [29, 54, 4], [30, 55, 2]] as const) P.rect(x, y, w, 1, C.glow);
    P.px(28, 51, '#fff3c4');
    P.px(28, 52, '#fff3c4');
    P.rect(32, 53, 2, 1, '#ffb347');
    P.px(32, 54, '#ffb347');
    // Windows, all lit.
    for (const [x, y, w, h] of CASTLE_WINDOWS.slice(0, 6)) archWindow(P, x, y, w, h);
    // Roses climbing the towers.
    const vine = (x: number, y0: number, y1: number, side: 1 | -1) => {
      for (let y = y0; y > y1; y--) P.px(x + (Math.floor(y / 3) % 2 ? 0 : side), y, C.leafDark);
      for (let y = y0 - 1; y > y1; y -= 3) {
        P.px(x + side, y, C.leaf);
        P.px(x + side * 2, y - 1, C.leafLight);
      }
      for (let y = y0 - 3; y > y1 + 1; y -= 5) {
        P.px(x, y, ROSE);
        P.px(x + side, y, ROSE_LIGHT);
        P.px(x, y + 1, ROSE_DARK);
      }
    };
    vine(3, F - 1, 62, 1);
    vine(58, F - 1, 66, -1);
    vine(16, F - 1, 70, 1);
    vine(45, F - 1, 72, -1);
    // Flower bushes along the foot, stone steps before the door.
    for (const [x, col] of [[5, PINK], [11, YELLOW], [19, PINK], [24, LILAC], [38, LILAC], [43, PINK], [50, YELLOW], [56, PINK]] as const) bush(P, x, F, 2, col);
    P.rect(25, F - 1, 12, 1, '#efe1c8');
    P.rect(24, F, 14, 1, '#d9c4a2');
    P.rect(24, F, 5, 1, '#efe1c8');
    twinkle(P, 20, 13);
    twinkle(P, 43, 20);
    twinkle(P, 58, 2);
    P.px(2, 3, SPARKLE);
  });
}

/** The tree's round windows (centres), the door lantern, its hanging lanterns (and their tints). */
const TREE_WINDOWS: readonly [number, number][] = [[25, 54], [37, 47]];
const TREE_LANTERN: readonly [number, number] = [20, 68];
const TREE_LIGHTS: readonly [number, number, string][] = [
  [7, 39, '255, 210, 120'], [15, 45, '255, 170, 220'], [47, 43, '170, 210, 255'], [55, 37, '255, 210, 120'], [31, 43, '210, 170, 255'],
];
/** The lanterns' paper, in the order of TREE_LIGHTS. */
const LANTERN_PAPER: readonly Three[] = [YELLOW, PINK, SKY, YELLOW, LILAC];

function fairyTree(frame: number): Sprite {
  const f = frame % 4;
  const BARK: Tones = ['#c4906a', '#9e6c4a', '#7d5236', '#5f3c27'];
  /** Six fireflies, each on its own small loop. */
  const FLIES: readonly [number, number][] = [[3, 50], [58, 54], [12, 62], [50, 64], [6, 22], [57, 20]];
  const LOOP: readonly [number, number][] = [[0, 0], [1, -1], [2, 0], [1, 1]];
  return sprite(62, 86, (P) => {
    // The roots, spreading over the ground.
    for (const [x0, x1, y0] of [[23, 9, 76], [25, 15, 79], [37, 53, 76], [35, 46, 79]] as const) {
      P.line(x0, y0, x1, 85, BARK[2]);
      P.line(x0, y0 - 1, x1 + (x1 < x0 ? 1 : -1), 84, BARK[1]);
      P.line(x0 + 1, y0, x1 + (x1 < x0 ? 1 : -1), 85, BARK[3]);
    }
    // The trunk, wide at its foot, round under the light, its bark in long wavy grooves.
    for (let y = 30; y <= 85; y++) {
      const flare = y > 68 ? Math.round((y - 68) * 0.6) : 0;
      const sway = Math.round(Math.sin(y / 9) * 0.8);
      const x0 = 21 - flare + sway;
      const x1 = 41 + flare + sway;
      for (let x = x0; x < x1; x++) {
        const nx = ((x - x0) / (x1 - x0 - 1)) * 2 - 1;
        let r = rank(lit(nx * 0.97, 0));
        const groove = (x - x0 + Math.round(Math.sin(y / 4 + x) * 0.6)) % 5 === 3;
        if (groove) r = deeper(r);
        P.px(x, y, BARK[r]);
      }
    }
    for (const [x, y] of [[33, 37], [24, 62], [38, 70]] as const) {
      P.disc(x, y, 1, BARK[3]);
      P.px(x - 1, y - 1, BARK[0]);
    }
    // Moss on the lit side of the trunk.
    for (const [x, y] of [[22, 40], [23, 41], [21, 44], [22, 58], [21, 59], [23, 72]] as const) {
      P.px(x, y, C.leaf);
      P.px(x + 1, y, C.leafLight);
    }
    // The front door: round at the top, mint planks in a pale frame, a little round window, a knob, a stone step.
    for (let y = 64; y <= 84; y++) {
      const half = y === 64 ? 3 : y === 65 ? 4 : 5;
      P.rect(31 - half - 1, y, 2 * half + 2, 1, '#e3c79a');
    }
    for (let y = 65; y <= 84; y++) {
      const half = y === 65 ? 2 : y === 66 ? 3 : 4;
      for (let x = 31 - half; x < 31 + half; x++) P.px(x, y, (x - 27) % 3 === 2 ? '#3f8a6a' : x < 29 ? '#8fd6b8' : '#5fae8a');
    }
    P.disc(30, 70, 1, C.glow);
    P.px(30, 70, '#fff3c4');
    P.px(33, 76, C.gold);
    P.rect(25, 85, 12, 1, '#d9c4a2');
    P.rect(25, 85, 4, 1, '#efe1c8');
    // A lantern hanging by the door.
    const [lx, ly] = TREE_LANTERN;
    P.rect(lx - 1, ly - 6, 4, 1, C.woodDark);
    P.rect(lx, ly - 5, 1, 2, IRON);
    P.rect(lx - 1, ly - 3, 3, 1, C.goldDark);
    P.px(lx, ly - 4, C.gold);
    P.rect(lx - 1, ly - 2, 3, 4, C.goldDark);
    P.px(lx - 1, ly - 2, C.gold);
    P.rect(lx, ly - 2, 1, 3, f % 2 ? '#fff6d8' : C.glow);
    P.rect(lx - 1, ly + 2, 3, 1, C.goldDark);
    // Round windows, warm inside, with a flower box under the right one.
    for (const [x, y] of TREE_WINDOWS) {
      P.disc(x, y, 3, C.woodLight);
      P.px(x + 2, y + 2, C.woodDark);
      P.px(x + 3, y + 1, C.wood);
      P.disc(x, y, 2, C.glow);
      P.px(x - 1, y - 1, '#fff3c4');
      P.rect(x - 2, y, 5, 1, C.wood);
      P.rect(x, y - 2, 1, 5, C.wood);
    }
    P.rect(33, 51, 9, 2, C.woodDark);
    P.rect(33, 51, 9, 1, C.wood);
    for (const [x, col] of [[34, '#ff9ec4'], [36, '#ffd84a'], [38, '#ffffff'], [40, '#ff9ec4']] as const) {
      P.px(x, 50, col);
      P.px(x + 1, 50, C.leaf);
    }
    // The crown: big clumps lit from the top left, a leafy texture, then blossom all over it.
    const sway = [0, 1, 1, 0][f];
    const clumps: readonly [number, number, number][] = [
      [31, 18, 17], [12, 26, 11], [50, 26, 11], [18, 12, 10], [44, 12, 10], [31, 9, 9], [6, 33, 6], [55, 33, 6], [31, 31, 11], [20, 33, 8], [42, 33, 8],
    ];
    const tufts: readonly [number, number, number][] = [[4, 22, 3], [57, 22, 3], [9, 10, 3], [52, 10, 3], [24, 3, 3], [38, 3, 3]];
    const inCrown = (x: number, y: number) => clumps.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r + 0.45);
    for (const [cx, cy, r] of [...clumps, ...tufts.map(([x, y, r]) => [x + sway, y, r] as const)]) {
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          const nx = (x - cx) / (r + 0.45);
          const ny = (y - cy) / (r + 0.45);
          if (nx * nx + ny * ny > 1) continue;
          let t = rank(lit(nx * 0.9, ny * 0.9));
          if ((x * 3 + y * 5) % 7 === 0 && t < 3) t = deeper(t);
          if ((x * 5 + y * 2) % 11 === 0 && t > 0) t = (t - 1) as 0 | 1 | 2;
          P.px(x, y, LEAF4[t]);
        }
      }
    }
    // Bunches of blossom on the lit side of the clumps, single flowers scattered between them.
    clumps.forEach(([cx, cy, r], i) => {
      if (r < 8) return;
      const bloom = i % 3 === 2 ? LILAC4 : PINK4;
      const k = r > 12 ? [[-0.45, -0.5], [0.35, -0.15], [-0.1, 0.35]] : [[-0.35, -0.4]];
      for (const [ox, oy] of k) {
        const bx = Math.round(cx + ox * r);
        const by = Math.round(cy + oy * r);
        ball(P, bx, by, 2.4, 2, bloom);
        P.px(bx - 1, by - 1, '#ffffff');
        P.px(bx + 1, by + 1, C.gold);
      }
    });
    const rnd = mulberry32(17);
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(rnd() * 56) + 3;
      const y = Math.floor(rnd() * 38) + 2;
      if (!inCrown(x - 1, y - 1) || !inCrown(x + 1, y + 1)) continue;
      const col = [PINK, CREAM, PINK, LILAC][i % 4];
      P.px(x, y, col[0]);
      P.px(x - 1, y, col[1]);
      P.px(x + 1, y, col[1]);
      P.px(x, y - 1, col[1]);
      P.px(x, y + 1, col[2]);
    }
    // Lanterns hanging from the crown on threads, breathing in turn.
    TREE_LIGHTS.forEach(([x, y], i) => {
      const paper = LANTERN_PAPER[i];
      P.rect(x, y - 5, 1, 4, ROPE);
      P.rect(x - 1, y - 1, 3, 1, paper[2]);
      P.rect(x - 2, y, 5, 3, paper[1]);
      P.px(x - 2, y, paper[0]);
      P.rect(x + 2, y, 1, 3, paper[2]);
      P.rect(x - 1, y + 3, 3, 1, paper[2]);
      const bright = (f + i) % 4 < 2;
      P.rect(x - 1, y + 1, 2, 1, bright ? '#fff6d8' : C.glow);
      P.px(x, y + 4, C.goldDark);
    });
    // Toadstools and flowers among the roots.
    toadstool(P, 8, 84, 2, ['#ff8a96', '#e0475b', '#b4353f']);
    toadstool(P, 13, 85, 1, PINK);
    toadstool(P, 53, 84, 2, LILAC);
    flower(P, 47, 84, YELLOW);
    flower(P, 4, 83, PINK);
    flower(P, 58, 83, SKY);
    twinkle(P, 4, 5);
    twinkle(P, 58, 9);
    P.px(31, 0, SPARKLE);
  }, true, 1, (P) => {
    // Fireflies: a bright speck with a pale halo, drifting on their loops.
    FLIES.forEach(([x0, y0], i) => {
      const [dx, dy] = LOOP[(f + i) % 4];
      const x = x0 + dx;
      const y = y0 + dy;
      const on = (f + i) % 4 !== 3;
      P.px(x, y, on ? '#fbffb0' : '#e8f59a');
      if (on) {
        P.px(x - 1, y, '#d8f08a');
        P.px(x + 1, y, '#d8f08a');
        P.px(x, y - 1, '#eefbc0');
      }
    });
  });
}

// -----------------------------------------------
// TREASURES OF THE PARCELS
// -----------------------------------------------

function mushroomHouse(): Sprite {
  return sprite(14, 21, (P) => {
    // The stem: a little house, round under the light, its door, window and doorstep.
    for (let x = 3; x <= 10; x++) {
      const r = rank(lit((((x - 3) / 7) * 2 - 1) * 0.95, 0));
      P.rect(x, 10, 1, 10, CREAM4[r]);
    }
    P.rect(3, 11, 8, 1, '#e3d3b8');
    P.rect(6, 14, 3, 6, '#8a5a3b');
    P.px(7, 13, '#8a5a3b');
    P.rect(6, 15, 3, 5, C.door);
    P.px(6, 15, '#8a5a3b');
    P.px(8, 17, C.gold);
    P.disc(4, 14, 1, C.woodLight);
    P.px(4, 14, C.glow);
    P.px(4, 13, '#fff3c4');
    P.px(3, 14, C.glow);
    P.rect(5, 20, 5, 1, '#d9c4a2');
    P.rect(5, 20, 2, 1, '#efe1c8');
    // The red cap: a dome lit on its top left, white spots, a pale rim with its gills.
    for (let y = 1; y <= 10; y++) {
      for (let x = 0; x <= 13; x++) {
        const nx = (x - 6.5) / 7.2;
        const ny = (y - 8) / 7.5;
        if (nx * nx + ny * ny > 1) continue;
        P.px(x, y, RED_CAP[rank(lit(nx * 0.9, ny * 0.9 - 0.1))]);
      }
    }
    P.rect(1, 10, 12, 1, '#f6e6c8');
    for (let x = 2; x < 12; x += 2) P.px(x, 10, '#e3cba4');
    for (const [x, y, w] of [[3, 3, 2], [8, 2, 2], [10, 6, 2], [1, 7, 1], [6, 6, 2]] as const) {
      P.rect(x, y, w, 1, '#ffffff');
      P.rect(x, y + 1, w, 1, '#f6e6e0');
    }
    // A tiny chimney, grass tufts and a flower at the foot.
    P.rect(10, 0, 2, 2, C.brick);
    P.px(10, 0, '#e08a6a');
    P.rect(0, 19, 3, 2, C.leaf);
    P.px(1, 18, C.leafLight);
    P.px(0, 19, C.leafLight);
    P.rect(11, 19, 3, 2, C.leaf);
    P.px(13, 19, C.leafDark);
    flower(P, 12, 18, PINK);
  });
}

function hedgehogs(): Sprite {
  const SPINES: Tones = ['#c49a6c', '#9a6a48', '#7a5238', '#5e3c28'];
  const hog = (P: Painter, cx: number, cy: number, rx: number, ry: number) => {
    // A ball of spines, round under the light, dark tips in rows; the face to the right, cream, a black nose.
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const nx = (x - cx) / (rx + 0.45);
        const ny = (y - cy) / (ry + 0.45);
        if (nx * nx + ny * ny > 1) continue;
        let r = rank(lit(nx * 0.9, ny * 0.9));
        if ((x + 2 * y) % 3 === 0 && rx > 2) r = deeper(r);
        P.px(x, y, SPINES[r]);
      }
    }
    for (let x = cx - rx + 1; x < cx + rx - 1; x += 2) P.px(x, cy - ry - (rx > 2 ? 1 : 0), SPINES[x < cx ? 1 : 2]);
    const fy = cy + (ry > 1 ? 1 : 0);
    P.ellipse(cx + rx - 1, fy, Math.max(1, ry - 1), Math.max(1, ry - 1), '#f3d9b0');
    P.px(cx + rx - 1, fy - (ry > 1 ? 1 : 0), '#fff0d6');
    P.px(cx + rx + Math.max(1, ry - 1) - 1, fy, OUTLINE);
    P.px(cx + rx - 1, fy - 1, OUTLINE);
    if (ry > 1) P.px(cx + rx - 2, fy + 1, '#f7b6c2');
  };
  return sprite(14, 13, (P) => {
    hog(P, 6, 6, 5, 3);
    P.px(3, 9, '#5e3c28');
    P.px(8, 9, '#5e3c28');
    // An apple on the mother's back, a leaf on its stalk.
    P.disc(4, 2, 1, C.red);
    P.px(3, 1, '#ff8a96');
    P.px(5, 3, '#b4353f');
    P.px(4, 0, '#6b4a3a');
    P.px(5, 0, C.leafLight);
    hog(P, 3, 11, 2, 1);
    hog(P, 10, 11, 2, 1);
    // A little blue flower.
    P.px(13, 4, '#9cc8ef');
    P.px(13, 5, C.leaf);
  });
}

function owlStump(frame: number): Sprite {
  const blink = frame % 8 === 6;
  const OWL: Tones = ['#d0a070', '#b5835b', '#9a6a48', '#7a5238'];
  return sprite(14, 21, (P) => {
    // The stump: round under the light, bark grooves, its cut top in rings, roots and a toadstool.
    for (let x = 2; x <= 11; x++) {
      const r = rank(lit((((x - 2) / 9) * 2 - 1) * 0.95, 0));
      P.rect(x, 12, 1, 8, [ '#a87050', C.bark, '#7a4e34', C.barkDark][r]);
      if (x % 3 === 1) P.rect(x, 14 + (x % 2), 1, 4, C.barkDark);
    }
    P.rect(0, 19, 14, 1, C.barkDark);
    P.rect(1, 18, 2, 1, C.bark);
    P.rect(11, 18, 2, 1, '#7a4e34');
    P.ellipse(7, 12, 5, 1, '#e6b880');
    P.ellipse(7, 12, 3, 0, '#c38a55');
    P.px(7, 12, '#dcaa72');
    P.px(2, 13, C.leaf);
    P.px(3, 13, C.leafLight);
    P.px(2, 14, C.leafDark);
    toadstool(P, 12, 18, 1, ['#ff8a96', '#e0475b', '#b4353f']);
    // The owl: a round body lit from the top left, a pale belly with little chevrons, wings in shade.
    ball(P, 7, 7, 4, 5, OWL);
    P.ellipse(7, 9, 2, 2, '#f3e2c8');
    P.px(6, 8, '#fff4e0');
    for (const [x, y] of [[6, 9], [8, 9], [7, 10], [6, 11], [8, 11]] as const) P.px(x, y, '#c49a6c');
    P.rect(3, 8, 1, 3, OWL[3]);
    P.rect(11, 8, 1, 3, OWL[3]);
    // Ear tufts, a pale face disc, big eyes (shut for a blink), a little beak.
    P.px(3, 1, OWL[3]);
    P.px(4, 2, OWL[2]);
    P.px(11, 1, OWL[3]);
    P.px(10, 2, OWL[2]);
    for (const x of [5, 9]) {
      P.disc(x, 5, 1, blink ? OWL[1] : '#fff6e0');
      if (blink) {
        P.rect(x - 1, 5, 3, 1, OWL[3]);
      } else {
        P.px(x, 5, OUTLINE);
        P.px(x - 1, 4, '#ffd84a');
        P.px(x + 1, 6, '#ffd84a');
      }
    }
    P.px(7, 6, C.orange);
    P.px(7, 7, C.orangeDark);
    P.px(6, 12, C.orange);
    P.px(8, 12, C.orange);
  });
}

function rockingHorse(frame: number): Sprite {
  // The rock: the whole toy leans, each column a pixel up or down around the middle of the rockers.
  const tilt = [0, 1, 0, -1][frame % 4];
  return sprite(14, 17, (base) => {
    const P = warped(base, (x, y) => [x, y + Math.round((tilt * (x - 6.5)) / 7)]);
    const COAT: Three = ['#ffffff', '#f6f1ea', '#ddd5cc'];
    const dapple = '#e6dcf0';
    // The rockers: a red curve with a gold stripe, lit along its top; tilted as one smooth curve, never below the grass.
    for (let x = 0; x < 14; x++) {
      const y = Math.min(15, Math.round(14.5 - 2.4 * ((x - 6.5) / 6.5) ** 2 + (tilt * (x - 6.5)) / 6));
      base.px(x, y, x < 7 ? '#ff8a96' : '#f27080');
      base.px(x, y + 1, (x + 1) % 3 ? (x < 7 ? '#e0475b' : '#c23a4e') : C.gold);
    }
    // Legs splayed to the rockers, the far ones in shade.
    P.line(5, 9, 3, 13, COAT[2]);
    P.line(10, 9, 12, 13, COAT[2]);
    P.line(6, 9, 5, 13, COAT[1]);
    P.line(11, 9, 11, 13, COAT[1]);
    // The body, the neck and head, dapples; the gold mane and tail; a pink saddle and bridle.
    P.ellipse(8, 7, 4, 2, COAT[1]);
    P.rect(5, 6, 6, 1, COAT[0]);
    P.rect(5, 9, 7, 1, COAT[2]);
    P.rect(3, 3, 3, 4, COAT[1]);
    P.rect(3, 3, 1, 4, COAT[0]);
    P.rect(1, 2, 4, 3, COAT[1]);
    P.rect(1, 2, 3, 1, COAT[0]);
    P.rect(0, 3, 2, 2, '#ffd0dc');
    P.px(0, 4, '#e8a0b0');
    P.px(2, 1, COAT[1]);
    P.px(2, 3, OUTLINE);
    P.rect(1, 4, 3, 1, ROSE);
    for (const [x, y] of [[3, 1], [4, 2], [5, 3], [6, 4], [6, 5], [5, 2]] as const) P.px(x, y, C.gold);
    P.px(4, 1, C.goldLight);
    P.px(5, 3, C.goldLight);
    P.px(6, 5, C.goldDark);
    for (const [x, y, col] of [[12, 5, C.goldLight], [13, 6, C.gold], [13, 7, C.gold], [12, 8, C.goldDark], [13, 9, C.goldDark]] as const) P.px(x, y, col);
    P.rect(7, 5, 3, 2, ROSE);
    P.px(7, 5, ROSE_LIGHT);
    P.px(9, 6, ROSE_DARK);
    P.px(8, 7, C.gold);
    for (const [x, y] of [[10, 7], [6, 8], [11, 6]] as const) P.px(x, y, dapple);
  });
}

/** Pink gingham for the teddies' blanket: three tones where the stripes cross. */
function gingham(x: number, y: number): string {
  const n = ((x >> 1) % 2) + ((y >> 1) % 2);
  return n === 0 ? '#fff6f8' : n === 1 ? '#ffc0d6' : '#f28aaf';
}

/** A teddy sitting, seen from the front: ears, a pale muzzle, arms and foot pads; a bow for the pink one. */
function teddy(P: Painter, x: number, y: number, fur: Three, bow: string | null): void {
  // The body and belly, the arms, the foot pads.
  P.ellipse(x + 3, y + 8, 3, 3, fur[1]);
  P.ellipse(x + 3, y + 9, 1, 1, fur[0]);
  P.px(x + 1, y + 7, fur[0]);
  P.rect(x + 5, y + 7, 1, 3, fur[2]);
  P.rect(x + 6, y + 8, 1, 2, fur[2]);
  P.rect(x, y + 10, 2, 2, fur[2]);
  P.rect(x + 5, y + 10, 2, 2, fur[2]);
  P.px(x, y + 11, '#fff0e0');
  P.px(x + 6, y + 11, '#f6e0cc');
  // The head with its ears, lit on its top left; the muzzle, the nose, the eyes.
  P.disc(x, y + 1, 1, fur[1]);
  P.disc(x + 6, y + 1, 1, fur[2]);
  P.px(x, y + 1, '#ffd6e4');
  P.px(x + 6, y + 1, '#f2b6c8');
  P.disc(x + 3, y + 3, 3, fur[1]);
  P.disc(x + 2, y + 2, 1, fur[0]);
  P.px(x + 5, y + 4, fur[2]);
  P.px(x + 6, y + 3, fur[2]);
  P.rect(x + 2, y + 4, 3, 2, '#fff0e0');
  P.px(x + 3, y + 4, OUTLINE);
  P.px(x + 1, y + 3, OUTLINE);
  P.px(x + 5, y + 3, OUTLINE);
  if (bow) {
    P.rect(x + 1, y + 6, 2, 2, bow);
    P.rect(x + 4, y + 6, 2, 2, bow);
    P.px(x + 3, y + 6, '#ffffff');
  }
}

const BROWN_BEAR: Three = ['#e0a874', '#b47c4a', '#8a5a34'];
const PINK_BEAR: Three = ['#ffe6ee', '#f7b0c8', '#d98aa6'];

/** A teapot, its spout to the right, a gold knob and band. */
function teapot(P: Painter, x: number, y: number): void {
  P.ellipse(x + 3, y + 3, 3, 2, SKY[1]);
  P.ellipse(x + 2, y + 2, 2, 1, SKY[0]);
  P.rect(x + 5, y + 3, 1, 2, SKY[2]);
  P.rect(x + 1, y + 4, 5, 1, SKY[2]);
  P.rect(x + 2, y, 3, 1, SKY[2]);
  P.px(x + 3, y - 1, C.gold);
  P.rect(x, y + 3, 7, 1, C.gold);
  P.line(x + 6, y + 3, x + 8, y + 1, SKY[1]);
  P.px(x + 8, y + 1, SKY[0]);
  P.px(x - 1, y + 2, SKY[2]);
  P.px(x - 1, y + 3, SKY[2]);
  P.px(x + 2, y + 1, '#ffffff');
}

/** A teacup on its saucer. */
function teacup(P: Painter, x: number, y: number): void {
  P.rect(x, y, 2, 2, '#ffffff');
  P.px(x + 1, y + 1, '#e8e2f0');
  P.px(x + 2, y, '#e3dccd');
  P.rect(x - 1, y + 2, 4, 1, '#ffd6e4');
  P.px(x, y, '#c98a55');
}

/** A slice of cake with its strawberry. */
function cake(P: Painter, x: number, y: number): void {
  P.rect(x, y + 1, 4, 3, '#fff4e8');
  P.rect(x, y + 2, 4, 1, '#f7a1b5');
  P.rect(x + 3, y + 1, 1, 3, '#ecd9c4');
  P.rect(x, y, 4, 1, '#ffd6e0');
  P.px(x + 1, y - 1, C.red);
  P.px(x + 2, y - 1, '#b4353f');
  P.px(x + 1, y - 2, C.leafLight);
}

function teddyPicnicFace(): Sprite {
  return sprite(30, 17, (P) => {
    // The blanket, its far edge a little narrower, a scalloped fringe on the near one.
    for (let y = 9; y < 16; y++) {
      const inset = Math.max(0, 11 - y);
      for (let x = inset; x < 30 - inset; x++) P.px(x, y, gingham(x, y));
    }
    for (let x = 0; x < 30; x++) P.px(x, 15, x % 2 ? '#f28aaf' : '#ffc0d6');
    for (let x = 0; x < 30; x += 2) P.px(x, 16, '#e0709a');
    // Two teddies sitting at each end, the tea set, a cake and cookies between them.
    teddy(P, 2, 1, BROWN_BEAR, null);
    teddy(P, 21, 1, PINK_BEAR, '#7ec4cf');
    teapot(P, 11, 7);
    teacup(P, 9, 12);
    teacup(P, 19, 11);
    cake(P, 15, 12);
    P.disc(21, 14, 1, '#ffffff');
    P.px(21, 14, '#e3ab66');
    P.px(20, 13, '#e3ab66');
  });
}

function teddyPicnicProfile(): Sprite {
  return sprite(14, 33, (P) => {
    for (let y = 8; y < 32; y++) for (let x = 0; x < 14; x++) P.px(x, y, gingham(x, y));
    for (let y = 8; y < 32; y++) P.px(13, y, y % 2 ? '#f28aaf' : '#e0709a');
    // The far teddy first, then the tea set, then the near one.
    teddy(P, 3, 0, PINK_BEAR, '#7ec4cf');
    teapot(P, 2, 14);
    cake(P, 8, 18);
    teacup(P, 9, 12);
    teacup(P, 1, 20);
    teddy(P, 3, 20, BROWN_BEAR, null);
  });
}

function fairyRing(frame: number): Sprite {
  const f = frame % 4;
  // The caps' spots glow and fade with the ring's breath.
  const SPOTS = ['#ffffff', '#fff6d0', '#fff0a8', '#fff6d0'];
  return sprite(30, 26, (P) => {
    const ring: [number, number][] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
      ring.push([Math.round(15 + Math.cos(a) * 12), Math.round(15 + Math.sin(a) * 8)]);
    }
    // A ring of moss under the mushrooms, clover leaves here and there.
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      const x = Math.round(15 + Math.cos(a) * 12);
      const y = Math.round(16 + Math.sin(a) * 8);
      P.px(x, y, i % 3 ? C.leafDark : C.leaf);
    }
    // Back of the ring first, so the near mushrooms stand in front.
    const caps: Three[] = [['#ff8a96', '#e0475b', '#b4353f'], LILAC, PINK, ['#ffd6a0', '#f5a55a', '#d07a2a'], SKY];
    ring.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => {
      if (i % 2 === 0) toadstool(P, x, y + 1, i % 4 === 0 || y > 18 ? 2 : 1, caps[i % caps.length], SPOTS[(f + i) % 4]);
      else {
        P.rect(x - 1, y + 1, 3, 1, C.leaf);
        P.px(x, y + 1, C.leafLight);
        P.px(x + 1, y, C.leafDark);
        flower(P, x, y - 1, [CREAM, YELLOW, SKY, PINK][i % 4]);
      }
    });
  }, true, 1, (P) => {
    // The magic in the middle: a soft lilac shimmer breathing, motes rising, a twinkle that grows and shrinks.
    const breath = [0, 1, 2, 1][f];
    const dust = mulberry32(5);
    for (let i = 0; i < 26; i++) {
      const x = 8 + Math.floor(dust() * 15);
      const y = 12 + Math.floor(dust() * 8);
      const d = ((x - 15) / 7.5) ** 2 + ((y - 15.5) / 3.8) ** 2;
      const phase = Math.floor(dust() * 4);
      if (d > 0.35 + breath * 0.3) continue;
      if ((phase + f) % 4 === 0) P.px(x, y, '#ffffff');
      else if ((phase + f) % 4 === 1) P.px(x, y, '#ecdcff');
    }
    const motes: readonly [number, number][] = [[11, 17], [19, 18], [15, 15], [9, 14], [21, 14]];
    motes.forEach(([x, y], i) => {
      const rise = (f + i) % 4;
      P.px(x + (rise === 2 ? 1 : 0), y - rise * 2, i % 2 ? '#fff6c8' : '#f3e4ff');
    });
    P.px(15, 11, SPARKLE);
    if (breath > 0) {
      P.px(14, 11, '#ffe9a0');
      P.px(16, 11, '#ffe9a0');
      P.px(15, 10, '#ffe9a0');
      P.px(15, 12, '#ffe9a0');
    }
    if (breath === 2) {
      P.px(13, 11, '#fff6c8');
      P.px(17, 11, '#fff6c8');
      P.px(15, 9, '#fff6c8');
    }
  });
}

/** The rainbow fountain: white marble, rainbow tiles, a rainbow arch between two clouds, rainbow water. */
function rainbowFountain(frame: number): Sprite {
  const f = frame % 6;
  const MARBLE: Tones = ['#ffffff', '#f4f0f8', '#ddd4e8', '#c4b8d4'];
  const WATER: Three = ['#bfe4fb', '#7cc0ea', '#5a9fd0'];
  return sprite(32, 41, (P) => {
    // The rainbow arch, from cloud to cloud above the bowl: each band lit on its upper left, a white glint along it.
    for (let y = 0; y <= 15; y++) {
      for (let x = 0; x < 32; x++) {
        const d = Math.hypot(x - 15.5, (y - 15) * 1.15);
        const band = Math.floor(13.6 - d);
        if (band < 0 || band >= 6 || y >= 15) continue;
        const side = x < 10 ? 0 : x > 22 ? 2 : 1;
        P.px(x, y, RAINBOW[band][y < 4 && side === 1 ? 0 : side]);
      }
    }
    for (let x = 6; x < 26; x++) {
      const y = Math.round(15 - Math.sqrt(Math.max(0, 13.1 ** 2 - (x - 15.5) ** 2)) / 1.15);
      if (x < 15 && y >= 0) P.px(x, y, '#ffffff');
    }
    // Two clouds, puffy, lit from the top left.
    for (const cx of [4, 27]) {
      ball(P, cx - 2, 15, 2, 2, ['#ffffff', '#f6f8fd', '#e3e9f4', '#cdd6e8']);
      ball(P, cx + 2, 15, 2.5, 2, ['#ffffff', '#f6f8fd', '#e3e9f4', '#cdd6e8']);
      ball(P, cx, 13, 3, 3, ['#ffffff', '#f6f8fd', '#e3e9f4', '#cdd6e8']);
      P.px(cx - 1, 11, '#ffffff');
    }
    // Basin wall: a tile of each of the six colours between pilasters, a gold band, a plinth.
    for (let x = 1; x < 32; x++) P.rect(x, 30, 1, 11, MARBLE[x < 4 ? 0 : x > 27 ? 2 : 1]);
    P.rect(1, 39, 31, 2, MARBLE[2]);
    P.rect(1, 40, 31, 1, MARBLE[3]);
    P.rect(1, 39, 6, 1, MARBLE[1]);
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 5;
      const col = RAINBOW[i];
      P.rect(x, 35, 3, 3, col[1]);
      P.rect(x, 35, 3, 1, col[0]);
      P.rect(x + 2, 36, 1, 2, col[2]);
      P.px(x, 35, '#ffffff');
      P.rect(x + 3, 34, 2, 5, MARBLE[i < 2 ? 1 : 2]);
      P.px(x + 3, 34, MARBLE[0]);
    }
    P.rect(1, 33, 31, 1, C.gold);
    P.rect(1, 33, 10, 1, C.goldLight);
    P.rect(24, 33, 8, 1, C.goldDark);
    // Rim and water, a light sheen on it.
    P.ellipse(16, 29, 15, 4, MARBLE[2]);
    P.ellipse(16, 28, 15, 4, MARBLE[1]);
    P.ellipse(15, 27, 14, 3, MARBLE[0]);
    P.ellipse(16, 29, 13, 3, C.gold);
    P.ellipse(16, 29, 12, 2, WATER[2]);
    P.ellipse(16, 28, 11, 2, WATER[1]);
    P.ellipse(12, 28, 5, 0, WATER[0]);
    // The column with its gold rings, the upper bowl with its scalloped underside.
    P.rect(13, 19, 6, 8, MARBLE[1]);
    P.rect(13, 19, 1, 8, MARBLE[0]);
    P.rect(17, 19, 2, 8, MARBLE[2]);
    P.rect(15, 23, 1, 3, MARBLE[2]);
    P.rect(13, 23, 6, 1, C.gold);
    P.px(13, 23, C.goldLight);
    P.rect(11, 26, 10, 2, MARBLE[2]);
    P.rect(11, 26, 10, 1, MARBLE[0]);
    P.rect(18, 26, 3, 2, MARBLE[3]);
    P.ellipse(16, 20, 8, 3, MARBLE[2]);
    for (let x = 9; x <= 23; x += 2) P.px(x, 22, MARBLE[3]);
    P.ellipse(16, 19, 8, 3, MARBLE[1]);
    P.rect(9, 18, 4, 1, MARBLE[0]);
    P.ellipse(16, 19, 7, 2, C.gold);
    P.ellipse(16, 19, 6, 1, WATER[1]);
    P.rect(13, 19, 3, 1, '#d6eefc');
    P.rect(15, 17, 2, 2, MARBLE[1]);
    P.px(15, 17, MARBLE[0]);
    twinkle(P, 2, 24);
    twinkle(P, 29, 22);
  }, true, 1, (P) => {
    // The water, light and never outlined. A jet in the middle with a bubbling crown.
    const crown = f % 3;
    P.rect(15, 13, 2, 4, WATER_MIST);
    P.px(16, 15 - (f % 2), '#ffffff');
    P.rect(14, 12 - (crown === 1 ? 1 : 0), 4, 1, WATER_MIST);
    P.px(13 - (crown === 2 ? 1 : 0), 13, WATER_MIST);
    P.px(18 + (crown === 2 ? 1 : 0), 13, WATER_MIST);
    P.px(15 + (crown === 0 ? 0 : 1), 11 - (crown === 1 ? 1 : 0), '#ffffff');
    // Falls from the bowl's lips to the basin: a pale stream, a bright drop running down it, every drop a colour.
    for (const side of [-1, 1] as const) {
      const path: [number, number][] = Array.from({ length: 7 }, (_, i) => [16 + side * (9 + Math.floor(i / 3)), 21 + i]);
      for (const [x, y] of path) P.px(x, y, '#a8d8f5');
      path.forEach(([x, y], i) => {
        if ((i + 6 - f) % 3 !== 0) return;
        const col = RAINBOW[(i + (side > 0 ? 3 : 0)) % 6][1];
        P.px(x, y, col);
        P.px(x - side, y, '#ffffff');
      });
      // Rings where it lands.
      const ringX = 16 + side * 11;
      if (f % 2 === 0) {
        P.px(ringX - 1, 28, '#e6f6ff');
        P.px(ringX + 1, 28, '#e6f6ff');
      } else P.px(ringX, 29, '#ffffff');
    }
    // Glints dancing on the basin.
    const glints: readonly [number, number][] = [[8, 29], [12, 30], [19, 30], [22, 28], [10, 27], [21, 31]];
    glints.forEach(([x, y], i) => {
      if ((i + f) % 3 === 0) P.rect(x, y, 2, 1, i % 2 ? '#ffffff' : RAINBOW[(i + f) % 6][0]);
    });
  });
}

// -----------------------------------------------
// RARE LOOKS OF THE EXISTING DECORATIONS (farmArtStyles merges them)
// -----------------------------------------------
// Swaps read the exact colours of the drawings: the hammock (farmArtDecor), the carriage and the roulotte (farmArtLot3),
// the treehouse (farmArtDecor). The extras draw on the face, in the sprite's pixels (margin included: drawing + 1).

const pairs = (from: readonly string[], to: readonly string[]): (readonly [string, string])[] => from.map((f, i) => [f, to[i]] as const);

/** A five-point gold star centred on x, y. */
function star(put: Put, x: number, y: number): void {
  for (const [dx, dy] of [[0, -2], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [-1, 2], [1, 2]] as const) put(x + dx, y + dy, C.gold);
  put(x, y - 1, C.goldLight);
  put(x - 1, y, C.goldLight);
  put(x + 1, y + 2, C.goldDark);
}

/** The hammock's cloth row on the face, x 6 to 23 of its drawing (farmArtDecor's hammock). */
const hammockRow = (x: number) => 8 + Math.round(5 * Math.sin((Math.PI * (x - 6)) / 17));

export const LOT4_SPECIAL_STYLE_RECIPES: Record<'rainbowHammock' | 'pumpkinCarriage' | 'circusRoulotte' | 'fairyTreehouse', DecorRecipe> = {
  // The hammock's four bands (yellow, pink, teal, cream) turn red, orange, yellow and green; blue and violet bands are
  // sewn under them on the face, with white tassels.
  rainbowHammock: {
    swaps: pairs(['#ffd84a', '#ff8fb8', '#7ec4cf', '#fff6e0'], ['#f27a7a', '#f7a95a', '#ffd84a', '#86c95e']),
    extra: (put) => {
      for (let x = 6; x <= 23; x++) {
        const y = hammockRow(x) + 1;
        put(x + 1, y + 4, '#79a3dc');
        put(x + 1, y + 5, '#b394e0');
        if (x % 2 === 0) put(x + 1, y + 6, '#ffffff');
      }
      put(7, hammockRow(6) + 1, '#ffc2c2');
      put(8, hammockRow(7) + 1, '#ffc2c2');
    },
  },
  // The white shell turns pumpkin orange, its pink ribs into grooves; on the face the crown becomes a green stalk with a
  // leaf and a curl, a vine with little leaves and yellow blossoms runs round its belt, more grooves on the pumpkin.
  pumpkinCarriage: {
    swaps: [
      ...pairs(['#ffffff', '#f6efe4', '#d8cbb6'], ['#ffc58a', '#f5953a', '#d06a1c']),
      ...pairs(['#ffc0d6', '#ff8fb8', '#e8789e'], ['#e8862e', '#fff1b0', '#c45a18']),
    ],
    extra: (put) => {
      // More grooves, above and below the window.
      for (let y = 5; y < 26; y++) {
        if (y > 8 && y < 18) continue;
        const dy = (y - 15) / 11;
        for (const k of [-4, 4]) put(24 + Math.round(k * Math.sqrt(Math.max(0, 1 - dy * dy))) + 1, y + 1, k < 0 ? '#e8862e' : '#d06a1c');
      }
      // The stalk and its leaf, where the crown was.
      for (const [x, y] of [[21, 1], [24, 0], [27, 1], [21, 2], [22, 2], [23, 2], [25, 2], [26, 2], [27, 2], [21, 3], [22, 3], [23, 3], [25, 3], [26, 3], [27, 3]] as const) put(x + 1, y + 1, '#5aa54a');
      for (const [x, y] of [[21, 2], [22, 2], [21, 3]] as const) put(x + 1, y + 1, '#7cc456');
      for (const [x, y] of [[26, 3], [27, 3], [27, 2]] as const) put(x + 1, y + 1, '#468a3b');
      for (const y of [0, 1, 2, 3, 4]) put(25, y + 1, y < 2 ? '#8a6a3a' : '#6e5230');
      put(26, 1, '#a8845a');
      for (const [x, y] of [[28, 0], [29, 0], [30, 1], [29, 2]] as const) put(x + 1, y + 1, '#5aa54a');
      // The vine round its belt.
      for (let x = 13; x < 36; x++) put(x + 1, 22, x % 3 === 1 ? '#7cc456' : '#5aa54a');
      for (let x = 13; x < 36; x += 3) {
        put(x + 2, 21, '#ffd84a');
        put(x + 3, 21, '#fff1b0');
        put(x + 2, 20, '#7cc456');
      }
      // Little curls on the shell.
      for (const [x, y] of [[13, 8], [14, 7], [15, 7], [16, 8], [33, 7], [34, 6], [35, 6], [36, 7]] as const) put(x + 1, y + 1, '#5aa54a');
    },
  },
  // Green walls in yellow with red stripes, the red roof brighter; on the face the roof is striped red and white like a
  // big top, a scalloped valance hangs under it, a gold star on top.
  circusRoulotte: {
    swaps: [
      ...pairs(['#8fd6b8', '#5fae8a', '#3f8a6a'], ['#fff1a0', '#ffd84a', '#e0475b']),
      ...pairs(['#f6a98a', '#de7a5c', '#bb5a42', '#9c4634'], ['#ff8a96', '#e0475b', '#b4353f', '#8f2a34']),
    ],
    extra: (put) => {
      for (let x = 4; x < 42; x++) {
        const t = (x - 23) / 19;
        const top = 2 + Math.round(t * t * 6);
        const white = Math.floor((x - 4) / 4) % 2 === 1;
        const tone = x < 10 ? 0 : x > 36 ? 2 : 1;
        const col = white ? ['#ffffff', '#fff6e8', '#eadcd0'][tone] : ['#ff8a96', '#e0475b', '#b4353f'][tone];
        for (let y = top + 1; y < 9; y++) put(x + 1, y + 1, col);
        // The scalloped valance under the gold edge.
        if (x > 5 && x < 40) {
          const k = (x - 6) % 4;
          put(x + 1, 11, k === 3 ? '#e0475b' : Math.floor((x - 6) / 4) % 2 ? '#ffffff' : '#e0475b');
          if (k === 1 || k === 2) put(x + 1, 12, Math.floor((x - 6) / 4) % 2 ? '#eadcd0' : '#b4353f');
        }
      }
      star(put, 18, 5);
      // A little pennant on the chimney.
      for (const [x, y, col] of [[35, 0, '#4f93c8'], [36, 0, '#4f93c8'], [37, 0, '#7cb4e0'], [35, 1, '#3f7fb3'], [36, 1, '#4f93c8']] as const) put(x + 1, y + 1, col);
    },
  },
  // Pastel blossom for leaves, pink tiles, pale wood, the bark mauve; a flower wreath for the tyre swing; strings of
  // fairy lights along the crown, glowing toadstools at its foot.
  fairyTreehouse: {
    swaps: [
      ...pairs([C.leafDark, C.leaf, C.leafLight, C.leafPale], ['#b58ee0', '#d6b8f5', '#f1e4ff', '#ffffff']),
      ...pairs(ROOF_RED, ['#fbc4d2', '#ec94ac', '#cc6e8a', '#a8526c']),
      ...pairs([C.woodLight, C.wood, C.woodDark, '#ad7645'], ['#fff6f8', '#f6dbe6', '#d6a9bc', '#e3bccb']),
      ...pairs([C.bark, '#a87050', C.barkDark], ['#9a6a7a', '#b88a98', '#7a4e60']),
      ...pairs(['#3f3331', '#6e5a58', IRON, ROSE, ROSE_DARK], ['#7cc456', '#5aa54a', '#c9a0c8', '#8fd0f0', '#5fa8d8']),
    ],
    touch: 'sparkle', touchOn: [C.leafDark, C.leaf, C.leafLight],
    extra: (put) => {
      // Two strings of fairy lights draped along the crown, a bulb every other pixel in turn gold, pink and blue.
      const BULBS = ['#ffe066', '#ff7eb6', '#7ec8f0'];
      const drape = (x0: number, x1: number, y0: number, sag: number) => {
        for (let x = x0; x <= x1; x++) {
          const t = (x - x0) / (x1 - x0);
          const y = Math.round(y0 + sag * Math.sin(Math.PI * t));
          put(x, y, (x - x0) % 2 ? '#8a6aa8' : BULBS[((x - x0) >> 1) % 3]);
        }
      };
      drape(3, 13, 26, 3);
      drape(33, 43, 26, 3);
      drape(10, 21, 12, 2);
      drape(26, 37, 12, 2);
      // Flowers round the swing's wreath.
      for (const [x, y, col] of [[7, 52, '#ff8fb8'], [10, 53, '#ffffff'], [8, 55, '#ffd84a'], [6, 54, '#ffffff']] as const) put(x + 1, y + 1, col);
      // Glowing toadstools among the roots.
      for (const [x, cap] of [[12, '#c9a8f0'], [35, '#ff9ec4']] as const) {
        put(x, 63, '#f6ecd8');
        put(x, 64, '#f6ecd8');
        put(x - 1, 62, cap);
        put(x, 62, cap);
        put(x + 1, 62, cap);
        put(x, 61, cap);
        put(x - 1, 61, '#ffffff');
      }
    },
    glows: [{ x: 18, y: 23, r: 18 }, { x: 8, y: 28, r: 10 }, { x: 38, y: 28, r: 10 }, { x: 16, y: 14, r: 8 }, { x: 31, y: 14, r: 8 }],
    glowTint: '220, 180, 255',
  },
};
