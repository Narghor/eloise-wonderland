import type { Lot4DecorId } from './data/types';
import { C, OUTLINE, sprite } from './farmPaint';
import type { DecorAnimation, Painter, Sprite, View } from './farmPaint';
import type { Glow } from './farmArtDecor';
import type { DecorRecipe } from './farmArtStyles';

// -----------------------------------------------
// LEVELS 31 TO 39: THE SHOP'S DECORATIONS (docs/ferme.md 30)
// -----------------------------------------------
// Same recipe as farmArtDecor and farmArtLot3: one light from the top left, three or four tones per material, the
// dark outline added by `sprite`. A piece stands on the bottom row of its footprint and may rise above it; its width
// stays within the footprint. Levels 40 to 49 are drawn in farmArtLot4Decor2; the brick path is in farmArtDecor.

export type Lot4DecorA = Extract<Lot4DecorId,
  | 'peonyBed' | 'potatoSacks' | 'birdFeeder' | 'hollyhocks' | 'topiaryAlpaca' | 'lemonadeStand' | 'weepingWillow'
  | 'pinwheels' | 'trampoline' | 'forgetMeNots' | 'unicornStatue' | 'strawSkep' | 'sakura' | 'stoneLantern' | 'wisteria'
  | 'pumpkinPile'>;

const LOT4A_IDS = new Set<string>([
  'peonyBed', 'potatoSacks', 'birdFeeder', 'hollyhocks', 'topiaryAlpaca', 'lemonadeStand', 'weepingWillow', 'pinwheels',
  'trampoline', 'forgetMeNots', 'unicornStatue', 'strawSkep', 'sakura', 'stoneLantern', 'wisteria', 'pumpkinPile',
] satisfies Lot4DecorA[]);

export function isLot4DecorA(id: string): id is Lot4DecorA {
  return LOT4A_IDS.has(id);
}

/** Seen the same from every side: one drawing for both views (mirrored when turned the other way). */
export const LOT4A_SYMMETRIC: ReadonlySet<Lot4DecorA> = new Set<Lot4DecorA>([
  'peonyBed', 'potatoSacks', 'birdFeeder', 'hollyhocks', 'topiaryAlpaca', 'weepingWillow', 'pinwheels', 'trampoline',
  'forgetMeNots', 'unicornStatue', 'strawSkep', 'sakura', 'stoneLantern', 'pumpkinPile',
]);

/**
 * The pieces that move, and how (DecorAnimation): lot4DecorA(id, view, frame) draws each frame. The unicorn's mane
 * and tail ripple and a glint climbs its horn; the pinwheels spin; the willow's strands sway; the blue tit pecks.
 */
export const LOT4A_ANIMATIONS: Partial<Record<Lot4DecorA, DecorAnimation>> = {
  unicornStatue: { frames: 4, ms: 200 },
  pinwheels: { frames: 4, ms: 140 },
  weepingWillow: { frames: 4, ms: 420 },
  birdFeeder: { frames: 6, ms: 230 },
};

export function lot4DecorA(id: Lot4DecorA, view: View, frame = 0): Sprite {
  const face = view === 'face';
  const f = Math.max(0, Math.floor(frame));
  switch (id) {
    case 'peonyBed': return peonyBed();
    case 'potatoSacks': return potatoSacks();
    case 'birdFeeder': return birdFeeder(f);
    case 'hollyhocks': return hollyhocks();
    case 'topiaryAlpaca': return topiaryAlpaca();
    case 'lemonadeStand': return face ? lemonadeStandFace() : lemonadeStandProfile();
    case 'weepingWillow': return weepingWillow(f);
    case 'pinwheels': return pinwheels(f);
    case 'trampoline': return trampoline();
    case 'forgetMeNots': return forgetMeNots();
    case 'unicornStatue': return unicornStatue(f);
    case 'strawSkep': return strawSkep();
    case 'sakura': return sakura();
    case 'stoneLantern': return stoneLantern();
    case 'wisteria': return face ? wisteriaFace() : wisteriaProfile();
    case 'pumpkinPile': return pumpkinPile();
    default: {
      const unknown: never = id;
      throw new Error(`no drawing for ${String(unknown)}`);
    }
  }
}

/** Where a decoration of levels 31 to 39 glows at night; empty for most. */
export function lot4GlowsA(id: Lot4DecorA, _view: View): Glow[] {
  switch (id) {
    case 'stoneLantern': return [{ x: 7, y: 11, r: 20 }];
    default: return [];
  }
}

// -----------------------------------------------
// SHARED PIECES AND COLOURS
// -----------------------------------------------

type Three = readonly [string, string, string];
type Inside = (x: number, y: number) => boolean;

/** Base, light, dark of a flower. */
const PEONY_PINK: Three = ['#ff9ec0', '#ffd0e2', '#e8789e'];
const PEONY_WHITE: Three = ['#fff4f2', '#ffffff', '#ead6dc'];
const PEONY_CORAL: Three = ['#ff8f86', '#ffc4bc', '#e0645e'];
const FORGET: Three = ['#7ea4e6', '#b9d0f7', '#5d80c4'];
const BURLAP = ['#ecd3a6', '#d6b47e', '#b48f5c', '#8f6e44'] as const;
/** Light, base, dark of a potato, and the dimple of its eyes. */
const POTATO = ['#f6c886', '#dc9a55', '#b06d36', '#8a5228'] as const;
const TERRACOTTA = ['#f0a074', '#d97a4f', '#b45c3a'] as const;
/** The marble of the unicorn, warm white. */
const MARBLE = ['#fdfaf5', '#ebe5db', '#cfc6b9'] as const;
/** The unicorn's mane and tail: four pale tints, each one band of the rainbow in its style. */
const MANE = ['#fbe0ec', '#ece0fa', '#dde8f8', '#f8eed6'] as const;
const LEMON = ['#fff3a0', '#ffd84a', '#e8b12a'] as const;
const STRIPE_YELLOW = ['#fff1a0', '#ffd84a', '#e8b12a'] as const;
const STRIPE_WHITE = ['#ffffff', '#fbf4e4', '#e8dcc4'] as const;
/** The willow's own greens, palest to deepest: its autumn look swaps exactly these. */
const WILLOW = ['#cfe79a', '#a6cc66', '#83ad48', '#628a36', '#4d7129'] as const;
/** The cherry blossom, light to deep, and the white of its petals. */
const SAKURA = ['#ffe6ef', '#fbc2d6', '#f09ab9', '#d77a9c'] as const;
const SAKURA_BARK = ['#8a6058', '#6e4a44', '#563934'] as const;
/** The wisteria's flowers, light to deep. */
const WISTERIA = ['#ead8fb', '#c9a6ee', '#a17ad6', '#7d58b6'] as const;
const STONE = ['#d9d6cf', '#b8b3aa', '#948e84', '#77716a'] as const;
const MOSS = ['#a6c45a', '#8fae4a'] as const;
/** The trampoline's pads and its mat: its starry look swaps exactly these. */
const PAD_A = ['#ffb3cc', '#ff8fb8', '#e06a96'] as const;
const PAD_B = ['#fff1a0', '#ffd84a', '#e8b12a'] as const;
const MAT = ['#7484ad', '#56648c', '#434f72'] as const;
const FRAME_BLUE = ['#9cc8ef', '#5b86b8', '#45699a'] as const;
const GRAIN = '#b07a48';
const GLASS = ['#eef8fb', '#d4ecf2', '#b8d6e0'] as const;

/** A column of wood: lit on the left, shaded on the right, a streak of grain down a wide one. */
function woodPost(P: Painter, x: number, y: number, w: number, h: number): void {
  P.rect(x, y, w, h, C.wood);
  P.rect(x, y, 1, h, C.woodLight);
  P.rect(x + w - 1, y, 1, h, C.woodDark);
  for (let k = y + 3; k < y + h - 2; k += 7) {
    P.px(x + (w > 2 ? 1 : 0), k, w > 2 ? GRAIN : C.wood);
    if (w > 2) P.px(x + 1, k + 1, GRAIN);
  }
}

/**
 * A shape filled pixel by pixel: `tone` gets each pixel and its rim, -1 on the lit top and left edge, 1 on the shaded
 * bottom and right edge, 0 inside.
 */
function fillShape(P: Painter, x0: number, y0: number, x1: number, y1: number, inside: Inside, tone: (x: number, y: number, rim: number) => string): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      const rim = !inside(x + 1, y) || !inside(x, y + 1) ? 1 : !inside(x - 1, y) || !inside(x, y - 1) ? -1 : 0;
      P.px(x, y, tone(x, y, rim));
    }
  }
}

const inEllipse = (cx: number, cy: number, rx: number, ry: number): Inside => (x, y) => ((x - cx) * (x - cx)) / ((rx + 0.45) * (rx + 0.45)) + ((y - cy) * (y - cy)) / ((ry + 0.45) * (ry + 0.45)) <= 1;

/** A mound of soil with a border of little stones, its middle at (cx, y). */
function soilMound(P: Painter, cx: number, y: number, rx: number): void {
  P.ellipse(cx, y + 1, rx, 2, C.soilDark);
  P.ellipse(cx - 1, y, rx - 1, 1, C.soil);
  for (let x = cx - rx + 2; x < cx + rx - 2; x += 3) P.px(x, y + 1, C.soilLight);
  P.px(cx - 3, y, C.soilLight);
  for (let x = cx - rx + 1; x < cx + rx - 1; x += 3) {
    P.px(x, y + 3, C.greyLight);
    P.px(x + 1, y + 3, C.grey);
  }
}

/** A round clump of leaves, lit on its top left, a vein or two showing. */
function leafClump(P: Painter, x: number, y: number, rx: number, ry: number): void {
  P.ellipse(x, y, rx, ry, C.leafDark);
  P.ellipse(x - 1, y - 1, Math.max(1, rx - 1), Math.max(0, ry - 1), C.leaf);
  P.px(x - Math.ceil(rx / 2), y - ry, C.leafLight);
  P.px(x - Math.ceil(rx / 2) + 1, y - ry + 1, C.leafLight);
  for (let i = -rx + 2; i < rx - 1; i += 3) P.px(x + i, y, C.leafDark);
}

/** A small flower: a cross of petals around a heart. */
function bloom(P: Painter, x: number, y: number, [base, light, dark]: Three, heart: string = C.gold): void {
  P.px(x - 1, y, light);
  P.px(x + 1, y, base);
  P.px(x, y - 1, light);
  P.px(x, y + 1, dark);
  P.px(x, y, heart);
}

/** A tuft of grass under a piece. */
function tuft(P: Painter, x: number, y: number): void {
  P.px(x, y, C.leafDark);
  P.px(x + 1, y - 1, C.leaf);
  P.px(x + 2, y, C.leafDark);
  P.px(x - 1, y - 1, C.leafLight);
}

// -----------------------------------------------
// FLOWERS AND THE KITCHEN GARDEN
// -----------------------------------------------

/** A big round peony: a ruffled cup of petals, curls of shade inside, a glint on its top left. */
const PEONY_ROWS = [
  '..bbb..',
  '.blwlb.',
  'bllllbd',
  'bldcdbd',
  'blbdbdd',
  '.bbbdd.',
  '..ddd..',
];

function peony(P: Painter, cx: number, cy: number, [base, light, dark]: Three, heart: string): void {
  P.map(cx - 3, cy - 3, PEONY_ROWS, { l: light, b: base, d: dark, w: '#ffffff', c: heart });
}

function peonyBed(): Sprite {
  return sprite(14, 15, (P) => {
    soilMound(P, 7, 11, 7);
    leafClump(P, 3, 9, 3, 2);
    leafClump(P, 11, 9, 3, 2);
    leafClump(P, 7, 10, 4, 2);
    // Pointed leaves sticking out from under the flowers.
    for (const [x, y, c] of [[0, 8, C.leaf], [13, 8, C.leafDark], [0, 7, C.leafLight], [13, 10, C.leafDark], [6, 8, C.leafDark]] as const) P.px(x, y, c);
    peony(P, 7, 3, PEONY_CORAL, '#c94f4c');
    peony(P, 3, 6, PEONY_PINK, '#d0607f');
    peony(P, 10, 7, PEONY_WHITE, '#f2d47a');
    // A bud still closed on its stem.
    P.px(12, 3, C.leafDark);
    P.px(12, 2, C.leaf);
    P.px(12, 1, PEONY_PINK[0]);
    P.px(13, 2, C.leafLight);
    P.px(12, 0, PEONY_PINK[1]);
    // A ladybird on a leaf, and a fallen petal.
    P.px(1, 10, '#e0475b');
    P.px(2, 10, '#c43448');
    P.px(0, 10, OUTLINE);
    P.px(13, 12, PEONY_PINK[1]);
  });
}

/** A hollyhock's open cup: ruffled petals around a pale heart. */
const HOLLY_CUP = ['.llb.', 'lbhbd', '.bdd.'];

/** A big rough leaf at the foot of a plant: lit on its top left, a vein down its middle. */
function broadLeaf(P: Painter, cx: number, cy: number, rx: number, ry: number): void {
  fillShape(P, cx - rx, cy - ry, cx + rx, cy + ry, inEllipse(cx, cy, rx, ry), (x, y, rim) => (rim > 0 ? C.leafDark : rim < 0 ? C.leafLight : (x === cx || y === cy) && x !== cx - rx ? C.leafDark : C.leaf));
}

/** Spikes of hollyhocks, taller than a child, open from the foot up. */
function hollyhocks(): Sprite {
  const spikes: [number, number, Three][] = [[7, 1, ['#fff4f0', '#ffffff', '#ecd2d6']], [3, 6, PEONY_PINK], [11, 8, ['#e8608c', '#ff9ec0', '#b8406a']]];
  return sprite(14, 33, (P) => {
    for (const [x, top, tones] of spikes) {
      P.line(x, 30, x, top + 1, C.leafDark);
      // Buds at the tip, the first colour showing lower down.
      P.px(x, top, C.leafLight);
      P.px(x, top + 1, C.leaf);
      P.px(x - 1, top + 2, C.leafLight);
      P.px(x + 1, top + 2, tones[0]);
      P.px(x, top + 3, tones[1]);
      P.px(x - 1, top + 4, tones[0]);
      P.px(x + 1, top + 4, C.leaf);
      // Open cups down the stem, a leaf between two, on alternate sides.
      let i = 0;
      for (let y = top + 6; y <= 27; y += 4) {
        P.map(x - 2, y - 1, HOLLY_CUP, { l: tones[1], b: tones[0], d: tones[2], h: '#fff1a0' });
        P.px(i % 2 ? x + 1 : x - 1, y + 2, i % 2 ? C.leafDark : C.leaf);
        i++;
      }
    }
    // The big rough leaves at the foot, veined.
    broadLeaf(P, 3, 30, 3, 2);
    broadLeaf(P, 10, 30, 3, 2);
    broadLeaf(P, 7, 31, 3, 1);
    P.px(0, 28, C.leafLight);
    P.px(13, 29, C.leaf);
  });
}

function forgetMeNots(): Sprite {
  return sprite(14, 12, (P) => {
    // A cushion of little oval leaves.
    fillShape(P, 0, 4, 13, 11, (x, y) => ((x - 7) * (x - 7)) / 54 + ((y - 9) * (y - 9)) / 10 <= 1, (x, y, rim) => {
      if (rim > 0) return C.leafDark;
      if (rim < 0) return C.leafLight;
      return (x * 3 + y * 5) % 7 === 0 ? C.leafDark : (x + y * 3) % 5 === 0 ? C.leafLight : C.leaf;
    });
    for (const [x, y] of [[0, 8], [13, 9], [3, 6], [11, 6]] as const) P.px(x, y, C.leaf);
    // Pink buds that turn blue as they open.
    for (const [x, y] of [[4, 2], [11, 3], [1, 5], [8, 5]] as const) {
      P.px(x, y, '#f4b6cc');
      P.px(x, y + 1, C.leafDark);
    }
    for (const [x, y] of [[2, 7], [5, 4], [9, 3], [12, 6], [7, 7], [4, 9], [10, 9], [1, 10], [13, 10], [7, 10]] as const) bloom(P, x, y, FORGET, '#ffe14a');
    // A white one among the blue.
    bloom(P, 7, 1, ['#f4f6ff', '#ffffff', '#d6dcef'], '#ffe14a');
  });
}

/** A ribbed pumpkin, lit on its top left: each rib catches the light on its left and dips into a groove on its right. */
function pumpkin(P: Painter, cx: number, cy: number, rx: number, ry: number, [light, base, dark]: Three, ribs: number): void {
  fillShape(P, cx - rx, cy - ry, cx + rx, cy + ry, inEllipse(cx, cy, rx, ry), (x, y, rim) => {
    if (rim > 0) return dark;
    const u = (x - cx) / (rx + 0.5);
    const v = (y - cy) / (ry + 0.5);
    const lon = Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(Math.max(0.05, 1 - v * v)))));
    const s = (lon / Math.PI + 0.5) * ribs;
    const frac = s - Math.floor(s);
    if (frac > 0.78) return dark;
    if (rim < 0 || (frac < 0.4 && u + v < 0.1)) return light;
    return base;
  });
}

function pumpkinStem(P: Painter, x: number, y: number, curlRight: boolean): void {
  P.px(x, y, '#6b8a3a');
  P.px(x, y - 1, '#86a64a');
  P.px(x + (curlRight ? 1 : -1), y - 2, '#86a64a');
}

function pumpkinPile(): Sprite {
  return sprite(14, 15, (P) => {
    // A bed of straw, its strands sticking out.
    P.ellipse(7, 13, 7, 1, C.strawDark);
    P.rect(1, 12, 4, 1, C.straw);
    P.rect(9, 13, 4, 1, C.strawLight);
    for (const [x, y] of [[0, 12], [13, 12], [6, 14], [11, 14]] as const) P.px(x, y, C.straw);
    pumpkin(P, 7, 5, 3, 2, ['#fff1a0', '#f2c94c', '#d9a339'], 4);
    pumpkin(P, 4, 10, 4, 3, ['#ffb36a', '#f08a2b', '#c45a18'], 5);
    pumpkin(P, 10, 11, 3, 2, ['#ffffff', '#f2ece0', '#d6ccb8'], 4);
    pumpkinStem(P, 7, 2, true);
    pumpkinStem(P, 4, 6, false);
    pumpkinStem(P, 10, 8, true);
    // A leaf and a curl of vine on the top one.
    P.px(9, 2, C.leaf);
    P.px(10, 2, C.leafDark);
    P.px(9, 1, C.leafLight);
    P.px(12, 4, '#86a64a');
    P.px(12, 3, '#86a64a');
    P.px(11, 2, '#86a64a');
  });
}

/** A potato: lumpy, lit on its top left, an eye or two. */
function potato(P: Painter, x: number, y: number): void {
  P.map(x, y, ['lbb.', 'beBd', '.dd.'], { l: POTATO[0], b: POTATO[1], B: POTATO[1], d: POTATO[2], e: POTATO[3] });
}

/** Two burlap sacks: one tied standing, one open on its side, potatoes spilling out. */
function potatoSacks(): Sprite {
  // Burlap: three tones from the light, a weave of darker stitches, its rim in deep shade.
  const burlap = (lit: number, shade: number) => (x: number, y: number, rim: number) => {
    if (rim > 0) return BURLAP[3];
    let t = x <= lit ? 0 : x >= shade ? 2 : 1;
    if (rim < 0 && t > 0) t--;
    if ((x + y) % 4 === 0 && y % 2 === 0 && rim === 0) t = Math.min(3, t + 1);
    return BURLAP[t];
  };
  return sprite(14, 20, (P) => {
    // The standing sack at the back, its neck tied with a red string.
    fillShape(P, 5, 6, 13, 18, (x, y) => y >= 6 && inEllipse(9, 12, 4, 6)(x, y), burlap(6, 11));
    P.map(7, 2, ['.BBB.', 'CBBBA', '.BBA.'], { A: BURLAP[2], B: BURLAP[1], C: BURLAP[0] });
    P.px(8, 2, BURLAP[0]);
    P.px(10, 2, BURLAP[2]);
    P.rect(8, 5, 3, 1, '#b04a3a');
    P.px(8, 5, '#d0604a');
    P.px(11, 6, '#b04a3a');
    P.px(12, 7, '#d0604a');
    // Folds down its side.
    for (const y of [8, 9, 14, 15]) P.px(7, y, BURLAP[2]);
    // A stamp on it: a red heart.
    P.rect(8, 11, 1, 1, '#e0475b');
    P.rect(10, 11, 1, 1, '#e0475b');
    P.rect(8, 12, 3, 1, '#e0475b');
    P.px(9, 13, '#e0475b');
    // The open sack in front, its mouth rolled down and full of potatoes.
    fillShape(P, 0, 12, 8, 19, (x, y) => y >= 12 && inEllipse(4, 15, 4, 4)(x, y), burlap(2, 6));
    P.rect(1, 11, 7, 1, BURLAP[0]);
    P.rect(2, 12, 5, 1, BURLAP[3]);
    P.px(7, 11, BURLAP[2]);
    potato(P, 1, 9);
    potato(P, 4, 8);
    potato(P, 3, 10);
    // Some rolled out on the grass, one already sprouting.
    potato(P, 7, 17);
    potato(P, 10, 16);
    P.px(11, 15, C.leafLight);
    tuft(P, 13, 19);
  });
}

// -----------------------------------------------
// GARDEN PIECES
// -----------------------------------------------

const TIT = { cap: '#5d80c4', capDark: '#4d6fae', wing: '#7ea4e6', back: '#9ccf8a', belly: '#ffd84a', bellyDark: '#e8b12a', cheek: '#ffffff', beak: '#5b4a48' };

/** A little wooden feeder on its post, under a red tiled roof, a blue tit pecking at the seeds on the tray. */
function birdFeeder(frame: number): Sprite {
  // Frames 1 and 3 peck; the rest look about.
  const pecking = frame === 1 || frame === 3;
  return sprite(14, 30, (P) => {
    // The post, its two braces under the tray, the cross foot.
    woodPost(P, 6, 12, 2, 16);
    P.px(6, 19, GRAIN);
    P.line(3, 12, 5, 14, C.wood);
    P.line(10, 12, 8, 14, C.woodDark);
    P.rect(3, 27, 8, 3, C.woodDark);
    P.rect(3, 27, 8, 1, C.wood);
    P.px(3, 27, C.woodLight);
    // The gable roof: its left slope in the light, its right one in shade, rows of scalloped tiles.
    for (let i = 0; i < 5; i++) {
      const x = 5 - i;
      const w = 4 + 2 * i;
      P.rect(x, i, w / 2, 1, C.roof);
      P.rect(7, i, w / 2, 1, C.roofDark);
      P.px(x, i, C.roofLight);
    }
    P.rect(5, 0, 2, 1, C.roofLight);
    for (const [y, from] of [[2, 4], [4, 2]] as const) {
      for (let x = from; x < 14 - from; x += 3) P.px(x, y, x < 7 ? C.roofDark : '#9c3a42');
    }
    P.rect(0, 5, 14, 1, '#9c3a42');
    P.rect(0, 5, 7, 1, C.roofDark);
    // The feeder's back in shade, planked, posts at its corners.
    P.rect(2, 6, 10, 4, '#8a5a35');
    for (const x of [5, 8]) P.rect(x, 6, 1, 4, '#7a4b2d');
    P.rect(2, 6, 10, 1, '#6e4428');
    P.rect(2, 6, 1, 4, C.wood);
    P.rect(11, 6, 1, 4, C.woodDark);
    // The tray, its lip, a heap of seeds on it.
    P.rect(1, 10, 12, 2, C.wood);
    P.rect(1, 10, 12, 1, C.woodLight);
    P.px(1, 9, C.woodLight);
    P.px(12, 9, C.wood);
    P.rect(12, 10, 1, 2, C.woodDark);
    P.px(4, 8, C.goldLight);
    P.px(5, 8, C.gold);
    P.rect(3, 9, 4, 1, C.gold);
    P.px(3, 9, C.goldLight);
    P.px(6, 9, C.goldDark);
    P.px(8, 9, C.goldLight);
    P.px(10, 9, C.goldDark);
    // The blue tit: blue cap, white cheek, yellow belly, blue wings.
    if (!pecking) {
      P.px(9, 6, TIT.cap);
      P.px(10, 6, TIT.capDark);
      P.px(8, 7, TIT.beak);
      P.px(9, 7, OUTLINE);
      P.px(10, 7, TIT.cheek);
      P.px(11, 7, TIT.back);
      P.px(9, 8, TIT.belly);
      P.px(10, 8, TIT.belly);
      P.px(11, 8, TIT.wing);
      P.px(12, 8, frame === 5 ? TIT.cap : TIT.capDark);
      P.px(9, 9, TIT.bellyDark);
      P.px(10, 9, TIT.belly);
      P.px(11, 9, TIT.cap);
      P.px(12, 9, TIT.capDark);
      if (frame === 5) P.px(13, 7, TIT.capDark);
    } else {
      P.px(11, 7, TIT.back);
      P.px(12, 7, TIT.capDark);
      P.px(8, 8, TIT.cap);
      P.px(9, 8, TIT.capDark);
      P.px(10, 8, TIT.back);
      P.px(11, 8, TIT.wing);
      P.px(7, 9, TIT.beak);
      P.px(8, 9, OUTLINE);
      P.px(9, 9, TIT.cheek);
      P.px(10, 9, TIT.belly);
      P.px(11, 9, TIT.cap);
      P.px(12, 8, TIT.capDark);
    }
    // Seeds dropped on the foot, grass around it.
    P.px(5, 27, C.goldLight);
    P.px(9, 28, C.gold);
    tuft(P, 1, 29);
    tuft(P, 12, 29);
  });
}

/** The clipped alpaca, facing left: banana ears, a fluffy head, a long neck, a round body, four legs, a pompom tail. */
const ALPACA_ROWS = [
  '..#.#.........',
  '..#.#.........',
  '.#####........',
  '######........',
  '######........',
  '#####.........',
  '.####.........',
  '..###.........',
  '..###.........',
  '..###.........',
  '..####.....##.',
  '..##########.#',
  '..###########.',
  '..###########.',
  '...#########..',
  '...##.##.##.#.',
  '...##.##.##.##',
  '...##.##.##.##',
  '...##.##.##.##',
  '...##.##.##.##',
];

/** An alpaca in clipped box on a terracotta pot, a red-and-yellow blanket on its back. */
function topiaryAlpaca(): Sprite {
  const alpaca: Inside = (x, y) => ALPACA_ROWS[y]?.[x] === '#';
  return sprite(14, 27, (P) => {
    // The pot: a rolled rim, soil inside, a band of white dots, lit on its left.
    P.rect(2, 20, 10, 1, TERRACOTTA[0]);
    P.rect(3, 20, 8, 1, C.soilDark);
    P.rect(2, 21, 10, 1, TERRACOTTA[1]);
    P.px(2, 21, TERRACOTTA[0]);
    P.px(11, 21, TERRACOTTA[2]);
    P.rect(3, 22, 8, 1, TERRACOTTA[2]);
    for (let y = 23; y < 27; y++) {
      const inset = y === 26 ? 1 : 0;
      P.rect(3 + inset, y, 8 - 2 * inset, 1, TERRACOTTA[1]);
      P.px(3 + inset, y, TERRACOTTA[0]);
      P.px(4 + inset, y, TERRACOTTA[0]);
      P.rect(9 - inset, y, 2, 1, TERRACOTTA[2]);
    }
    for (let x = 4; x < 10; x += 2) P.px(x, 24, '#fbe1cf');
    // The clipped box: lit rim on the top left, small leaves all over.
    fillShape(P, 0, 0, 13, 19, alpaca, (x, y, rim) => {
      if (rim > 0) return C.leafDark;
      if (rim < 0) return C.leafLight;
      if ((x * 5 + y * 3) % 7 === 0) return C.leafDark;
      if ((x * 3 + y * 7) % 11 === 0) return C.leafPale;
      return C.leaf;
    });
    // The eye, the mouth, a flower tucked behind its ear.
    P.px(2, 3, OUTLINE);
    P.px(0, 5, C.leafDark);
    P.px(5, 1, '#ff9ec0');
    P.px(6, 2, '#ff9ec0');
    P.px(5, 2, '#ffd84a');
    // The blanket, striped, a fringe of tassels.
    P.rect(6, 11, 5, 3, '#e0475b');
    P.rect(6, 12, 5, 1, '#ffd84a');
    P.px(6, 11, '#ff8a96');
    P.px(7, 11, '#ff8a96');
    P.px(10, 11, '#b4353f');
    P.px(10, 13, '#b4353f');
    for (const x of [6, 8, 10]) P.px(x, 14, '#ffd84a');
  });
}

type Two = readonly [string, string];

/** Paper pinwheels on sticks of three heights, stuck in a tuft of grass; each turns, two colours by turns. */
const PINWHEEL_COLOURS: readonly (readonly [Two, Two])[] = [
  [['#7ea4e6', '#5d80c4'], ['#8fd6b8', '#62b394']],
  [['#ff8fb8', '#e06a96'], ['#ffd84a', '#e8b12a']],
  [['#ffd84a', '#e8b12a'], ['#c9a6ee', '#a17ad6']],
];

/** One pinwheel at a step of its turn: even steps square, odd ones turned an eighth; every two steps a quarter turn. */
function pinwheel(P: Painter, cx: number, cy: number, step: number, [a, b]: readonly [Two, Two]): void {
  const diagonal = step % 2 === 1;
  // The blade pointing up (or up-right), each pixel turned a quarter for the three others.
  const main = diagonal ? [[1, -1], [2, -2]] : [[0, -1], [0, -2]];
  const fold = diagonal ? [2, -1] : [1, -2];
  const turn = ([x, y]: readonly number[], k: number): [number, number] => {
    let p: [number, number] = [x, y];
    for (let i = 0; i < k; i++) p = [-p[1], p[0]];
    return p;
  };
  for (let k = 0; k < 4; k++) {
    const [light, dark] = (k + (step >> 1)) % 2 === 0 ? a : b;
    for (const m of main) {
      const [x, y] = turn(m, k);
      P.px(cx + x, cy + y, light);
    }
    const [x, y] = turn(fold, k);
    P.px(cx + x, cy + y, dark);
  }
  P.px(cx, cy, '#ffffff');
}

function pinwheels(frame: number): Sprite {
  const wheels = [[3, 10], [7, 4], [10, 13]] as const;
  return sprite(13, 25, (P) => {
    for (const [x, top] of wheels) {
      P.line(x, 23, x, top + 1, C.woodLight);
      P.px(x, 23, C.wood);
      P.px(x, top + 4, C.wood);
    }
    // The tuft of grass, two little flowers in it.
    P.ellipse(6, 23, 6, 1, C.leafDark);
    P.ellipse(6, 22, 5, 1, C.leaf);
    for (const [x, y, c] of [[2, 21, C.leafLight], [9, 21, C.leafLight], [5, 20, C.leaf], [11, 21, C.leaf], [1, 22, C.leafLight]] as const) P.px(x, y, c);
    P.px(0, 22, '#ff8fb8');
    P.px(12, 22, '#ffd84a');
    // Each wheel a step apart from the next, so they never turn in step.
    wheels.forEach(([x, y], i) => pinwheel(P, x, y, (frame + i) % 4, PINWHEEL_COLOURS[i]));
  });
}

/** A round trampoline on its legs: coloured pads all round the mat, springs under them. */
function trampoline(): Sprite {
  const cx = 15;
  const cy = 10;
  return sprite(30, 20, (P) => {
    // The legs, bent like a W, lit on their left, rubber feet.
    for (const [a, b] of [[3, 9], [20, 26]] as const) {
      P.rect(a, 13, 1, 5, FRAME_BLUE[1]);
      P.rect(b, 13, 1, 5, FRAME_BLUE[2]);
      P.rect(a, 18, b - a + 1, 1, FRAME_BLUE[2]);
      P.rect(a + 1, 17, b - a - 1, 1, FRAME_BLUE[1]);
      P.px(a + 1, 17, FRAME_BLUE[0]);
      P.px(a, 19, OUTLINE);
      P.px(b, 19, OUTLINE);
    }
    // The steel ring, lit along its far rim.
    fillShape(P, cx - 14, cy - 6, cx + 14, cy + 6, inEllipse(cx, cy, 14, 6), (_x, _y, rim) => (rim < 0 ? FRAME_BLUE[0] : rim > 0 ? FRAME_BLUE[2] : FRAME_BLUE[1]));
    // The pads by twelfths of a turn, each stitched to the next, lit on the far side.
    for (let y = -6; y <= 6; y++) {
      for (let x = -14; x <= 14; x++) {
        const outer = (x * x) / (13.45 * 13.45) + (y * y) / (5.45 * 5.45);
        const inner = (x * x) / (10.45 * 10.45) + (y * y) / (3.45 * 3.45);
        if (outer > 1 || inner <= 1) continue;
        const a = Math.atan2(y * 2.3, x);
        const s = ((a + Math.PI) / (2 * Math.PI)) * 12;
        const pad = Math.floor(s) % 2 ? PAD_A : PAD_B;
        const seam = s - Math.floor(s) < 0.09;
        const t = seam ? 2 : y < -2 ? 0 : y > 2 ? 2 : 1;
        P.px(cx + x, cy + y, pad[t]);
      }
    }
    // The mat: in the shade of the pads along its far edge, a sheen on its left.
    const mat = inEllipse(cx, cy, 10, 3);
    fillShape(P, cx - 10, cy - 3, cx + 10, cy + 3, mat, (x, y) => {
      if (!mat(x, y - 1)) return MAT[2];
      if (inEllipse(cx - 3, cy - 1, 5, 1)(x, y)) return MAT[0];
      if (y >= cy + 2 && x > cx + 1) return MAT[2];
      return MAT[1];
    });
    // The front edge of the ring, its shade, and glints on the steel.
    for (let x = -12; x <= 12; x++) P.px(cx + x, cy + Math.round(6 * Math.sqrt(1 - (x * x) / (14.45 * 14.45))), FRAME_BLUE[2]);
    P.px(cx - 13, cy - 1, FRAME_BLUE[0]);
    P.px(cx - 12, cy - 3, '#ffffff');
    P.px(cx - 6, cy - 5, '#ffffff');
  });
}

/**
 * The marble unicorn, from its horn to its gold hooves: L lit marble, B marble, D shaded marble, g G h the gold of
 * the horn and hooves, e its eye, p its nostril; the digits are the mane and the tail, each a band of their tints,
 * in order along them so the tints can ripple down.
 */
const UNICORN_ROWS = [
  'g.............',
  '.G............',
  '..h.L.........',
  '..LLL01.......',
  '.LLeBB12......',
  'LLLBBBB23.....',
  'BBBBBLB30.....',
  'pDD.DLBB01....',
  '....DLBB12....',
  '....DLLBB23...',
  '....DLLBBB30..',
  '....BLLLLLLL0.',
  '....BBBBBBBD01',
  '....BBBBBBBD12',
  '....DBBBBBDD23',
  '.....DDDDDD.30',
  '.....BD.D.B.01',
  '....B.D.D.B..2',
  '....G.D.D.L.3.',
  '......D.D.B...',
  '......h.h.G...',
];
/** The horn's pixels from its foot to its tip: a glint climbs them. */
const HORN = [[2, 2], [1, 1], [0, 0]] as const;

/** A white marble unicorn on its plinth, a gold horn and gold hooves; its mane ripples, a glint climbs its horn. */
function unicornStatue(frame: number): Sprite {
  const f = frame % 4;
  const mane = (d: number) => MANE[(d - f + 4) % 4];
  return sprite(14, 29, (P) => {
    // The plinth: a moulded top, a panel with a gold heart, a wide foot.
    P.rect(0, 21, 14, 1, MARBLE[0]);
    P.rect(0, 22, 14, 1, MARBLE[1]);
    P.px(13, 21, MARBLE[1]);
    P.px(13, 22, MARBLE[2]);
    P.rect(1, 23, 12, 1, MARBLE[2]);
    P.rect(1, 24, 12, 3, MARBLE[1]);
    P.rect(1, 24, 1, 3, MARBLE[0]);
    P.rect(11, 24, 2, 3, MARBLE[2]);
    P.rect(3, 24, 7, 1, MARBLE[2]);
    P.rect(3, 24, 1, 3, MARBLE[2]);
    P.rect(4, 26, 6, 1, MARBLE[0]);
    P.px(6, 24, C.gold);
    P.px(8, 24, C.gold);
    P.rect(6, 25, 3, 1, C.gold);
    P.px(6, 25, C.goldLight);
    P.px(7, 26, C.goldDark);
    P.rect(0, 27, 14, 1, MARBLE[0]);
    P.rect(0, 28, 14, 1, MARBLE[1]);
    P.rect(11, 27, 3, 2, MARBLE[2]);
    // The unicorn.
    UNICORN_ROWS.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = ch === 'L' ? MARBLE[0] : ch === 'B' ? MARBLE[1] : ch === 'D' ? MARBLE[2] : ch === 'g' ? C.goldLight : ch === 'G' ? C.gold
        : ch === 'h' ? C.goldDark : ch === 'e' ? OUTLINE : ch === 'p' ? '#e8c8c8' : ch >= '0' && ch <= '3' ? mane(Number(ch)) : null;
      if (col) P.px(x, y, col);
    }));
    // The glint climbing the horn, gone a moment between two climbs.
    const glint = [2, -1, 0, 1][f];
    if (glint >= 0) P.px(HORN[glint][0], HORN[glint][1], '#fffdf0');
    // Grass and a pink flower at the foot of the plinth.
    P.px(1, 27, C.leaf);
    P.px(2, 26, C.leafLight);
    P.px(12, 26, C.leaf);
    P.px(13, 26, '#ff9ec0');
  });
}

/** A straw skep on its little stool, two bees about. */
function strawSkep(): Sprite {
  return sprite(14, 24, (P) => {
    // The stool, its board grained, a rail between its legs.
    P.rect(1, 17, 12, 2, C.wood);
    P.rect(1, 17, 12, 1, C.woodLight);
    P.px(12, 18, C.woodDark);
    P.px(4, 18, GRAIN);
    P.px(9, 18, GRAIN);
    woodPost(P, 2, 19, 2, 5);
    woodPost(P, 10, 19, 2, 5);
    P.rect(4, 21, 6, 1, C.wood);
    P.rect(4, 22, 6, 1, C.woodDark);
    // The dome of coiled straw: a coil every two rows, twisted, lit on the top left, its grooves dark.
    const inDome: Inside = (x, y) => ((x - 7) * (x - 7)) / 42 + ((y - 11) * (y - 11)) / 42 <= 1 || (y >= 11 && y <= 16 && x >= 1 && x <= 13);
    for (let y = 4; y <= 16; y++) {
      for (let x = 0; x < 14; x++) {
        if (!inDome(x, y)) continue;
        const light = (x - 7) / 6.5 + (y - 9) / 10;
        const side = light < -0.45 ? 0 : light > 0.45 ? 2 : 1;
        let col: string;
        if (y % 2 === 0) col = side === 2 ? '#a88a44' : '#c4a052';
        else if ((x + (y >> 1)) % 3 === 0) col = side === 0 ? C.straw : C.strawDark;
        else col = side === 0 ? C.strawLight : side === 1 ? C.straw : C.strawDark;
        P.px(x, y, col);
      }
    }
    P.px(5, 5, '#ffffff');
    P.px(4, 7, C.strawLight);
    P.rect(1, 16, 13, 1, '#a88a44');
    // The way in under its little arch, a lip of straw, honey seeping.
    P.rect(6, 14, 3, 2, '#5e4026');
    P.px(7, 13, '#5e4026');
    P.rect(6, 15, 3, 1, '#3f2a1a');
    P.px(6, 14, '#3f2a1a');
    P.rect(5, 16, 5, 1, C.strawDark);
    P.px(9, 16, C.gold);
    P.px(9, 17, C.goldDark);
    // The bees: striped, a pale wing up.
    for (const [x, y] of [[1, 2], [10, 1], [12, 8]] as const) {
      P.px(x, y, '#ffd84a');
      P.px(x + 1, y, OUTLINE);
      P.px(x + 2, y, '#ffd84a');
      P.px(x + 1, y - 1, '#e8f4ff');
    }
    tuft(P, 1, 23);
    tuft(P, 12, 23);
  });
}

/** A stone garden lantern: a light in its box, under a wide roof with upturned tips, moss on the stone. */
function stoneLantern(): Sprite {
  const speck = (x: number, y: number) => (x * 7 + y * 3) % 5 === 0;
  return sprite(12, 24, (P) => {
    // The foot in two steps.
    P.rect(1, 22, 10, 2, STONE[1]);
    P.rect(1, 22, 10, 1, STONE[0]);
    P.rect(9, 22, 2, 2, STONE[2]);
    P.rect(2, 20, 8, 2, STONE[1]);
    P.rect(2, 20, 8, 1, STONE[0]);
    P.rect(8, 20, 2, 2, STONE[2]);
    // The pillar, a carved ring round it.
    P.rect(4, 14, 4, 6, STONE[1]);
    P.rect(4, 14, 1, 6, STONE[0]);
    P.rect(7, 14, 1, 6, STONE[2]);
    P.rect(3, 16, 6, 1, STONE[0]);
    P.rect(3, 17, 6, 1, STONE[2]);
    P.px(8, 16, STONE[1]);
    // The ledge under the light.
    P.rect(2, 13, 8, 1, STONE[1]);
    P.px(2, 13, STONE[0]);
    P.px(9, 13, STONE[3]);
    // The light's box, its window aglow, the flame at its heart.
    P.rect(2, 8, 8, 5, STONE[1]);
    P.rect(2, 8, 1, 5, STONE[0]);
    P.rect(9, 8, 1, 5, STONE[2]);
    P.rect(2, 12, 8, 1, STONE[2]);
    P.rect(4, 9, 4, 3, C.glow);
    P.rect(4, 9, 4, 1, '#f0b84a');
    P.rect(5, 10, 2, 2, '#fff3c4');
    P.px(5, 10, '#ffffff');
    // The roof: its shade beneath, upturned tips, the round knob on top.
    P.rect(1, 7, 10, 1, STONE[3]);
    P.rect(0, 6, 12, 1, STONE[1]);
    P.px(0, 6, STONE[0]);
    P.px(11, 6, STONE[2]);
    P.rect(1, 5, 10, 1, STONE[1]);
    P.rect(1, 5, 5, 1, STONE[0]);
    P.px(0, 5, STONE[0]);
    P.px(11, 5, STONE[2]);
    P.px(0, 4, STONE[1]);
    P.px(11, 4, STONE[2]);
    P.rect(3, 4, 6, 1, STONE[1]);
    P.rect(3, 4, 2, 1, STONE[0]);
    P.px(8, 4, STONE[2]);
    P.rect(5, 3, 2, 1, STONE[2]);
    P.rect(4, 1, 4, 2, STONE[1]);
    P.px(4, 1, STONE[0]);
    P.px(7, 2, STONE[2]);
    P.px(5, 0, STONE[0]);
    P.px(6, 0, STONE[1]);
    // The grain of the stone.
    for (const [x0, y0, w, h] of [[1, 22, 10, 2], [2, 20, 8, 2], [2, 8, 2, 4], [8, 8, 1, 4], [4, 14, 4, 2], [4, 18, 4, 2]] as const) {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (speck(x, y)) P.px(x, y, STONE[2]);
    }
    // Moss on the roof and the foot.
    P.px(1, 5, MOSS[0]);
    P.px(2, 5, MOSS[1]);
    P.px(3, 4, MOSS[0]);
    P.px(2, 20, MOSS[0]);
    P.px(3, 20, MOSS[1]);
    P.px(1, 22, MOSS[1]);
    P.px(4, 19, MOSS[1]);
    P.px(0, 23, C.leaf);
    P.px(11, 23, C.leafDark);
  });
}

// -----------------------------------------------
// STANDS AND ARBOURS
// -----------------------------------------------

/** A tiny pink heart painted on the stand. */
function paintedHeart(P: Painter, x: number, y: number): void {
  P.px(x, y, '#ff8fb8');
  P.px(x + 2, y, '#ff8fb8');
  P.rect(x, y + 1, 3, 1, '#ff8fb8');
  P.px(x + 1, y + 2, '#e06a96');
}

/** The lemonade stand: a wooden counter, a striped awning on two posts, a jug, glasses and a basket of lemons. */
function lemonadeStandFace(): Sprite {
  return sprite(30, 30, (P) => {
    // Posts.
    woodPost(P, 1, 5, 2, 12);
    woodPost(P, 27, 5, 2, 12);
    // The awning: yellow and white stripes, each with its fold, a scalloped edge.
    for (let x = 0; x < 30; x++) {
      const stripe = (x >> 2) % 2 ? STRIPE_WHITE : STRIPE_YELLOW;
      const fold = x % 4 === 0 ? 0 : x % 4 === 3 ? 2 : 1;
      P.px(x, 1, stripe[0]);
      P.rect(x, 2, 1, 4, stripe[fold === 2 ? 1 : fold]);
      if (fold === 2) P.rect(x, 4, 1, 2, stripe[2]);
      P.px(x, 6, stripe[2]);
      P.px(x, 7, stripe[fold === 2 ? 2 : 1]);
      if (x % 4 === 1 || x % 4 === 2) P.px(x, 8, stripe[2]);
    }
    P.rect(1, 0, 28, 1, STRIPE_YELLOW[2]);
    P.rect(3, 0, 8, 1, STRIPE_YELLOW[1]);
    // The awning's shade on the posts.
    P.rect(1, 9, 2, 1, C.woodDark);
    P.rect(27, 9, 2, 1, C.woodDark);
    // The counter top, its edge catching the light.
    P.rect(0, 16, 30, 2, C.wood);
    P.rect(0, 16, 30, 1, C.woodLight);
    P.px(29, 17, C.woodDark);
    for (const x of [6, 17, 24]) P.px(x, 17, GRAIN);
    // The front in cream planks, its seams and nails, a big lemon painted on it, two hearts.
    P.rect(1, 18, 28, 12, '#fff6dc');
    P.rect(1, 18, 28, 1, '#e6d8b8');
    P.rect(26, 19, 3, 11, '#eadfc4');
    for (const x of [7, 14, 21]) {
      P.rect(x, 19, 1, 10, '#eadfc4');
      P.px(x - 1, 19, '#d9cca8');
    }
    P.ellipse(14, 24, 5, 3, LEMON[2]);
    P.ellipse(13, 24, 5, 2, LEMON[1]);
    P.ellipse(12, 23, 3, 1, LEMON[0]);
    P.px(11, 22, '#ffffff');
    P.px(8, 24, LEMON[1]);
    P.px(20, 24, LEMON[2]);
    P.rect(17, 20, 2, 1, C.leaf);
    P.px(19, 19, C.leafLight);
    P.px(16, 21, C.leafDark);
    paintedHeart(P, 3, 21);
    paintedHeart(P, 23, 21);
    P.rect(1, 28, 28, 2, C.wood);
    P.rect(1, 28, 28, 1, C.woodLight);
    P.rect(26, 28, 3, 2, C.woodDark);
    // The glass jug of lemonade: ice, a slice, a sprig of mint, its handle.
    P.rect(5, 9, 6, 7, GLASS[1]);
    P.rect(4, 8, 7, 1, GLASS[0]);
    P.px(4, 8, GLASS[2]);
    P.rect(6, 11, 4, 5, LEMON[0]);
    P.rect(9, 11, 1, 5, LEMON[1]);
    P.rect(6, 15, 4, 1, LEMON[1]);
    P.rect(5, 10, 1, 5, '#ffffff');
    P.px(7, 12, '#ffffff');
    P.px(8, 13, GLASS[0]);
    P.px(7, 14, LEMON[2]);
    P.px(8, 10, C.leafLight);
    P.px(9, 10, C.leaf);
    P.rect(11, 10, 1, 4, GLASS[2]);
    P.px(12, 11, GLASS[2]);
    P.px(12, 12, GLASS[2]);
    // Two glasses, each with a striped straw.
    for (const [x, fill] of [[14, 13], [18, 14]] as const) {
      P.rect(x, 12, 3, 4, GLASS[1]);
      P.rect(x, fill, 3, 16 - fill, LEMON[0]);
      P.px(x + 2, 15, LEMON[1]);
      P.px(x, 12, '#ffffff');
      P.px(x + 1, 11, '#ff8fb8');
      P.px(x + 1, 10, '#ffffff');
      P.px(x + 2, 9, '#ff8fb8');
    }
    P.px(20, 11, LEMON[1]);
    // The woven basket of lemons, its handle arching over.
    for (const [x, y] of [[23, 10], [25, 10], [24, 9], [26, 11], [22, 11]] as const) {
      P.rect(x, y, 2, 2, LEMON[1]);
      P.px(x, y, LEMON[0]);
      P.px(x + 1, y + 1, LEMON[2]);
    }
    for (const [x, y] of [[22, 9], [22, 8], [23, 7], [24, 6], [25, 6], [26, 7], [27, 8], [27, 9]] as const) P.px(x, y, '#a87a40');
    P.rect(22, 12, 6, 4, '#c99a5b');
    P.rect(22, 12, 6, 1, '#e0b878');
    for (let y = 13; y < 16; y++) for (let x = 22; x < 28; x++) if ((x + y) % 2 === 0) P.px(x, y, '#a87a40');
    P.rect(27, 13, 1, 3, '#94683a');
  });
}

function lemonadeStandProfile(): Sprite {
  return sprite(14, 34, (P) => {
    // The posts, far one up the drawing, near one down.
    woodPost(P, 1, 4, 2, 14);
    woodPost(P, 11, 14, 2, 10);
    // The awning seen side on, its stripes running away from the viewer, each with its fold.
    for (let y = 0; y < 16; y++) {
      const stripe = (y >> 2) % 2 ? STRIPE_WHITE : STRIPE_YELLOW;
      const fold = y % 4 === 0 ? 0 : y % 4 === 3 ? 2 : 1;
      P.rect(1, y, 12, 1, stripe[fold]);
      P.px(1, y, stripe[0]);
      P.px(11, y, stripe[2]);
      P.px(12, y, stripe[2]);
      if (y % 4 === 1 || y % 4 === 2) P.px(13, y, stripe[1]);
    }
    P.rect(1, 0, 6, 1, STRIPE_YELLOW[0]);
    P.rect(2, 16, 10, 1, C.woodDark);
    // The counter: its top, its side planked and painted with a lemon.
    P.rect(0, 18, 14, 4, C.wood);
    P.rect(0, 18, 14, 1, C.woodLight);
    P.rect(0, 21, 14, 1, C.woodDark);
    P.px(5, 19, GRAIN);
    P.px(10, 20, GRAIN);
    P.rect(1, 22, 12, 12, '#fff6dc');
    P.rect(1, 22, 12, 1, '#e6d8b8');
    P.rect(11, 23, 2, 11, '#eadfc4');
    P.rect(5, 23, 1, 10, '#eadfc4');
    P.ellipse(6, 28, 3, 2, LEMON[2]);
    P.ellipse(6, 28, 3, 1, LEMON[1]);
    P.px(4, 27, LEMON[0]);
    P.px(5, 27, LEMON[0]);
    P.px(4, 27, '#ffffff');
    P.px(8, 26, C.leaf);
    P.px(9, 25, C.leafLight);
    paintedHeart(P, 7, 31);
    P.rect(1, 33, 12, 1, C.wood);
    // The jug at the back of the counter, a glass with its straw at the front.
    P.rect(3, 14, 4, 5, GLASS[1]);
    P.rect(4, 15, 2, 4, LEMON[0]);
    P.px(5, 16, LEMON[1]);
    P.rect(3, 13, 4, 1, GLASS[0]);
    P.px(3, 15, '#ffffff');
    P.px(7, 15, GLASS[2]);
    P.px(7, 16, GLASS[2]);
    P.rect(9, 16, 2, 3, GLASS[1]);
    P.rect(9, 17, 2, 2, LEMON[0]);
    P.px(10, 15, '#ff8fb8');
    P.px(10, 14, '#ffffff');
  });
}

/** One hanging bunch of wisteria: three florets wide at the top, a point at the foot, florets in a check of tones. */
function raceme(P: Painter, x: number, top: number, len: number, back: boolean): void {
  const W = WISTERIA;
  for (let k = 0; k < len; k++) {
    const w = k < Math.ceil(len * 0.45) ? 3 : k < len - 2 ? 2 : 1;
    const y = top + k;
    const left = x - 1;
    const tones = back ? [W[2], W[3], W[3]] : [k % 2 ? W[1] : W[0], k % 2 ? W[2] : W[1], k % 2 ? W[3] : W[2]];
    if (k === 0) tones.fill(W[3]);
    if (k === len - 1) tones.fill(back ? W[1] : W[0]);
    for (let i = 0; i < w; i++) P.px(left + i + (w === 1 ? 1 : 0), y, tones[i + (3 - w)] ?? tones[i]);
  }
}

/** Leaves hanging under a beam: a little spray of three. */
function leafSpray(P: Painter, x: number, y: number): void {
  P.px(x, y, C.leafDark);
  P.px(x, y + 1, C.leaf);
  P.px(x - 1, y + 1, C.leafLight);
  P.px(x + 1, y + 2, C.leafDark);
  P.px(x, y + 2, C.leaf);
}

/** A wooden arbour hung with wisteria: bunches of purple flowers falling from the beams. */
function wisteriaFace(): Sprite {
  return sprite(30, 32, (P) => {
    woodPost(P, 1, 6, 3, 26);
    woodPost(P, 26, 6, 3, 26);
    // The top beam and the rafter ends sticking out, end grain lit.
    P.rect(0, 4, 30, 3, C.wood);
    P.rect(0, 4, 30, 1, C.woodLight);
    P.rect(0, 6, 30, 1, C.woodDark);
    for (const x of [5, 12, 19, 25]) P.px(x, 5, GRAIN);
    for (const x of [2, 8, 14, 20, 26]) {
      P.rect(x, 1, 2, 3, C.wood);
      P.px(x, 1, C.woodLight);
      P.px(x + 1, 3, C.woodDark);
    }
    // The vine's leaves along the top of the beam.
    for (let x = 1; x < 29; x += 3) {
      P.px(x, 3, C.leaf);
      P.px(x + 1, 3, C.leafLight);
      P.px(x + 1, 2, x % 2 ? C.leafLight : C.leaf);
    }
    // The hanging bunches: short dark ones at the back, long lit ones in front, leaves between.
    for (const [x, len] of [[8, 7], [12, 9], [16, 6], [20, 8], [24, 6]] as const) raceme(P, x, 7, len, true);
    for (const x of [7, 15, 23]) leafSpray(P, x, 7);
    for (const [x, len] of [[6, 11], [10, 13], [14, 10], [18, 13], [22, 11]] as const) raceme(P, x, 7, len, false);
    // A vine twining up each post, a bunch here and there.
    for (const y of [9, 14, 19, 24]) {
      P.px(0, y, C.leafDark);
      P.px(1, y + 1, C.leaf);
      P.px(3, y + 2, C.leafDark);
      P.px(4, y + 3, C.leafLight);
      P.px(29, y + 1, C.leafDark);
      P.px(28, y + 2, C.leaf);
      P.px(26, y + 3, C.leafDark);
      P.px(25, y + 4, C.leafLight);
    }
    for (const y of [11, 21]) {
      P.px(0, y + 1, WISTERIA[1]);
      P.px(0, y + 2, WISTERIA[2]);
      P.px(29, y + 4, WISTERIA[1]);
      P.px(29, y + 5, WISTERIA[2]);
    }
    // Grass at the feet.
    P.rect(0, 31, 5, 1, C.leafDark);
    P.rect(25, 31, 5, 1, C.leafDark);
    P.px(0, 30, C.leafLight);
    P.px(29, 30, C.leaf);
  });
}

function wisteriaProfile(): Sprite {
  // The beam runs from the far post (high, left) to the near one (low, right).
  const beam = (t: number): [number, number] => [Math.round(2 + 9 * t), Math.round(4 + 12 * t)];
  return sprite(14, 36, (P) => {
    woodPost(P, 1, 5, 3, 21);
    for (let t = 0; t <= 1; t += 0.04) {
      const [x, y] = beam(t);
      P.rect(x, y, 3, 2, C.wood);
      P.px(x, y, C.woodLight);
      P.px(x + 2, y + 1, C.woodDark);
    }
    woodPost(P, 10, 16, 3, 20);
    for (const t of [0.15, 0.4, 0.65, 0.9]) {
      const [x, y] = beam(t);
      P.px(x + 1, y - 1, C.leaf);
      P.px(x + 2, y - 1, C.leafLight);
      P.px(x + 2, y - 2, C.leaf);
    }
    // The bunches under the beam, longer near the viewer, leaves between.
    for (const [t, len] of [[0.2, 6], [0.6, 7]] as const) {
      const [bx, by] = beam(t);
      raceme(P, bx + 2, by + 2, len, true);
    }
    for (const t of [0.4, 0.8]) {
      const [bx, by] = beam(t);
      leafSpray(P, bx, by + 2);
    }
    for (const [t, len] of [[0.08, 7], [0.3, 9], [0.5, 8], [0.7, 11], [0.9, 9]] as const) {
      const [bx, by] = beam(t);
      raceme(P, bx + 1, by + 2, len, false);
    }
    // The vine up the posts.
    for (const y of [10, 16, 22]) {
      P.px(0, y, C.leafDark);
      P.px(1, y + 1, C.leaf);
      P.px(4, y + 2, C.leafLight);
    }
    for (const y of [24, 30]) {
      P.px(13, y, C.leafDark);
      P.px(12, y + 1, C.leaf);
      P.px(9, y + 2, C.leafLight);
    }
    P.px(0, 13, WISTERIA[1]);
    P.px(0, 14, WISTERIA[2]);
    P.rect(9, 35, 5, 1, C.leafDark);
    P.px(9, 34, C.leaf);
  });
}

// -----------------------------------------------
// TREES
// -----------------------------------------------

/** Each strand's own green, from the lit side to the shade: an uneven rhythm, a dark gap here and there. */
const STRANDS = [2, 1, 3, 2, 1, 2, 4, 1, 2, 3, 1, 2, 3, 2, 1, 3, 2, 1, 3, 2, 1, 2, 3, 4, 1, 2, 3, 1, 2, 3];

/** A weeping willow: a broad crown whose long green strands fall nearly to the grass, swaying in the breeze. */
function weepingWillow(frame: number): Sprite {
  // How far the foot of the strands leans, frame by frame: a slow sway.
  const sway = [0, 1, 0, -1][frame % 4];
  const W = WILLOW;
  const crown = inEllipse(15, 12, 13, 9);
  return sprite(30, 44, (P) => {
    // The trunk, furrowed, roots spreading, forked at the top.
    P.rect(13, 22, 4, 22, C.bark);
    P.rect(13, 22, 1, 22, '#a87a52');
    P.rect(16, 22, 1, 22, C.barkDark);
    for (let y = 25; y < 40; y += 4) {
      P.px(15, y, C.barkDark);
      P.px(15, y + 1, C.barkDark);
      P.px(14, y + 2, '#a87a52');
    }
    P.rect(12, 41, 6, 3, C.bark);
    P.px(12, 41, '#a87a52');
    P.rect(17, 41, 1, 3, C.barkDark);
    P.px(11, 43, C.bark);
    P.px(18, 43, C.barkDark);
    P.line(14, 24, 10, 16, C.bark);
    P.line(16, 24, 20, 15, C.barkDark);
    // The crown: lit on its top left, leaves hanging in short strokes all over.
    fillShape(P, 1, 2, 29, 22, crown, (x, y, rim) => {
      const l = ((x - 9) / 12) ** 2 + ((y - 5) / 8) ** 2;
      let t = l < 0.12 ? 0 : l < 0.5 ? 1 : l < 1.15 ? 2 : l < 2 ? 3 : 4;
      if (((x * 5 + Math.floor((y + (x % 3)) / 2) * 3) % 7) === 0) t = Math.min(4, t + 1);
      else if (((x * 3 + Math.floor(y / 2) * 5) % 11) === 0) t = Math.max(0, t - 1);
      if (rim < 0 && t > 0) t--;
      return W[t];
    });
    // The strands, each a string of leaves, longer on the sides; the trunk shows in the middle. Their feet sway.
    for (let x = 1; x < 29; x++) {
      const middle = x >= 13 && x <= 16;
      const start = Math.max(13, Math.floor(12 + 9 * Math.sqrt(Math.max(0, 1 - ((x - 15) / 13.45) ** 2))) - 5);
      const foot = middle ? 21 + (x % 2) : Math.min(41, 27 + Math.round(Math.abs(x - 14.5) * 0.9) + ((x * 7) % 4));
      const base = STRANDS[x] + (x > 19 ? 1 : 0) - (x < 8 ? 1 : 0);
      // Where along the strand its leaves catch the light, uneven from one strand to the next.
      const phase = (x * x * 3 + x) % 4;
      for (let y = start; y <= foot; y++) {
        const dx = y > 26 ? Math.round(sway * Math.min(1, (y - 26) / 8)) : 0;
        let t = base;
        if ((y + phase) % 4 === 0) t--;
        if (y >= foot - 1) t--;
        P.px(x + dx, y, W[Math.max(0, Math.min(4, t))]);
      }
    }
  });
}

/** A Japanese cherry in full bloom, petals drifting down to its foot. */
function sakura(): Sprite {
  const clouds = [[15, 8, 7], [9, 14, 7], [21, 13, 7], [5, 21, 5], [25, 20, 5], [15, 19, 6]] as const;
  const inside = (dx: number, dy: number, shrink: number): Inside => (x, y) => clouds.some(([cx, cy, r]) => r - shrink >= 0 && (x - cx - dx) ** 2 + (y - cy - dy) ** 2 <= (r - shrink + 0.45) ** 2);
  const lit = inside(-2, -2, 3);
  const mid = inside(-1, -1, 1);
  return sprite(30, 42, (P) => {
    // The trunk, banded with the cherry's pale marks, roots spreading.
    P.rect(13, 26, 4, 16, SAKURA_BARK[1]);
    P.rect(13, 26, 1, 16, SAKURA_BARK[0]);
    P.rect(16, 26, 1, 16, SAKURA_BARK[2]);
    for (let y = 28; y < 39; y += 3) {
      P.px(14, y, '#a3786e');
      P.px(15, y, '#a3786e');
    }
    P.rect(12, 40, 6, 2, SAKURA_BARK[1]);
    P.px(11, 41, SAKURA_BARK[0]);
    P.px(18, 41, SAKURA_BARK[2]);
    // Branches up into the blossom.
    P.line(13, 28, 7, 20, SAKURA_BARK[0]);
    P.line(14, 28, 8, 20, SAKURA_BARK[1]);
    P.line(15, 27, 21, 19, SAKURA_BARK[1]);
    P.line(16, 28, 22, 19, SAKURA_BARK[2]);
    // Clouds of blossom: shade first, then the lit side of each, then a glow on the most lit.
    for (const [x, y, r] of clouds) P.disc(x, y, r, SAKURA[3]);
    for (const [x, y, r] of clouds) P.disc(x - 1, y - 1, r - 1, SAKURA[2]);
    for (const [x, y, r] of clouds) P.disc(x - 2, y - 2, Math.max(1, r - 3), SAKURA[1]);
    for (const [x, y, r] of clouds) if (r >= 6) P.disc(x - 3, y - 3, 1, SAKURA[0]);
    // Florets all over: white ones in the light, pink ones in the shade.
    for (let y = 2; y < 26; y += 3) {
      for (let x = 2 + ((y / 3) % 2) * 2; x < 29; x += 4) {
        if (!inside(0, 0, 1)(x, y)) continue;
        if (lit(x, y)) {
          P.px(x, y, '#ffffff');
          P.px(x + 1, y, SAKURA[0]);
          P.px(x, y + 1, SAKURA[2]);
        } else if (mid(x, y)) {
          P.px(x, y, SAKURA[0]);
          P.px(x + 1, y, SAKURA[3]);
        } else {
          P.px(x, y, SAKURA[1]);
        }
      }
    }
    // A branch showing through, and the petals in the air and on the grass.
    P.px(9, 23, SAKURA_BARK[1]);
    P.px(21, 22, SAKURA_BARK[2]);
    P.px(20, 23, SAKURA_BARK[1]);
    for (const [x, y] of [[2, 28], [27, 30], [24, 35], [5, 34]] as const) P.px(x, y, SAKURA[1]);
    for (const [x, y] of [[3, 40], [7, 41], [20, 40], [24, 41], [27, 39], [10, 39], [22, 38]] as const) P.px(x, y, x % 2 ? SAKURA[1] : SAKURA[2]);
    tuft(P, 9, 41);
    tuft(P, 20, 41);
  });
}

// -----------------------------------------------
// THE RARE LOOKS FOUND IN PARCELS (data/styles.ts DECOR_STYLES, farmArtStyles.ts)
// -----------------------------------------------

const pairs = (from: readonly string[], to: readonly string[]): (readonly [string, string])[] => from.map((f, i) => [f, to[i]] as const);

/** Stars painted on the face of the starry trampoline's mat, in the drawing's pixels (the recipe adds the margin). */
const TRAMPOLINE_STARS: readonly [number, number][] = [[11, 10], [16, 9], [20, 11], [14, 12], [8, 9]];

export const LOT4A_STYLE_RECIPES: Record<'rainbowUnicorn' | 'starTrampoline' | 'whiteWisteria' | 'whiteSakura' | 'autumnWillow', DecorRecipe> = {
  // The mane and tail in four bands of the rainbow (rippling with the mane), hooves and horn kept gold, sparkles on the
  // marble.
  rainbowUnicorn: {
    swaps: pairs(MANE, ['#ff8a96', '#ffd84a', '#7cc456', '#7ea4e6']),
    touch: 'sparkle', touchOn: [MARBLE[0], MARBLE[1]],
    extra: (put) => {
      // A fifth band, lilac, at the forelock and the tip of the tail.
      put(6, 4, '#b58ee0');
      put(14, 18, '#b58ee0');
    },
    glows: [{ x: 2, y: 2, r: 10 }],
    glowTint: '255, 220, 250',
  },
  // Night blue pads, a deep blue mat, little gold stars on it.
  starTrampoline: {
    swaps: [
      ...pairs(PAD_A, ['#4f63b0', '#34468e', '#26346e']),
      ...pairs(PAD_B, ['#8fa6e8', '#6a82cc', '#5068b0']),
      ...pairs(MAT, ['#2e3a72', '#1f2a5c', '#18214a']),
    ],
    touch: 'sparkle', touchOn: [MAT[0], MAT[1]],
    extra: (put) => {
      for (const [dx, dy] of TRAMPOLINE_STARS) {
        const x = dx + 1;
        const y = dy + 1;
        put(x, y, '#fff1a0');
        put(x - 1, y, '#e8c84a');
        put(x + 1, y, '#e8c84a');
        put(x, y - 1, '#e8c84a');
        put(x, y + 1, '#e8c84a');
      }
    },
  },
  whiteWisteria: { swaps: pairs(WISTERIA, ['#ffffff', '#f6f2fb', '#e3dcef', '#c9bedf']) },
  whiteSakura: {
    swaps: pairs([SAKURA[0], SAKURA[1], SAKURA[2], SAKURA[3]], ['#fff6fa', '#ffffff', '#f3e8ef', '#d9c2d0']),
    touch: 'petals', touchOn: [SAKURA[2]],
  },
  autumnWillow: { swaps: pairs(WILLOW, ['#ffe08a', '#f7b84a', '#e08a32', '#b8662a', '#94501f']) },
};
