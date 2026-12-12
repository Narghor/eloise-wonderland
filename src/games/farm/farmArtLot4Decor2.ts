import type { Lot4DecorId } from './data/types';
import { C, OUTLINE, IRON, IRON_LIGHT, ROOF_RED, SPARKLE, WATER_MIST, framedWindow, plankDoor, sprite } from './farmPaint';
import type { DecorAnimation, Painter, Sprite, Tones, View } from './farmPaint';
import type { Glow } from './farmArtDecor';
import type { DecorRecipe } from './farmArtStyles';

// -----------------------------------------------
// THE SHOP DECORATIONS OF LEVELS 40 TO 49 (docs/ferme.md 30)
// -----------------------------------------------
// Same recipe as the rest: one light from the top left, three or four tones per material, outline by `sprite`.
// A drawing stands on the bottom row of its footprint and may rise above it; its width stays within the footprint.
// A long piece turned a quarter has its own profile, its length running away from the viewer (one tile of depth is
// sixteen pixels higher on screen); a square piece seen the same from every side only has its face (LOT4B_SYMMETRIC).

export type Lot4DecorB = Extract<Lot4DecorId,
  | 'fairyMushrooms' | 'frogFountain' | 'fishermansHut' | 'flowerBicycle' | 'bouncyCastle' | 'duckHouse' | 'gazebo'
  | 'catStatue' | 'roseArch' | 'bookBox' | 'swanLake' | 'starLights' | 'goldenHenStatue' | 'balloonBunch'
  | 'iceCreamCart' | 'lanternTree' | 'flowerRainbow'>;

const LOT4B_IDS = new Set<string>([
  'fairyMushrooms', 'frogFountain', 'fishermansHut', 'flowerBicycle', 'bouncyCastle', 'duckHouse', 'gazebo',
  'catStatue', 'roseArch', 'bookBox', 'swanLake', 'starLights', 'goldenHenStatue', 'balloonBunch',
  'iceCreamCart', 'lanternTree', 'flowerRainbow',
] satisfies Lot4DecorB[]);

export function isLot4DecorB(id: string): id is Lot4DecorB {
  return LOT4B_IDS.has(id);
}

/** Seen the same from every side: one drawing for both views (mirrored when turned the other way). */
export const LOT4B_SYMMETRIC: ReadonlySet<Lot4DecorB> = new Set<Lot4DecorB>([
  'fairyMushrooms', 'frogFountain', 'fishermansHut', 'bouncyCastle', 'duckHouse', 'gazebo', 'catStatue', 'bookBox',
  'swanLake', 'goldenHenStatue', 'balloonBunch', 'lanternTree',
]);

/** The pieces that move, and how (DecorAnimation): lot4DecorB(id, view, frame) draws each frame. */
export const LOT4B_ANIMATIONS: Partial<Record<Lot4DecorB, DecorAnimation>> = {
  // The jets run from the frogs' mouths and the plume, rings spread where they fall.
  frogFountain: { frames: 4, ms: 150 },
  // Glints drift on the water, rings breathe round the swans, the reeds lean, the heart floats.
  swanLake: { frames: 4, ms: 320 },
  // One star after the other twinkles; the little bulbs between them blink.
  starLights: { frames: 4, ms: 280 },
  // Each balloon bobs a pixel, out of step with its neighbours.
  balloonBunch: { frames: 4, ms: 360 },
  // The lanterns sway on their strings and their flames flicker.
  lanternTree: { frames: 4, ms: 300 },
};

export function lot4DecorB(id: Lot4DecorB, view: View, frame = 0): Sprite {
  const face = view === 'face';
  switch (id) {
    case 'fairyMushrooms': return fairyMushrooms();
    case 'frogFountain': return frogFountain(frame);
    case 'fishermansHut': return fishermansHut();
    case 'flowerBicycle': return face ? flowerBicycleFace() : flowerBicycleProfile();
    case 'bouncyCastle': return bouncyCastle();
    case 'duckHouse': return duckHouse();
    case 'gazebo': return gazebo();
    case 'catStatue': return catStatue();
    case 'roseArch': return face ? roseArchFace() : roseArchProfile();
    case 'bookBox': return bookBox();
    case 'swanLake': return swanLake(frame);
    case 'starLights': return face ? starLightsFace(frame) : starLightsProfile(frame);
    case 'goldenHenStatue': return goldenHenStatue();
    case 'balloonBunch': return balloonBunch(frame);
    case 'iceCreamCart': return face ? iceCreamCartFace() : iceCreamCartProfile();
    case 'lanternTree': return lanternTree(frame);
    case 'flowerRainbow': return face ? flowerRainbowFace() : flowerRainbowProfile();
    default: {
      const unknown: never = id;
      throw new Error(`no drawing for ${String(unknown)}`);
    }
  }
}

/** Where a decoration of levels 40 to 49 glows at night, in the sprite's pixels (margin included); empty for most. */
export function lot4GlowsB(id: Lot4DecorB, view: View): Glow[] {
  const face = view === 'face';
  switch (id) {
    case 'fairyMushrooms': return MUSHROOM_GLOWS;
    case 'fishermansHut': return HUT_GLOWS;
    case 'gazebo': return GAZEBO_GLOWS;
    case 'roseArch': return face ? ROSE_ARCH_FACE_GLOWS : ROSE_ARCH_PROFILE_GLOWS;
    case 'starLights': return face ? STAR_FACE_GLOWS : STAR_PROFILE_GLOWS;
    case 'lanternTree': return LANTERN_TREE_GLOWS;
    case 'duckHouse': return DUCK_HOUSE_GLOWS;
    default: return [];
  }
}

// -----------------------------------------------
// MATERIALS
// -----------------------------------------------

type Three = readonly [string, string, string];

const MARBLE: Three = ['#f6f1e8', '#ddd5c8', '#b8ad9d'];
/** The carved lines of a statue and the joints of its plinth: deeper than the marble's shade. */
const MARBLE_DEEP = '#9e9384';
const GOLD: Three = [C.goldLight, C.gold, C.goldDark];
const GOLD_DEEP = '#b07d22';
const GREY: Three = [C.greyLight, C.grey, C.greyDark];
/** The fountain's deepest stone, under its rim and at the foot of its wall. */
const GREY_DEEP = '#857e77';
const PINK: Three = ['#ffc0d6', '#ff8fb8', '#e8789e'];
const RED: Three = ['#ff8a96', '#e0475b', '#b4353f'];
const WHITE_BLOOM: Three = ['#ffffff', '#fff6e0', '#e3dccd'];
const LILAC: Three = ['#e6d4f7', '#c4a6ea', '#9a7bc9'];
const YELLOW: Three = ['#fff1a0', '#ffd84a', '#e0ae2a'];
const MINT: Three = ['#c9f0de', '#8fd6b8', '#62b394'];
const SKY: Three = ['#d4e6fb', '#9cc0ec', '#6f97cf'];
const ORANGE: Three = ['#ffd2a0', '#f5a04a', '#d07a2a'];
const MOSS = '#7cbd5c';
const STEM: Three = ['#fffaf0', '#f3e4c8', '#d9c29c'];
const WHITE_PAINT: Three = ['#ffffff', '#eef0f4', '#c9ced8'];
const WICKER: Three = ['#e8c48a', '#c99a5b', '#a87a40'];
/** The frogs of the fountain: their own greens, so the golden style turns them alone. */
const FROG: Three = ['#b2e886', '#72c452', '#4f9c3c'];
const FROG_BELLY = '#e6f6b4';
/** The swans: their own whites, so the black swans' style turns them alone. */
const SWAN: Three = ['#ffffff', '#e9ecf4', '#c3cadb'];
const BEAK = '#f5913a';
const BEAK_DARK = '#d96f22';
const POND: readonly [string, string, string, string] = ['#a8d6f5', '#6fb2e2', '#4f93c8', '#3f7cb0'];
/** The body of a jet of water, between its light and its mist. */
const JET = '#8cc9f0';
/** The bouncy castle: each part its own tones, so the rainbow style turns each into its own colour. */
const CASTLE_LEFT: Three = ['#ffc0d6', '#ff8fb8', '#e8789e'];
const CASTLE_RIGHT: Three = ['#ffc1d7', '#ff90b9', '#e9799f'];
const CASTLE_WALL: Three = ['#b9d6f7', '#7eb2ec', '#5a8fd0'];
const CASTLE_BASE: Three = ['#bad7f8', '#7fb3ed', '#5b90d1'];
const CASTLE_FLOOR: Three = ['#eef6ff', '#d6e8fb', '#b8d2f0'];
const RAINBOW: readonly Three[] = [
  ['#ffb3b3', '#f06a6a', '#c94a4a'], ['#ffd2a0', '#f5a04a', '#d07a2a'], ['#fff1a0', '#ffd84a', '#e0ae2a'],
  ['#c8efb0', '#7cc456', '#5aa54a'], ['#b9d0f7', '#6a98cc', '#4f78ab'], ['#dccaf2', '#ab8fd8', '#8a6dbb'],
];
const WIRE = '#6b4a3a';

function woodPost(P: Painter, x: number, y: number, w: number, h: number, t: Three = [C.woodLight, C.wood, C.woodDark]): void {
  P.rect(x, y, w, h, t[1]);
  P.rect(x, y, 1, h, t[0]);
  P.rect(x + w - 1, y, 1, h, t[2]);
}

/** A small flower: four petals round a heart. */
function bloom(P: Painter, x: number, y: number, [light, base, dark]: Three, heart: string = C.gold): void {
  P.px(x - 1, y, base);
  P.px(x + 1, y, dark);
  P.px(x, y - 1, light);
  P.px(x, y + 1, dark);
  P.px(x, y, heart);
}

/** A rose seen from above: a round bud with its curl. */
function rose(P: Painter, x: number, y: number, [light, base, dark]: Three): void {
  P.rect(x, y, 2, 2, base);
  P.px(x, y, light);
  P.px(x + 1, y + 1, dark);
}

/** A full-blown rose of three by three: petals lit on the top left, the curl of its heart, shade under it. */
function bigRose(P: Painter, x: number, y: number, [light, base, dark]: Three): void {
  P.rect(x, y, 3, 3, base);
  P.px(x, y, light);
  P.px(x + 1, y, light);
  P.px(x, y + 1, light);
  P.px(x + 1, y + 1, dark);
  P.px(x + 2, y + 2, dark);
  P.px(x + 2, y + 1, dark);
}

/** A few blades of grass at the foot of a piece. */
function tuft(P: Painter, x: number, y: number): void {
  P.px(x, y, C.leafDark);
  P.px(x + 1, y - 1, C.leaf);
  P.px(x - 1, y - 1, C.leafLight);
  P.px(x + 2, y, C.leafDark);
}

/** A small leaf of two pixels, lit or in shade. */
function leaf(P: Painter, x: number, y: number, lit: boolean): void {
  P.px(x, y, lit ? C.leafLight : C.leaf);
  P.px(x + 1, y, lit ? C.leaf : C.leafDark);
}

/**
 * A shaded ellipse: lit on its top left, in shade on its bottom right, a rim of shade low on the right.
 * `top` only paints its top half (a cap, a dome), its flat side on row cy.
 */
function ball(P: Painter, cx: number, cy: number, rx: number, ry: number, [light, base, dark]: Three, top = false): void {
  for (let y = -ry; y <= (top ? 0 : ry); y++) {
    for (let x = -rx; x <= rx; x++) {
      const nx = x / (rx + 0.45);
      const ny = y / (ry + 0.45);
      const q = nx * nx + ny * ny;
      if (q > 1) continue;
      const s = top ? nx * 0.65 + (ny + 0.5) * 0.9 : nx * 0.6 + ny * 0.8;
      const col = s < -0.32 ? light : s > 0.5 || (q > 0.72 && s > 0.12) ? dark : base;
      P.px(cx + x, cy + y, col);
    }
  }
}

/** A cheap repeatable noise for textures, 0 to 1. */
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A ring on the water, `r` pixels wide each side: the rim of a ripple, light. */
function ripple(P: Painter, cx: number, cy: number, r: number, col: string): void {
  if (r <= 0) return;
  P.px(cx - r, cy, col);
  P.px(cx + r, cy, col);
  for (let x = cx - r + 1; x <= cx + r - 1; x++) {
    if (x !== cx || r > 1) P.px(x, cy - 1, col);
    if ((x + cx) % 2 === 0) P.px(x, cy + 1, col);
  }
}

// -----------------------------------------------
// LEVEL 40
// -----------------------------------------------

const BLUE_CAP: Three = ['#d6efff', '#93ccf5', '#5f9fd8'];
const SPOT_SHADE = '#f3dcdf';

/** A toadstool: a shaded cap on row cy, a frill of gills under a big one, its stem down to `foot`. */
function toadstool(P: Painter, cx: number, cy: number, rx: number, ry: number, foot: number, cap: Three, spots: readonly (readonly [number, number])[]): void {
  const sw = rx >= 5 ? 5 : Math.max(2, rx - 1);
  const sx = cx - (sw >> 1);
  P.rect(sx, cy + 1, sw, foot - cy, STEM[1]);
  P.rect(sx, cy + 1, 1, foot - cy, STEM[0]);
  P.rect(sx + sw - 1, cy + 1, 1, foot - cy, STEM[2]);
  P.rect(sx, cy + 1, sw, 1, STEM[2]);
  if (sw >= 4) {
    // A bulge at its foot, lit on the left.
    P.rect(sx - 1, foot - 1, sw + 2, 1, STEM[1]);
    P.px(sx - 1, foot - 1, STEM[0]);
    P.px(sx + sw, foot - 1, STEM[2]);
  }
  ball(P, cx, cy, rx, ry, cap, true);
  if (rx >= 4) {
    for (let x = cx - rx + 1; x <= cx + rx - 1; x++) P.px(x, cy + 1, x % 2 ? STEM[1] : STEM[2]);
    P.px(cx - rx + 1, cy + 1, STEM[0]);
  }
  for (const [dx, dy] of spots) {
    P.px(cx + dx, cy + dy, dx > rx / 2 ? SPOT_SHADE : '#ffffff');
  }
}

function fairyMushrooms(): Sprite {
  return sprite(14, 18, (P) => {
    // A mossy mound.
    P.ellipse(7, 16, 6, 1, C.leafDark);
    P.rect(2, 15, 10, 1, C.leaf);
    P.rect(3, 15, 3, 1, C.leafLight);
    // The big toadstool is a fairy's house: a round door in its stem.
    toadstool(P, 6, 7, 6, 4, 16, RED, [[-3, -3], [-2, -3], [-3, -2], [2, -2], [3, -2], [2, -1], [0, -4], [-5, -1]]);
    P.px(4, 5, SPOT_SHADE);
    P.px(9, 6, SPOT_SHADE);
    // The door, arched, its knob; a step; a glowing window above it.
    P.px(6, 11, '#8d5a3c');
    P.rect(5, 12, 3, 4, '#b7774a');
    P.rect(5, 12, 1, 4, '#d29560');
    P.rect(7, 12, 1, 4, '#8d5a3c');
    P.px(6, 11, '#a46c46');
    P.px(7, 14, C.gold);
    P.rect(4, 16, 5, 1, C.stoneDark);
    P.rect(4, 16, 2, 1, C.stone);
    P.px(6, 9, '#fff3c4');
    P.px(7, 9, C.glow);
    // A blue one that glows, a pink little one.
    toadstool(P, 11, 11, 2, 2, 16, BLUE_CAP, [[-1, -1], [1, 0]]);
    toadstool(P, 2, 13, 2, 1, 16, PINK, [[-1, 0], [0, -1]]);
    tuft(P, 9, 16);
    tuft(P, 12, 16);
    P.px(1, 16, C.leafLight);
    bloom(P, 12, 15, WHITE_BLOOM, '#ffd84a');
  }, true, 1, (P) => {
    // Fairy dust over the caps, light and thin.
    P.px(12, 4, SPARKLE);
    P.px(12, 3, '#ffe9a0');
    P.px(12, 5, '#ffe9a0');
    P.px(11, 4, '#ffe9a0');
    P.px(13, 4, '#ffe9a0');
    P.px(1, 7, '#ffe9a0');
    P.px(10, 0, SPARKLE);
    P.px(13, 8, '#cfeaff');
  });
}
const MUSHROOM_GLOWS: Glow[] = [{ x: 7, y: 7, r: 13, tint: '255, 170, 210' }, { x: 12, y: 12, r: 8, tint: '170, 220, 255' }];

/** A frog facing us, its mouth open, its pale belly: seven pixels wide. */
const FROG_ROWS = ['.aa.bc.', 'awkbwkc', 'abbbbbc', 'apbmbpc', 'abyyybc', 'ab.b.bc'];
function frog(P: Painter, x: number, y: number): void {
  P.map(x, y, FROG_ROWS, { a: FROG[0], b: FROG[1], c: FROG[2], w: '#ffffff', k: OUTLINE, m: '#e8789e', p: '#ff9cc0', y: FROG_BELLY });
}

/** A lily pad: a disc cut by its notch, lit on the left. */
function lilyPad(P: Painter, x: number, y: number, water: string): void {
  P.ellipse(x, y, 2, 1, C.leaf);
  P.px(x - 1, y - 1, C.leafLight);
  P.px(x - 2, y, C.leafLight);
  P.rect(x, y + 1, 2, 1, C.leafDark);
  P.px(x + 2, y, C.leafDark);
  P.px(x + 1, y - 1, water);
}

function frogFountain(frame: number): Sprite {
  const inWater = (x: number, y: number) => ((x - 15) / 11.45) ** 2 + ((y - 18) / 3.45) ** 2 <= 1;
  const curve = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - 14.5) / 14.5) ** 2));
  return sprite(30, 30, (P) => {
    // The basin's wall: cut stones following its curve, lit on the left, moss at its foot.
    for (let x = 1; x <= 28; x++) {
      const bottom = 24 + Math.round(4 * curve(x));
      const light = x < 5;
      const shade = x > 22;
      P.rect(x, 19, 1, bottom - 18, light ? GREY[0] : shade ? GREY[2] : GREY[1]);
      P.px(x, bottom, shade ? GREY_DEEP : GREY[2]);
      const course = 21 + Math.round(3 * curve(x));
      P.px(x, course, shade ? GREY_DEEP : GREY[2]);
      if (x % 6 === 2) P.rect(x, 19, 1, course - 19, shade ? GREY_DEEP : GREY[2]);
      if (x % 6 === 5) P.rect(x, course + 1, 1, bottom - course - 1, shade ? GREY_DEEP : GREY[2]);
      if (x % 6 === 3 && !shade) P.px(x, course + 1, GREY[0]);
    }
    for (const [x, y] of [[2, 24], [3, 25], [4, 26], [26, 26], [25, 27], [12, 28]] as const) P.px(x, y, MOSS);
    P.px(3, 24, C.leafLight);
    // The rim seen from above, lit on its back and left.
    P.ellipse(15, 18, 14, 5, GREY[1]);
    P.ellipse(14, 17, 13, 4, GREY[0]);
    P.px(28, 18, GREY[2]);
    P.px(27, 20, GREY[2]);
    P.rect(18, 22, 6, 1, GREY[2]);
    // The water: the inner wall's shade at the back, deep under it, lit in the middle.
    for (let y = 14; y <= 22; y++) {
      for (let x = 3; x <= 27; x++) {
        if (!inWater(x, y)) continue;
        const col = !inWater(x, y - 1) ? GREY_DEEP : !inWater(x, y - 2) ? POND[3] : x + (y - 18) * 3 < 11 || x > 22 ? POND[2] : POND[1];
        P.px(x, y, col);
      }
    }
    for (const [x, y, w] of [[8, 17, 3], [19, 19, 2], [6, 19, 1]] as const) P.rect(x, y, w, 1, POND[0]);
    // Rings where the jets fall.
    const ring = [1, 2, 3, 0][frame % 4];
    ripple(P, 10, 18, ring, POND[0]);
    ripple(P, 19, 18, ring, POND[0]);
    // Lily pads, one in flower.
    lilyPad(P, 6, 20, POND[2]);
    lilyPad(P, 24, 19, POND[2]);
    bloom(P, 24, 18, PINK, '#fff1a0');
    // The pedestal: a column with its collar, the bowl on top brimming with water.
    P.rect(13, 10, 4, 8, GREY[1]);
    P.rect(13, 10, 1, 8, GREY[0]);
    P.rect(16, 10, 1, 8, GREY[2]);
    P.rect(12, 13, 6, 1, GREY[0]);
    P.rect(12, 14, 6, 1, GREY[2]);
    P.px(17, 13, GREY[1]);
    P.rect(13, 10, 4, 1, GREY_DEEP);
    P.ellipse(15, 9, 5, 2, GREY[2]);
    P.ellipse(15, 8, 5, 1, GREY[0]);
    P.px(20, 8, GREY[1]);
    P.px(19, 9, GREY[1]);
    P.rect(18, 10, 2, 1, GREY_DEEP);
    P.rect(12, 8, 7, 1, POND[1]);
    P.px(13, 8, POND[0]);
    P.rect(17, 8, 2, 1, POND[2]);
    // Two frogs on the rim, one on a lily pad at the front.
    frog(P, 1, 11);
    frog(P, 22, 11);
    P.ellipse(15, 21, 3, 1, C.leaf);
    P.rect(13, 20, 2, 1, C.leafLight);
    P.rect(16, 22, 3, 1, C.leafDark);
    frog(P, 12, 15);
  }, true, 1, (P) => {
    // The jets, light and thin, running: from the frogs' mouths into the basin, the plume from the bowl.
    const water = (i: number) => ((i + 4 - frame) % 4 === 0 ? '#ffffff' : i % 2 ? C.waterLight : JET);
    for (const [x0, dir] of [[4, 1], [25, -1]] as const) {
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        if ((i + 4 - frame) % 4 === 2) continue;
        P.px(x0 + dir * i, Math.round(14 - 16 * t + 20 * t * t), water(i));
      }
      // The splash where it falls.
      const sx = x0 + dir * 6;
      if (frame % 2 === 0) {
        P.px(sx - 1, 17, WATER_MIST);
        P.px(sx + 1, 17, WATER_MIST);
      } else {
        P.px(sx, 16, '#ffffff');
      }
    }
    for (let y = 1; y <= 7; y++) P.px(15, y, water(y));
    for (const dir of [-1, 1]) {
      for (let k = 1; k <= 5; k++) {
        if ((k + 4 - frame) % 4 === 2) continue;
        P.px(15 + dir * Math.round(k * 0.8), Math.round(1 + k * k * 0.25), water(k));
      }
    }
    P.px(15, 0, frame % 2 ? '#ffffff' : WATER_MIST);
    // A drop running over the bowl's lip.
    P.px(10, 10 + (frame % 3), C.waterLight);
    P.px(20, 10 + ((frame + 1) % 3), C.waterLight);
  });
}

function fishermansHut(): Sprite {
  const BLUE: Tones = ['#a4c8ee', '#6a98cc', '#4f78ab', '#3d5f8c'];
  return sprite(30, 36, (P) => {
    // The deck it stands on: planks, their nails, the posts going down.
    P.rect(0, 32, 30, 4, C.wood);
    P.rect(0, 32, 30, 1, C.woodLight);
    P.rect(0, 35, 30, 1, C.woodDark);
    for (let x = 0; x < 30; x++) if (hash(x, 33) < 0.18) P.px(x, 33, '#d29a62');
    for (let x = 4; x < 30; x += 6) {
      P.rect(x, 33, 1, 2, C.woodDark);
      P.px(x - 1, 33, '#e8c08a');
    }
    for (const x of [1, 28]) P.rect(x, 33, 1, 3, '#7a4c31');
    // Blue planks, lit on the left, their grain, the shade of the eaves.
    P.rect(4, 15, 22, 17, BLUE[1]);
    for (let x = 6; x < 26; x += 3) P.rect(x, 15, 1, 17, BLUE[2]);
    for (let x = 5; x < 23; x++) if (hash(x, 4) < 0.3) P.rect(x, 18 + Math.floor(hash(x, 9) * 10), 1, 2, BLUE[0]);
    P.rect(4, 15, 1, 17, BLUE[0]);
    P.rect(23, 15, 3, 17, BLUE[3]);
    P.rect(23, 15, 1, 17, BLUE[2]);
    P.rect(4, 31, 22, 1, BLUE[3]);
    // The gable roof, red tiles in rows, white boards along its edges.
    for (let y = 2; y <= 16; y++) {
      const half = y - 1;
      const x0 = Math.max(0, 15 - half);
      const x1 = Math.min(29, 14 + half);
      P.rect(x0, y, x1 - x0 + 1, 1, ROOF_RED[1]);
      P.rect(x0, y, Math.max(1, (x1 - x0) >> 2), 1, ROOF_RED[0]);
      P.rect(15, y, x1 - 14, 1, ROOF_RED[2]);
      if ((y - 2) % 3 === 2) {
        for (let x = x0; x <= x1; x++) P.px(x, y, (x + y) % 4 === 0 ? ROOF_RED[1] : x < 15 ? ROOF_RED[2] : ROOF_RED[3]);
      }
      if ((y - 2) % 3 === 0 && y > 2) for (let x = x0 + 2; x < 15; x += 4) P.px(x + (y % 2), y, ROOF_RED[0]);
      P.px(x0, y, '#ffffff');
      P.px(x1, y, '#d8d2c8');
      if (x0 + 1 < 15) P.px(x0 + 1, y, '#f3ece2');
    }
    P.rect(14, 0, 2, 3, '#ffffff');
    P.px(15, 0, '#d8d2c8');
    P.rect(4, 17, 22, 1, BLUE[3]);
    P.rect(4, 18, 22, 1, BLUE[2]);
    // A porthole in the gable, its brass ring.
    P.disc(15, 10, 2, GOLD[1]);
    P.px(13, 9, GOLD[0]);
    P.px(14, 8, GOLD[0]);
    P.px(17, 11, GOLD[2]);
    P.px(16, 12, GOLD[2]);
    P.disc(15, 10, 1, '#9ccdf0');
    P.px(14, 9, '#ffffff');
    P.px(16, 11, '#6fb2e2');
    // The door and its white frame, a fish sign over it.
    P.rect(11, 21, 8, 11, '#ffffff');
    P.rect(18, 21, 1, 11, '#d8d2c8');
    plankDoor(P, 12, 22, 6, 10, ROOF_RED);
    P.map(12, 18, ['.aab.c', 'aakbbc', '.aab.c'], { a: C.orange, b: C.orangeDark, c: '#d46a1f', k: OUTLINE });
    // A window with its flower box, a lifebuoy under it.
    framedWindow(P, 6, 20, 4, 4, { frame: '#ffffff', flowers: true });
    P.disc(8, 29, 2, '#ffffff');
    P.px(6, 29, RED[1]);
    P.px(10, 29, RED[1]);
    P.px(8, 27, RED[1]);
    P.px(8, 31, RED[1]);
    P.px(7, 28, '#ffffff');
    P.px(9, 30, '#d8d2c8');
    P.px(8, 29, BLUE[2]);
    // A net hung on the right wall, its floats.
    for (let y = 19; y < 30; y++) for (let x = 19; x < 25; x++) if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) P.px(x, y, (x + y) % 2 ? '#efe3c6' : '#d9c8a2');
    P.px(20, 19, C.orange);
    P.px(23, 23, RED[1]);
    P.px(21, 27, C.orange);
    P.px(24, 29, RED[1]);
    // The lantern by the door.
    P.rect(19, 20, 1, 2, IRON);
    P.rect(20, 21, 2, 3, IRON);
    P.px(20, 22, C.glow);
    P.px(21, 22, '#fff3c4');
    P.px(20, 20, IRON_LIGHT);
    // A rod leaning on the left, its line and float; a bucket with a fish at the front right; a coil of rope.
    P.line(1, 31, 3, 4, '#9a6639');
    P.line(2, 31, 3, 24, '#c38a55');
    P.line(3, 4, 4, 3, '#9a6639');
    P.line(4, 4, 4, 11, '#e6dccd');
    P.px(4, 12, RED[1]);
    P.px(4, 13, '#ffffff');
    P.rect(25, 28, 4, 4, GREY[1]);
    P.rect(25, 28, 1, 4, GREY[0]);
    P.rect(28, 28, 1, 4, GREY[2]);
    P.rect(25, 28, 4, 1, GREY[2]);
    P.rect(25, 30, 4, 1, GREY[2]);
    P.px(27, 26, '#9ccdf0');
    P.px(26, 27, '#6fb2e2');
    P.px(27, 27, '#9ccdf0');
    P.px(28, 27, '#6fb2e2');
    P.px(26, 26, '#ffffff');
    P.ellipse(12, 33, 2, 1, '#e3cf9e');
    P.px(11, 33, '#c4a26a');
    P.px(13, 33, '#c4a26a');
    P.px(12, 32, '#f5e7bf');
  });
}
const HUT_GLOWS: Glow[] = [{ x: 22, y: 23, r: 12 }, { x: 8, y: 22, r: 8 }];

/** A wheel: a tyre lit on its top left, a rim, spokes to the hub; `disc` fills between the spokes (a cart's wheel). */
function wheel(P: Painter, cx: number, cy: number, r: number, tyre: Three, rim: string, spoke: string, spokes: number, disc?: string): void {
  if (disc) P.disc(cx, cy, r - 1, disc);
  for (let y = -r - 1; y <= r + 1; y++) {
    for (let x = -r - 1; x <= r + 1; x++) {
      const dist = Math.sqrt(x * x + y * y);
      if (dist >= r - 0.5 && dist < r + 0.6) P.px(cx + x, cy + y, x + y < -r * 0.6 ? tyre[0] : x + y > r * 0.6 ? tyre[2] : tyre[1]);
      else if (r >= 4 && dist >= r - 1.5 && dist < r - 0.5) P.px(cx + x, cy + y, rim);
    }
  }
  for (let a = 0; a < spokes; a++) {
    const ang = (a / spokes) * Math.PI * 2 + 0.3;
    const len = r >= 4 ? r - 2 : r - 1;
    P.line(cx, cy, Math.round(cx + Math.cos(ang) * len), Math.round(cy + Math.sin(ang) * len), spoke);
  }
  P.px(cx, cy, IRON);
}

const BIKE: Three = ['#a6e8d2', '#62c4a4', '#3f9a7e'];
const TYRE: Three = [IRON_LIGHT, IRON, '#3f3331'];

function flowerBicycleFace(): Sprite {
  return sprite(16, 21, (P) => {
    wheel(P, 3, 16, 3, TYRE, '#dfe3ea', '#dfe3ea', 6);
    wheel(P, 12, 16, 3, TYRE, '#dfe3ea', '#dfe3ea', 6);
    // Mudguards over the wheels.
    for (const cx of [3, 12]) {
      P.px(cx - 2, 12, BIKE[0]);
      P.rect(cx - 1, 11, 3, 1, BIKE[1]);
      P.px(cx + 2, 12, BIKE[2]);
    }
    // A step-through frame, the chainring and its pedal, the saddle on its spring, the handlebar and its bell.
    P.line(3, 16, 7, 16, BIKE[2]);
    P.line(7, 16, 5, 9, BIKE[1]);
    P.line(6, 16, 4, 10, BIKE[0]);
    P.line(7, 16, 11, 10, BIKE[1]);
    P.line(8, 16, 11, 11, BIKE[2]);
    P.line(11, 9, 12, 16, BIKE[1]);
    P.line(5, 9, 3, 16, BIKE[2]);
    P.px(7, 16, '#dfe3ea');
    P.px(6, 16, IRON_LIGHT);
    P.line(7, 16, 8, 18, IRON);
    P.rect(8, 18, 2, 1, IRON_LIGHT);
    P.rect(4, 8, 4, 1, '#7a4c31');
    P.rect(4, 7, 3, 1, '#9a6542');
    P.px(4, 7, '#c08657');
    P.px(5, 9, IRON);
    P.rect(10, 7, 2, 2, BIKE[2]);
    P.px(10, 7, BIKE[1]);
    P.px(9, 6, IRON);
    P.px(10, 6, IRON);
    P.px(8, 6, '#f6e5c8');
    P.px(11, 5, GOLD[1]);
    P.px(11, 4, GOLD[0]);
    // A pot of flowers on the back rack.
    P.rect(0, 10, 4, 1, IRON_LIGHT);
    P.rect(0, 8, 3, 2, '#d4764f');
    P.px(0, 8, '#e08a6a');
    P.px(2, 9, '#b25a3a');
    P.rect(0, 7, 3, 1, '#b25a3a');
    P.px(0, 7, '#d4764f');
    bloom(P, 1, 4, PINK);
    P.px(0, 6, C.leaf);
    P.px(2, 6, C.leafDark);
    P.px(1, 6, C.leafLight);
    // The wicker basket, full of flowers spilling over.
    P.rect(11, 8, 5, 4, WICKER[1]);
    for (let y = 8; y < 12; y++) for (let x = 11 + (y % 2); x < 15; x += 2) P.px(x, y, WICKER[0]);
    P.rect(15, 8, 1, 4, WICKER[2]);
    P.rect(11, 8, 5, 1, '#f0d39c');
    P.rect(11, 11, 5, 1, WICKER[2]);
    for (const [x, y] of [[11, 7], [13, 6], [15, 7]] as const) {
      P.px(x, y + 1, C.leafDark);
      P.px(x - 1, y + 1, C.leaf);
    }
    leaf(P, 10, 6, true);
    bloom(P, 12, 5, PINK);
    bloom(P, 15, 5, YELLOW, '#e0475b');
    bloom(P, 13, 3, WHITE_BLOOM);
    P.px(14, 7, '#ff8fb8');
    P.px(11, 12, C.leaf);
    P.px(11, 13, C.leafDark);
    P.px(15, 12, C.leafLight);
    // The kickstand.
    P.line(7, 17, 8, 19, IRON);
  });
}

/** Seen from the front: the front wheel edge on, the back one behind it, higher; the basket and its flowers on top. */
function flowerBicycleProfile(): Sprite {
  return sprite(12, 22, (P) => {
    // The back wheel and its mudguard, the saddle.
    P.rect(5, 2, 2, 8, IRON);
    P.px(5, 2, IRON_LIGHT);
    P.px(5, 3, IRON_LIGHT);
    P.rect(5, 1, 2, 1, BIKE[1]);
    P.rect(5, 4, 2, 9, BIKE[2]);
    P.px(5, 4, BIKE[1]);
    P.rect(4, 4, 4, 1, '#7a4c31');
    P.rect(4, 3, 4, 1, '#9a6542');
    P.px(4, 3, '#c08657');
    // The fork, the front wheel edge on, its mudguard.
    P.rect(5, 9, 2, 6, BIKE[1]);
    P.px(5, 9, BIKE[0]);
    P.rect(5, 14, 2, 7, IRON);
    P.rect(5, 14, 1, 7, IRON_LIGHT);
    P.px(5, 20, '#3f3331');
    P.px(6, 20, '#3f3331');
    P.rect(5, 14, 2, 1, BIKE[1]);
    P.px(5, 14, BIKE[0]);
    P.rect(5, 17, 2, 1, '#dfe3ea');
    // The handlebar, its grips and bell.
    P.rect(1, 9, 10, 1, IRON);
    P.rect(1, 9, 4, 1, IRON_LIGHT);
    P.px(0, 10, '#f6e5c8');
    P.px(0, 9, '#fff6e0');
    P.px(11, 10, '#e3cf9e');
    P.px(11, 9, '#f6e5c8');
    P.px(9, 8, GOLD[1]);
    P.px(9, 7, GOLD[0]);
    // The basket and its flowers, the lamp under it.
    P.rect(2, 11, 8, 4, WICKER[1]);
    for (let y = 11; y < 15; y++) for (let x = 2 + (y % 2); x < 9; x += 2) P.px(x, y, WICKER[0]);
    P.rect(9, 11, 1, 4, WICKER[2]);
    P.rect(2, 11, 8, 1, '#f0d39c');
    P.rect(2, 14, 8, 1, WICKER[2]);
    P.rect(5, 15, 2, 2, '#fff6e0');
    P.px(5, 15, '#ffffff');
    P.px(6, 16, C.glow);
    for (const x of [2, 5, 8]) P.px(x, 10, C.leafDark);
    P.px(3, 10, C.leaf);
    P.px(7, 10, C.leafLight);
    bloom(P, 3, 9, PINK);
    bloom(P, 8, 9, YELLOW, '#e0475b');
    bloom(P, 6, 7, WHITE_BLOOM);
    bloom(P, 2, 6, LILAC, '#fff1a0');
    leaf(P, 9, 7, false);
  });
}

// -----------------------------------------------
// LEVELS 41 TO 43
// -----------------------------------------------

/** A puffy turret: a round tube with its bulges, a yellow cone and its pompom, sometimes a pennant. */
function turret(P: Painter, x: number, top: number, bottom: number, t: Three, flag: string | null): void {
  P.rect(x, top, 6, bottom - top, t[1]);
  P.rect(x, top, 2, bottom - top, t[0]);
  P.rect(x + 4, top, 2, bottom - top, t[2]);
  P.rect(x + 1, top + 1, 1, bottom - top - 2, '#ffffff');
  for (let y = top + 3; y < bottom - 1; y += 4) {
    P.rect(x, y, 6, 1, t[2]);
    P.px(x + 1, y + 1, t[0]);
    P.px(x + 1, y, t[1]);
  }
  // The cone, striped, lit on its left.
  for (let i = 0; i < 5; i++) {
    const half = Math.ceil(i * 0.8);
    const y = top - 5 + i;
    P.rect(x + 3 - half, y, 1 + 2 * half, 1, YELLOW[1]);
    P.px(x + 3 - half, y, YELLOW[0]);
    if (half > 0) P.px(x + 3 + half, y, YELLOW[2]);
  }
  P.rect(x - 1, top - 1, 8, 1, YELLOW[2]);
  P.rect(x - 1, top - 1, 2, 1, YELLOW[1]);
  P.px(x + 2, top - 3, YELLOW[0]);
  P.px(x + 4, top - 2, '#ffffff');
  P.px(x + 3, top - 6, '#ffffff');
  if (flag) {
    P.rect(x + 3, top - 9, 1, 3, IRON);
    P.rect(x + 4, top - 9, 2, 1, flag);
    P.px(x + 4, top - 8, flag);
    P.px(x + 6, top - 9, flag);
  }
}

function bouncyCastle(): Sprite {
  return sprite(30, 32, (P) => {
    turret(P, 2, 10, 20, CASTLE_LEFT, '#ffd84a');
    turret(P, 22, 10, 20, CASTLE_RIGHT, '#ff8fb8');
    // The back wall, its puffy merlons and tubes, a round window of mesh.
    P.rect(6, 11, 18, 8, CASTLE_WALL[1]);
    for (let x = 6; x < 24; x += 4) {
      P.disc(x + 2, 11, 2, CASTLE_WALL[1]);
      P.px(x + 1, 10, CASTLE_WALL[0]);
      P.px(x + 2, 9, '#ffffff');
      P.px(x + 3, 12, CASTLE_WALL[2]);
      P.rect(x + 1, 12, 1, 6, CASTLE_WALL[0]);
      P.rect(x + 3, 13, 1, 5, CASTLE_WALL[2]);
    }
    P.disc(15, 14, 2, CASTLE_WALL[2]);
    for (let y = 12; y <= 16; y++) for (let x = 13; x <= 17; x++) if ((x + y) % 2 === 0 && (x - 15) ** 2 + (y - 14) ** 2 <= 2) P.px(x, y, '#ffffff');
    // The bouncing floor, seen from above: its quilted seams, a star, two balls to play with.
    P.rect(5, 18, 20, 7, CASTLE_FLOOR[1]);
    P.rect(5, 18, 20, 1, CASTLE_FLOOR[2]);
    for (let x = 7; x < 24; x += 4) {
      P.rect(x, 19, 1, 6, CASTLE_FLOOR[0]);
      P.rect(x + 1, 19, 1, 6, CASTLE_FLOOR[2]);
    }
    P.map(13, 19, ['..a..', 'aaaaa', '.aba.', '.a.a.'], { a: YELLOW[1], b: YELLOW[0] });
    for (const [x, y, t] of [[9, 22, RED], [20, 21, YELLOW]] as const) {
      P.rect(x, y, 2, 2, t[1]);
      P.px(x, y, t[0]);
      P.px(x + 1, y + 1, t[2]);
    }
    // The front turrets, then the puffy front cushion between them, starred, its step in the middle.
    turret(P, 0, 16, 31, CASTLE_LEFT, null);
    turret(P, 24, 16, 31, CASTLE_RIGHT, null);
    // The cushion: a fat tube along its top, its shine, then the wall in puffy panels.
    P.rect(6, 25, 18, 6, CASTLE_BASE[1]);
    P.rect(6, 27, 18, 1, CASTLE_BASE[2]);
    for (let x = 7; x < 24; x += 4) {
      P.px(x, 25, CASTLE_BASE[0]);
      P.px(x + 1, 25, '#ffffff');
      P.px(x + 3, 26, CASTLE_BASE[2]);
    }
    for (let x = 6; x < 24; x += 6) {
      P.rect(x + 5, 28, 1, 3, CASTLE_BASE[2]);
      P.rect(x, 28, 1, 3, CASTLE_BASE[0]);
    }
    P.rect(6, 30, 18, 1, CASTLE_BASE[2]);
    for (const x of [7, 13, 19]) {
      P.px(x + 1, 28, YELLOW[1]);
      P.px(x, 29, YELLOW[1]);
      P.px(x + 1, 29, YELLOW[0]);
      P.px(x + 2, 29, YELLOW[2]);
    }
  });
}

function duckHouse(): Sprite {
  const TEAL: Three = ['#c8efe6', '#8fd6c6', '#5fae9c'];
  return sprite(14, 19, (P) => {
    // A bit of water, its ripples, the shade of the raft on it.
    P.ellipse(7, 16, 7, 2, POND[3]);
    P.ellipse(7, 15, 7, 2, POND[2]);
    P.ellipse(6, 15, 5, 1, POND[1]);
    P.rect(1, 16, 3, 1, POND[0]);
    P.rect(9, 17, 2, 1, POND[1]);
    P.px(0, 15, POND[0]);
    P.rect(3, 15, 8, 1, POND[3]);
    // The raft, its planks and their ends.
    P.rect(2, 12, 10, 3, C.wood);
    P.rect(2, 12, 10, 1, C.woodLight);
    P.rect(2, 14, 10, 1, C.woodDark);
    for (let x = 4; x < 12; x += 3) P.px(x, 13, C.woodDark);
    P.px(2, 13, C.woodLight);
    // The little house: boards lit on the left, a round door, a perch.
    P.rect(3, 6, 8, 6, TEAL[1]);
    P.rect(3, 6, 1, 6, TEAL[0]);
    P.rect(9, 6, 2, 6, TEAL[2]);
    for (let y = 9; y < 12; y += 2) P.rect(4, y, 5, 1, '#7cc4b3');
    P.rect(3, 7, 8, 1, TEAL[2]);
    P.rect(6, 8, 2, 1, '#5e3824');
    P.rect(5, 9, 4, 3, '#5e3824');
    P.px(5, 9, '#3f2a20');
    P.rect(6, 11, 2, 1, '#e2c472');
    P.px(8, 11, '#c4a052');
    // The roof: red tiles in rows, a white edge, a lit window under the ridge.
    for (let y = 1; y <= 6; y++) {
      const half = y + 1;
      P.rect(7 - half, y, 2 * half, 1, ROOF_RED[1]);
      P.px(7 - half, y, ROOF_RED[0]);
      P.px(8 - half, y, ROOF_RED[0]);
      P.rect(7, y, half, 1, ROOF_RED[2]);
      if (y % 2 === 0) for (let x = 8 - half + (y % 4 === 0 ? 1 : 0); x < 6 + half; x += 2) P.px(x, y, x < 7 ? ROOF_RED[2] : ROOF_RED[3]);
    }
    P.rect(1, 6, 12, 1, '#ffffff');
    P.rect(9, 6, 4, 1, '#d8d2c8');
    P.rect(6, 0, 2, 1, ROOF_RED[3]);
    P.px(6, 0, ROOF_RED[1]);
    P.rect(6, 3, 2, 2, C.glow);
    P.px(6, 3, '#fff3c4');
    P.px(7, 4, '#e8b54a');
    // A duckling paddling beside it, a lily pad.
    P.rect(10, 15, 3, 2, '#ffd84a');
    P.px(10, 15, '#ffe58a');
    P.px(11, 16, '#e0ae2a');
    P.px(9, 15, '#ffd84a');
    P.rect(11, 13, 2, 2, '#ffd84a');
    P.px(11, 13, '#ffe58a');
    P.px(12, 14, '#e0ae2a');
    P.px(13, 14, C.orange);
    P.px(12, 13, OUTLINE);
    P.rect(9, 17, 5, 1, POND[0]);
    lilyPad(P, 2, 17, POND[3]);
  });
}
const DUCK_HOUSE_GLOWS: Glow[] = [{ x: 8, y: 5, r: 7 }];

function gazebo(): Sprite {
  const ROOF: Tones = ['#c8ecd9', '#93d1b5', '#6aae92', '#4f8f75'];
  const IRONW = WHITE_PAINT;
  return sprite(30, 40, (P) => {
    // The round stone floor, its tiles, the step in front.
    P.ellipse(15, 35, 14, 4, C.stoneDark);
    P.ellipse(15, 34, 14, 3, C.stone);
    P.ellipse(14, 33, 11, 2, '#f4efe6');
    for (const [x, y] of [[6, 33], [10, 32], [15, 32], [20, 32], [24, 33], [8, 35], [13, 35], [18, 35], [22, 35]] as const) P.px(x, y, C.stoneDark);
    P.rect(2, 36, 26, 1, '#b5a894');
    P.rect(11, 37, 8, 2, C.stoneDark);
    P.rect(11, 37, 8, 1, C.stone);
    P.px(11, 37, '#f4efe6');
    P.rect(18, 37, 1, 2, '#b5a894');
    // The back columns and railing in the shade; a round table, a teapot and two cups.
    for (const x of [8, 21]) P.rect(x, 15, 1, 18, IRONW[2]);
    P.ellipse(15, 29, 3, 1, '#ffffff');
    P.rect(13, 30, 5, 1, '#e3dccd');
    P.rect(14, 31, 3, 2, IRONW[2]);
    P.px(14, 31, IRONW[1]);
    P.rect(14, 27, 3, 2, PINK[1]);
    P.px(14, 27, PINK[0]);
    P.px(15, 26, PINK[2]);
    P.px(17, 27, PINK[2]);
    P.px(13, 28, PINK[1]);
    P.px(12, 28, '#ffffff');
    P.px(18, 28, '#ffffff');
    // A lantern hanging in the middle.
    P.rect(15, 14, 1, 6, IRON);
    P.rect(14, 20, 3, 4, IRON);
    P.rect(13, 20, 5, 1, IRON);
    P.px(15, 21, C.glow);
    P.px(15, 22, '#fff3c4');
    P.rect(14, 24, 3, 1, IRON);
    P.px(15, 25, IRON);
    // The side railings, either side of the way in.
    for (const [x0, x1] of [[5, 11], [19, 25]] as const) {
      P.rect(x0, 29, x1 - x0, 4, '#ffffff');
      for (let y = 30; y < 33; y++) for (let x = x0; x < x1; x++) if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) P.px(x, y, '#dfe3ea');
      P.rect(x0, 29, x1 - x0, 1, IRONW[0]);
      P.rect(x0, 33, x1 - x0, 1, IRONW[2]);
    }
    // The front columns, lit on the left, their capitals and bases, a rose climbing the left one.
    for (const x of [3, 25]) {
      P.rect(x, 14, 2, 21, IRONW[1]);
      P.rect(x, 15, 1, 20, IRONW[0]);
      P.rect(x + 1, 15, 1, 20, IRONW[2]);
      P.rect(x - 1, 16, 4, 1, IRONW[0]);
      P.px(x + 2, 16, IRONW[2]);
      P.rect(x - 1, 33, 4, 2, IRONW[2]);
      P.rect(x - 1, 33, 4, 1, IRONW[1]);
      P.px(x - 1, 33, IRONW[0]);
    }
    for (let y = 18; y < 33; y += 3) {
      P.px(2 + (y % 2) * 3, y, C.leafDark);
      P.px(3 + ((y + 1) % 2), y + 1, C.leaf);
      P.px(2 + ((y + 1) % 2) * 3, y + 2, C.leafLight);
    }
    bigRose(P, 1, 20, PINK);
    rose(P, 4, 25, RED);
    bigRose(P, 1, 29, PINK);
    rose(P, 4, 18, PINK);
    for (let y = 22; y < 33; y += 4) {
      P.px(27, y, C.leaf);
      P.px(24, y + 2, C.leafDark);
    }
    rose(P, 26, 27, PINK);
    // A basket of flowers hanging from the right column.
    P.rect(22, 18, 1, 2, IRON);
    P.rect(20, 20, 5, 2, WICKER[1]);
    P.rect(20, 20, 5, 1, WICKER[0]);
    P.px(24, 21, WICKER[2]);
    bloom(P, 21, 19, PINK);
    bloom(P, 24, 19, WHITE_BLOOM, '#ffd84a');
    P.px(20, 22, C.leaf);
    P.px(23, 22, C.leafDark);
    // The iron lace between the columns: swags and little hearts.
    for (let x = 5; x < 25; x++) {
      const k = (x - 5) % 5;
      P.px(x, 15 + [0, 1, 2, 1, 0][k], IRONW[0]);
      if (k === 2) P.px(x, 16, IRONW[1]);
    }
    P.rect(3, 14, 24, 1, IRONW[1]);
    // The round roof: a dome of copper gone green, its ribs and their shine, a scalloped edge, a gold finial.
    for (let y = 3; y <= 13; y++) {
      const t = (14 - y) / 11;
      const half = Math.round(15 * Math.sqrt(Math.max(0, 1 - t * t * t)));
      P.rect(15 - half, y, 2 * half, 1, ROOF[1]);
      P.rect(15 - half, y, Math.max(1, half >> 1), 1, ROOF[0]);
      P.rect(15 + (half >> 1), y, half - (half >> 1), 1, ROOF[2]);
      P.px(14 + half, y, ROOF[3]);
      for (const k of [-0.55, 0.05, 0.6]) {
        const rx = 15 + Math.round(k * half);
        P.px(rx, y, ROOF[3]);
        if (k < 0.5) P.px(rx - 1, y, k < 0 ? '#e6f7ee' : ROOF[0]);
      }
    }
    P.rect(8, 6, 3, 1, '#e6f7ee');
    P.px(7, 7, '#e6f7ee');
    // The valance: scallops in mint and white.
    for (let x = 0; x < 30; x++) {
      const k = Math.floor(x / 3) % 2;
      P.px(x, 13, k ? '#ffffff' : ROOF[1]);
      if (x % 3 !== 2) P.px(x, 14, k ? (x % 3 === 0 ? '#ffffff' : '#e3e6ec') : x % 3 === 0 ? ROOF[1] : ROOF[2]);
    }
    P.rect(14, 1, 2, 2, C.gold);
    P.px(14, 1, C.goldLight);
    P.px(15, 2, C.goldDark);
    P.rect(13, 3, 4, 1, C.goldDark);
    P.px(13, 3, C.gold);
    P.px(15, 0, C.goldLight);
    P.px(14, 0, C.gold);
  });
}
const GAZEBO_GLOWS: Glow[] = [{ x: 16, y: 22, r: 16 }];

/** A plinth of marble: a top slab overhanging, a die with a recessed panel, a base slab; lit on the left. */
function plinth(P: Painter, x0: number, w: number, y0: number, trim: string | null): void {
  // The top slab.
  P.rect(x0 - 1, y0, w + 2, 2, MARBLE[1]);
  P.rect(x0 - 1, y0, w + 2, 1, MARBLE[0]);
  P.px(x0 + w, y0, MARBLE[1]);
  P.px(x0 + w, y0 + 1, MARBLE[2]);
  P.rect(x0, y0 + 2, w, 1, trim ?? MARBLE[2]);
  // The die.
  P.rect(x0, y0 + 3, w, 4, MARBLE[1]);
  P.rect(x0, y0 + 3, 1, 4, MARBLE[0]);
  P.rect(x0 + w - 2, y0 + 3, 2, 4, MARBLE[2]);
  P.rect(x0 + 2, y0 + 3, w - 5, 1, MARBLE[2]);
  P.rect(x0 + 2, y0 + 3, 1, 3, MARBLE[2]);
  P.rect(x0 + 3, y0 + 6, w - 6, 1, MARBLE[0]);
  P.px(x0 + 2 + (w >> 2), y0 + 5, '#cfc6b8');
  // The base slab.
  P.rect(x0 - 1, y0 + 7, w + 2, 2, MARBLE[1]);
  P.rect(x0 - 1, y0 + 7, w + 2, 1, MARBLE[0]);
  P.rect(x0 + w - 1, y0 + 7, 2, 2, MARBLE[2]);
  P.rect(x0 - 1, y0 + 8, w + 2, 1, MARBLE[2]);
  P.px(x0 - 1, y0 + 8, MARBLE[1]);
}

function catStatue(): Sprite {
  return sprite(14, 25, (P) => {
    plinth(P, 1, 12, 16, null);
    // A pink heart inlaid in the panel; moss at the foot.
    P.map(5, 19, ['a.a', 'aaa', '.b.'], { a: '#f2b8c6', b: '#d998a6' });
    P.px(5, 19, '#ffd0dc');
    P.px(1, 24, MOSS);
    P.px(2, 24, C.leafLight);
    P.px(12, 17, MOSS);
    P.px(0, 23, MOSS);
    // The sitting cat: round body, chest, haunch, front paws, the tail curled round them.
    ball(P, 7, 12, 4, 4, MARBLE);
    P.ellipse(6, 12, 1, 2, '#ffffff');
    P.px(5, 11, MARBLE[0]);
    P.px(9, 11, MARBLE[2]);
    P.px(10, 12, MARBLE_DEEP);
    P.px(10, 13, MARBLE[2]);
    P.rect(4, 15, 2, 1, MARBLE[0]);
    P.rect(7, 15, 2, 1, MARBLE[1]);
    P.px(6, 15, MARBLE[2]);
    P.px(9, 15, MARBLE[2]);
    P.rect(9, 15, 3, 1, MARBLE[1]);
    P.px(11, 15, MARBLE[2]);
    P.px(12, 14, MARBLE[1]);
    P.px(12, 13, MARBLE[2]);
    P.px(12, 12, MARBLE[2]);
    P.px(11, 11, MARBLE[1]);
    P.px(11, 10, MARBLE[0]);
    P.rect(4, 16, 8, 1, MARBLE[2]);
    P.px(4, 16, MARBLE[1]);
    // Its head: round cheeks, ears with their hollows, eyes closed, a pink nose, a smile.
    ball(P, 7, 5, 4, 3, MARBLE);
    P.map(3, 0, ['.a.....c.', '.aa...bc.', '.ap...pc.'], { a: MARBLE[0], b: MARBLE[1], c: MARBLE[2], p: '#ecd6d0' });
    P.px(5, 5, MARBLE_DEEP);
    P.px(6, 6, MARBLE_DEEP);
    P.px(9, 5, MARBLE_DEEP);
    P.px(8, 6, MARBLE_DEEP);
    P.px(7, 6, '#e0a8b0');
    P.px(6, 7, MARBLE[2]);
    P.px(8, 7, MARBLE[2]);
    P.px(3, 6, MARBLE[0]);
    P.px(4, 7, MARBLE[1]);
    // A pink bow at its neck.
    P.map(5, 8, ['aaKbb', '.a.b.'], { a: '#ff8fb8', b: '#e8789e', K: '#ffc0d6' });
    P.px(7, 8, '#e8789e');
  });
}

// -----------------------------------------------
// LEVELS 44 AND 45
// -----------------------------------------------

/** Leaves and roses round a point: a clump of the climbing rose. */
function roseClump(P: Painter, x: number, y: number, seed: number): void {
  P.px(x, y, C.leafDark);
  P.px(x + 1, y, C.leaf);
  P.px(x, y + 1, C.leaf);
  P.px(x - 1, y, hash(seed, 1) < 0.5 ? C.leafLight : C.leafDark);
  P.px(x + 1, y + 1, C.leafDark);
  P.px(x - 1, y - 1, hash(seed, 4) < 0.5 ? C.leafPale : C.leafLight);
  const r = hash(seed, 2);
  const t = hash(seed, 3) < 0.6 ? PINK : RED;
  if (r < 0.25) bigRose(P, x - 1, y - 1, t);
  else if (r < 0.55) rose(P, x - 1, y - 1, t);
  else if (r < 0.65) P.px(x, y - 1, WHITE_BLOOM[0]);
}

/** The fairy lights along the arch: a warm dot and its halo. */
function fairyLight(P: Painter, x: number, y: number): void {
  P.px(x, y, '#fff3c4');
  P.px(x + 1, y, C.glow);
}

const ROSE_ARCH_LIGHTS: readonly (readonly [number, number])[] = [[2, 16], [5, 8], [10, 3], [16, 1], [22, 3], [26, 8], [28, 16]];

/** A white trellis post: two rails lit on the left, crossed slats between them. */
function trellisPost(P: Painter, x: number, top: number, bottom: number): void {
  P.rect(x, top, 3, bottom - top, '#ece6dc');
  P.rect(x, top, 1, bottom - top, '#ffffff');
  P.rect(x + 2, top, 1, bottom - top, '#d8d2c8');
  for (let y = top + 1; y < bottom; y++) P.px(x + 1, y, (y % 4 === 0 || y % 4 === 2) ? '#ffffff' : '#c9c1b4');
}

function roseArchFace(): Sprite {
  return sprite(30, 34, (P) => {
    // White trellis posts, the arch over them: two rails and their rungs.
    for (const x of [1, 26]) trellisPost(P, x, 15, 34);
    for (let a = 0; a <= 180; a += 2) {
      const r = (a * Math.PI) / 180;
      for (const R of [12, 13, 14]) P.px(Math.round(15 - R * Math.cos(r)), Math.round(15 - R * Math.sin(r)), R === 14 ? '#ffffff' : R === 12 ? '#d8d2c8' : '#ece6dc');
    }
    for (let a = 6; a < 180; a += 12) {
      const r = (a * Math.PI) / 180;
      P.px(Math.round(15 - 13 * Math.cos(r)), Math.round(15 - 13 * Math.sin(r)), '#c9c1b4');
    }
    // Leaves and roses all along.
    let seed = 0;
    for (let a = 0; a <= 180; a += 12) {
      const r = (a * Math.PI) / 180;
      roseClump(P, Math.round(15 - 13 * Math.cos(r)), Math.round(15 - 13 * Math.sin(r)), seed++);
    }
    for (let y = 17; y < 33; y += 3) {
      roseClump(P, 2 + (y % 2), y, seed++);
      roseClump(P, 27 - (y % 2), y, seed++);
    }
    bigRose(P, 6, 4, PINK);
    bigRose(P, 21, 4, RED);
    bigRose(P, 14, 0, PINK);
    bigRose(P, 1, 23, RED);
    bigRose(P, 26, 27, PINK);
    rose(P, 3, 12, WHITE_BLOOM);
    rose(P, 25, 13, WHITE_BLOOM);
    // A spray hanging from the top of the arch.
    P.px(12, 3, C.leaf);
    P.px(12, 4, C.leafDark);
    P.px(19, 3, C.leaf);
    P.px(19, 4, C.leafDark);
    P.px(19, 5, PINK[1]);
    for (const [x, y] of ROSE_ARCH_LIGHTS) fairyLight(P, x, y);
    tuft(P, 1, 33);
    tuft(P, 26, 33);
    P.px(4, 33, C.leafLight);
    P.px(25, 33, C.leaf);
  });
}
const ROSE_ARCH_FACE_GLOWS: Glow[] = [[5, 8], [16, 1], [26, 8], [2, 16], [28, 16]].map(([x, y]) => ({ x: x + 1, y: y + 1, r: 9, tint: '255, 220, 150' }));

/** Turned a quarter: the front post at the bottom, the back one higher, the leafy arch rising between them. */
function roseArchProfile(): Sprite {
  const foot = 55;
  const point = (t: number) => {
    const d = 14 - 14 * Math.cos(t);
    const h = 19 + 14 * Math.sin(t);
    return foot - Math.round(d + h);
  };
  return sprite(14, 56, (P) => {
    // Back post, then the arch from its back to its front, then the front post.
    P.rect(5, foot - 28 - 19, 4, 19, '#ece6dc');
    P.rect(5, foot - 28 - 19, 1, 19, '#f6f1ea');
    P.rect(8, foot - 28 - 19, 1, 19, '#d8d2c8');
    for (let y = foot - 46; y < foot - 28; y += 3) P.rect(6, y, 2, 1, '#c9c1b4');
    for (let i = 0; i <= 60; i++) {
      const t = Math.PI - (i / 60) * Math.PI;
      const y = point(t);
      P.rect(4, y, 6, 2, '#ece6dc');
      P.px(4, y, '#ffffff');
      P.px(9, y + 1, '#d8d2c8');
      if (i % 5 === 0) P.rect(5, y + 1, 4, 1, '#c9c1b4');
    }
    let seed = 7;
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI - (i / 12) * Math.PI;
      roseClump(P, 4 + (i % 3) * 2, point(t), seed++);
    }
    for (let y = foot - 44; y < foot - 28; y += 4) roseClump(P, 5 + (y % 2) * 3, y, seed++);
    bigRose(P, 2, point(Math.PI / 2) - 1, PINK);
    bigRose(P, 8, point(0.9), RED);
    trellisPost(P, 5, foot - 19, foot + 1);
    P.rect(8, foot - 19, 1, 20, '#d8d2c8');
    for (let y = foot - 16; y < foot; y += 4) roseClump(P, 5 + (y % 2) * 3, y, seed++);
    bigRose(P, 4, foot - 11, RED);
    for (const t of [0.4, 1.1, 1.8, 2.5]) fairyLight(P, 3 + Math.round(t * 2), point(t * 1.0));
    tuft(P, 5, foot);
    P.px(9, foot, C.leafLight);
  });
}
const ROSE_ARCH_PROFILE_GLOWS: Glow[] = [0.4, 1.8].map((t) => ({ x: 5 + Math.round(t * 2), y: 56 - Math.round(14 - 14 * Math.cos(t) + 19 + 14 * Math.sin(t)), r: 9, tint: '255, 220, 150' }));

function bookBox(): Sprite {
  const TEAL: Three = ['#a6dfd3', '#62b3a4', '#468f83'];
  return sprite(12, 26, (P) => {
    // The post, its brace, flowers at its foot.
    woodPost(P, 5, 15, 2, 10);
    P.px(4, 15, C.woodDark);
    P.px(7, 15, C.woodDark);
    P.rect(3, 25, 6, 1, C.woodDark);
    P.rect(3, 25, 2, 1, C.wood);
    tuft(P, 3, 25);
    tuft(P, 8, 25);
    bloom(P, 2, 23, PINK);
    bloom(P, 9, 22, YELLOW, '#e0475b');
    P.px(2, 24, C.leaf);
    P.px(9, 24, C.leafDark);
    P.px(9, 23, C.leaf);
    // The box, its glass door, the books on two shelves.
    P.rect(1, 4, 10, 11, TEAL[1]);
    P.rect(1, 4, 1, 11, TEAL[0]);
    P.rect(9, 4, 2, 11, TEAL[2]);
    P.rect(1, 14, 10, 1, TEAL[2]);
    P.rect(2, 5, 7, 9, '#ffffff');
    P.rect(8, 5, 1, 9, '#d8d2c8');
    P.rect(3, 6, 5, 7, '#fff6e0');
    const spines = ['#e0475b', '#ffd84a', '#6a98cc', '#ab8fd8', '#7cc456', '#ff8fb8', '#f5a04a'];
    for (let i = 0; i < 5; i++) {
      const top1 = 6 + (i % 2);
      const top2 = 10 + ((i + 1) % 2);
      P.rect(3 + i, top1, 1, 9 - top1, spines[i]);
      P.px(3 + i, top1, '#ffffff');
      P.rect(3 + i, top2, 1, 13 - top2, spines[(i + 3) % spines.length]);
      P.px(3 + i, top2, i % 2 ? '#ffffff' : '#fff1a0');
    }
    P.px(7, 7, '#fff6e0');
    P.px(7, 6, '#fff6e0');
    P.px(6, 7, '#c94a4a');
    P.rect(3, 9, 5, 1, TEAL[2]);
    // Light on the glass.
    P.px(3, 6, '#ffffff');
    P.px(4, 7, '#ffffff');
    P.px(5, 11, '#e8f6ff');
    P.px(8, 9, C.gold);
    // The little roof: rows of tiles, a white heart on its gable.
    for (let y = 0; y < 4; y++) {
      const half = 3 + y;
      P.rect(6 - half, y, 2 * half, 1, ROOF_RED[1]);
      P.px(6 - half, y, ROOF_RED[0]);
      P.rect(6, y, half, 1, ROOF_RED[2]);
      P.px(5 + half, y, ROOF_RED[3]);
    }
    P.rect(0, 4, 12, 1, ROOF_RED[3]);
    P.rect(0, 4, 4, 1, ROOF_RED[2]);
    P.map(4, 0, ['a.a.', 'aaab', '.ab.'], { a: '#ffffff', b: '#f3e4e0' });
  });
}

/** A swan's body facing right, from x 6 and row 20: l lit, b base, d shade. */
const SWAN_BODY = [
  '.l...............', '.ll..............', '..lll............', '..bllllll........', '..bbllllllllbbb..',
  '...bbbbbbbbbbbbb.', '...dbdbdbdbbbbbd.', '....ddddddbbbbdd.', '......dddddddd...',
];

/** A swan on the water facing right, its neck curved; mirrored for the other one. */
function swan(P: Painter, mirror: boolean, frame: number): void {
  const X = (x: number) => (mirror ? 46 - x : x);
  const dot = (x: number, y: number, col: string) => P.px(X(x), y, col);
  // The light comes from the top left for both: the side of a neck facing it is lit, the other in shade.
  const side = (outer: boolean) => (outer !== mirror ? SWAN[0] : SWAN[2]);
  // Its reflection wobbling, the ripples at its tail and breast.
  for (let x = 9; x <= 21; x++) dot(x, 29, (x + frame) % 3 === 0 ? POND[0] : '#d9ecfa');
  for (let x = 10; x <= 20; x += 2) dot(x + (frame % 2), 30, POND[1]);
  const reach = frame % 2;
  dot(7 - reach, 28, POND[0]);
  dot(6 - reach, 29, POND[0]);
  // Its body like a little boat: the tail lifted at the back, the wing folded on top and its feathers, the breast.
  SWAN_BODY.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') dot(6 + i, 20 + j, ch === 'l' ? SWAN[0] : ch === 'b' ? SWAN[1] : SWAN[2]);
  }));
  // The neck: up from the breast, out, and back over to the head, whose beak meets the other's.
  const neck: [number, number, number][] = [[17, 17, 2], [17, 18, 2], [17, 19, 2], [18, 20, 2], [19, 21, 2], [19, 22, 3], [19, 23, 3], [18, 16, 2]];
  for (const [x, y, w] of neck) {
    dot(x, y, side(true));
    for (let k = 1; k < w; k++) dot(x + k, y, k === w - 1 ? side(false) : SWAN[1]);
  }
  dot(19, 15, SWAN[1]);
  dot(19, 14, SWAN[0]);
  dot(20, 14, SWAN[0]);
  dot(20, 15, SWAN[1]);
  dot(21, 15, SWAN[1]);
  dot(21, 14, mirror ? SWAN[1] : SWAN[2]);
  dot(18, 15, side(true));
  dot(20, 14, OUTLINE);
  dot(22, 15, BEAK);
  dot(22, 16, BEAK_DARK);
  dot(21, 16, '#3f3331');
}

function swanLake(frame: number): Sprite {
  const sway = [0, 0, 1, 1][frame % 4];
  return sprite(46, 44, (P) => {
    // A sandy bank, grass on its rim, the water lit on its top left.
    P.ellipse(23, 29, 22, 14, '#c9b48a');
    P.ellipse(23, 28, 22, 13, '#e8d6ab');
    for (let x = 1; x < 46; x++) for (let y = 15; y < 43; y++) if (hash(x, y) < 0.06 && ((x - 23) / 21) ** 2 + ((y - 28) / 12.5) ** 2 <= 1) P.px(x, y, '#f5e7bf');
    P.ellipse(23, 29, 20, 12, POND[3]);
    P.ellipse(23, 28, 20, 11, POND[2]);
    P.ellipse(20, 25, 15, 6, POND[1]);
    P.ellipse(17, 23, 7, 2, '#86c2ec');
    // Glints drifting on the water.
    for (const [x, y, w] of [[8, 22, 4], [30, 21, 3], [12, 35, 5], [31, 34, 4], [22, 38, 3], [27, 25, 2], [6, 28, 2]] as const) {
      const shift = (frame + x) % 4 < 2 ? 0 : 1;
      P.rect(x + shift, y, w, 1, POND[0]);
      if (w > 2) P.px(x + shift + 1, y, '#ffffff');
    }
    for (const [x, y] of [[2, 26], [43, 30], [10, 40], [36, 39], [4, 34], [40, 22], [16, 41], [28, 41]] as const) {
      P.px(x, y, C.grey);
      P.px(x + 1, y, C.greyLight);
      P.px(x, y + 1, C.greyDark);
    }
    // Grass along the back of the bank and its sides.
    for (let x = 4; x < 42; x += 3) {
      const y = 28 - Math.round(12 * Math.sqrt(Math.max(0, 1 - ((x - 23) / 21) ** 2)));
      P.px(x, y, C.leaf);
      P.px(x + 1, y + 1, C.leafDark);
      if (x % 2) P.px(x, y - 1, C.leafLight);
    }
    // Lily pads, one in flower.
    for (const [x, y] of [[8, 31], [37, 33], [15, 37]] as const) lilyPad(P, x, y, POND[2]);
    bloom(P, 37, 32, PINK, '#fff1a0');
    bloom(P, 16, 36, WHITE_BLOOM, '#ffd84a');
    // Reeds and cattails at the back right and the front left, leaning in the breeze.
    for (const [x, y, h] of [[38, 20, 12], [40, 21, 15], [42, 22, 10], [44, 23, 13], [2, 40, 11], [4, 41, 14], [6, 41, 9]] as const) {
      const lean = h > 11 ? sway : 0;
      P.line(x, y, x, y - h + 4, x % 4 === 0 ? C.leafDark : C.leaf);
      P.line(x, y - h + 4, x + lean, y - h, x % 4 === 0 ? C.leafDark : C.leaf);
      P.px(x + 1, y - h + 6, C.leafLight);
      P.px(x - 1, y - 3, C.leafLight);
      if (h > 11) {
        P.rect(x + lean, y - h - 3, 1, 3, '#8a5a3b');
        P.px(x + lean, y - h - 3, '#a87a52');
        P.px(x + lean, y - h - 4, C.leafDark);
      }
    }
    // Two swans whose necks draw a heart, and a little heart floating over them.
    swan(P, false, frame);
    swan(P, true, frame);
    const hy = 9 - [0, 1, 1, 0][frame % 4];
    P.map(21, hy, ['.a.b.', 'aaabb', '.abb.', '..b..'], { a: '#ff9cc0', b: '#e8789e' });
    P.px(21, hy + 1, '#ffd0e0');
  });
}

// -----------------------------------------------
// LEVELS 46 AND 47
// -----------------------------------------------

/** A five-pointed star of five by five pixels, lit on its left, its heart brighter. */
const STAR_ROWS = ['..l..', '.lba.', 'llbad', '.lad.', '.l.d.'];
/** Light, base, shade, and the tint of its light at night. */
const STAR_COLOURS: readonly (readonly [string, string, string, string])[] = [
  ['#fff1a0', '#ffd84a', '#e0ae2a', '255, 220, 120'], ['#ffd6e4', '#ff9cc0', '#e8789e', '255, 170, 210'],
  ['#d4efff', '#8fcdf5', '#5ea6db', '150, 210, 255'], ['#fffbe0', '#fff1a0', '#f2cf5a', '255, 240, 170'],
];
function star(P: Painter, x: number, y: number, i: number): void {
  const [light, base, dark] = STAR_COLOURS[i % STAR_COLOURS.length];
  P.map(x - 2, y, STAR_ROWS, { l: light, a: base, d: dark, b: '#ffffff' });
}

/** The rays of a star twinkling (glaze, no outline): four light points round it. */
function starRays(P: Painter, x: number, y: number): void {
  P.px(x, y - 2, '#ffffff');
  P.px(x, y - 1, SPARKLE);
  P.px(x - 3, y + 2, SPARKLE);
  P.px(x + 3, y + 2, SPARKLE);
  P.px(x - 2, y + 5, '#fff1c0');
  P.px(x + 2, y + 5, '#fff1c0');
}

const STAR_XS = [6, 12, 18, 24];
const starString = (x: number) => 4 + Math.round(5 * Math.sin((Math.PI * (x - 1)) / 27));
const STAR_BULBS = [9, 15, 21];

/** A white pole with a pink ribbon wound round it. */
function ribbonPole(P: Painter, x: number, y: number, h: number): void {
  woodPost(P, x, y, 2, h, WHITE_PAINT);
  for (let k = y + 2; k < y + h - 1; k += 4) {
    P.px(x, k, PINK[0]);
    P.px(x + 1, k + 1, PINK[2]);
  }
}

function starLightsFace(frame: number): Sprite {
  return sprite(30, 30, (P) => {
    ribbonPole(P, 0, 2, 28);
    ribbonPole(P, 28, 2, 28);
    star(P, 1, 0, 0);
    star(P, 29, 0, 0);
    for (let x = 2; x < 28; x++) P.px(x, starString(x), WIRE);
    STAR_BULBS.forEach((x, i) => {
      const on = (i + frame) % 2 === 0;
      P.px(x, starString(x) + 1, on ? '#fff3c4' : '#e8c27a');
    });
    STAR_XS.forEach((x, i) => {
      const top = starString(x) + 1;
      P.px(x, top, WIRE);
      star(P, x, top + 1, i + 1);
    });
    tuft(P, 1, 29);
    tuft(P, 27, 29);
  }, true, 1, (P) => {
    const x = STAR_XS[frame % 4];
    starRays(P, x, starString(x) + 2);
  });
}
const STAR_FACE_GLOWS: Glow[] = STAR_XS.map((x, i) => ({ x: x + 1, y: starString(x) + 5, r: 9, tint: STAR_COLOURS[(i + 1) % 4][3] }));

const STAR_PROFILE_KS = [0.2, 0.45, 0.7, 0.92];

/** Turned a quarter: the back pole high, the front one low, the string and its stars running between them. */
function starLightsProfile(frame: number): Sprite {
  const front = 53;
  const back = front - 28;
  const stringAt = (k: number) => Math.round(back - 24 + k * 28 + 4 * Math.sin(Math.PI * k));
  return sprite(14, 54, (P) => {
    ribbonPole(P, 6, back - 24, 25);
    for (let i = 0; i <= 28; i++) P.px(7, stringAt(i / 28), WIRE);
    for (const [k, i] of [[0.33, 0], [0.58, 1], [0.82, 2]] as const) P.px(8, stringAt(k), (i + frame) % 2 === 0 ? '#fff3c4' : '#e8c27a');
    STAR_PROFILE_KS.forEach((k, i) => star(P, 7, stringAt(k) + 1, i + 1));
    ribbonPole(P, 6, front - 24, 25);
    star(P, 7, back - 26, 0);
    star(P, 7, front - 26, 0);
    tuft(P, 6, front);
  }, true, 1, (P) => {
    starRays(P, 7, stringAt(STAR_PROFILE_KS[frame % 4]) + 1);
  });
}
const STAR_PROFILE_GLOWS: Glow[] = [0.2, 0.7].map((k, i) => ({ x: 8, y: Math.round(25 - 24 + k * 28 + 4 * Math.sin(Math.PI * k)) + 4, r: 9, tint: STAR_COLOURS[(2 * i + 1) % 4][3] }));

function goldenHenStatue(): Sprite {
  return sprite(14, 25, (P) => {
    // A marble plinth with a gold band, a gold plaque with an egg on it.
    plinth(P, 2, 10, 16, GOLD[1]);
    P.rect(4, 19, 5, 3, GOLD[1]);
    P.rect(4, 19, 5, 1, GOLD[0]);
    P.px(4, 20, GOLD[0]);
    P.rect(8, 20, 1, 2, GOLD[2]);
    P.rect(4, 21, 5, 1, GOLD[2]);
    P.px(6, 20, '#ffffff');
    P.px(6, 19, '#fff6e0');
    P.px(1, 24, MOSS);
    P.px(12, 17, MOSS);
    // The hen on her nest: a fan of tail, a round body, her wing in scallops, the head with a ruby comb.
    P.rect(1, 14, 12, 2, GOLD[2]);
    for (let x = 1; x < 13; x += 2) P.px(x, 14, GOLD[1]);
    P.px(0, 15, GOLD[2]);
    P.px(13, 15, GOLD_DEEP);
    for (let i = 0; i < 4; i++) {
      P.line(3 + i, 11, 1 + i, 4 + i, i % 2 ? GOLD[1] : GOLD[0]);
    }
    P.px(1, 3, GOLD[0]);
    P.px(2, 4, '#ffffff');
    ball(P, 6, 11, 5, 3, GOLD);
    P.map(4, 10, ['.aaa.', 'abcbc', '.c.c.'], { a: GOLD[0], b: GOLD[1], c: GOLD[2] });
    P.rect(5, 13, 6, 1, GOLD[2]);
    ball(P, 10, 6, 2, 2, GOLD);
    P.rect(9, 8, 3, 2, GOLD[1]);
    P.px(9, 8, GOLD[0]);
    P.px(11, 9, GOLD[2]);
    P.map(9, 2, ['.a.', 'aba', 'b.b'], { a: '#ff8a96', b: '#e0475b' });
    P.px(12, 8, '#e0475b');
    P.px(12, 9, '#b4353f');
    P.px(13, 6, C.orange);
    P.px(13, 7, C.orangeDark);
    P.px(11, 6, OUTLINE);
    P.px(9, 5, '#ffffff');
    // A golden egg beside her.
    P.ellipse(12, 13, 1, 2, GOLD[1]);
    P.px(11, 12, GOLD[0]);
    P.px(12, 15, GOLD[2]);
    P.px(13, 14, GOLD[2]);
  }, true, 1, (P) => {
    // Its shine, light and thin.
    P.px(3, 1, SPARKLE);
    P.px(2, 1, '#ffe9a0');
    P.px(4, 1, '#ffe9a0');
    P.px(3, 0, '#ffe9a0');
    P.px(3, 2, '#ffe9a0');
    P.px(11, 11, '#ffffff');
    P.px(5, 9, '#ffffff');
  });
}

/** A balloon: round, lit on its top left, a glint, its knot under it. */
const BALLOON_ROWS = ['.lbb.', 'lwbbd', 'lbbbd', 'bbbbd', '.bbd.', '..d..'];
function balloon(P: Painter, cx: number, cy: number, t: Three): void {
  P.map(cx - 2, cy - 2, BALLOON_ROWS, { l: t[0], b: t[1], d: t[2], w: '#ffffff' });
  P.px(cx - 1, cy - 2, t[0]);
}

/** A heart balloon, seven pixels wide; (cx, cy) the middle of its top. */
const HEART_ROWS = ['.lb.bb.', 'lwbbbbd', 'lbbbbbd', '.bbbbd.', '..bbd..', '...d...'];
function heartBalloon(P: Painter, cx: number, cy: number, t: Three): void {
  P.map(cx - 3, cy, HEART_ROWS, { l: t[0], b: t[1], d: t[2], w: '#ffffff' });
}

function balloonBunch(frame: number): Sprite {
  const knot = [7, 24] as const;
  const balloons: [number, number, Three][] = [
    [7, 4, YELLOW], [3, 8, PINK], [11, 7, SKY], [5, 14, MINT], [10, 13, LILAC],
  ];
  const bob = (i: number) => [0, 0, 1, 1][(frame + i) % 4];
  // Which pixels the balloons cover, so a string passes behind the ones in front of it.
  const cover = new Map<string, number>();
  const mark = (x: number, y: number, rx: number, ry: number, owner: number) => {
    for (let dy = -ry - 1; dy <= ry + 1; dy++) for (let dx = -rx - 1; dx <= rx + 1; dx++) cover.set(`${x + dx},${y + dy}`, owner);
  };
  return sprite(14, 30, (P) => {
    balloons.forEach(([x, y, t], i) => {
      balloon(P, x, y + bob(i), t);
      mark(x, y + bob(i), 2, 3, i);
    });
    const hy = 7 + bob(5);
    heartBalloon(P, 7, hy, RED);
    for (let dy = -1; dy <= 6; dy++) for (let dx = -4; dx <= 4; dx++) cover.set(`${7 + dx},${hy + dy}`, 5);
    // The ribbon bow gathering the strings, the stake it is tied to.
    P.px(5, 24, '#ffc0d6');
    P.px(6, 24, '#ff8fb8');
    P.px(8, 24, '#ff8fb8');
    P.px(9, 24, '#e8789e');
    P.px(5, 25, '#ff8fb8');
    P.px(9, 25, '#e8789e');
    P.px(7, 24, '#e8789e');
    woodPost(P, 6, 25, 2, 5);
    P.px(6, 26, '#e8789e');
    P.px(7, 26, '#e8789e');
    P.px(6, 27, '#ff8fb8');
    tuft(P, 3, 29);
    tuft(P, 10, 29);
  }, true, 1, (P) => {
    // The strings, light and thin, from each knot down to the bow.
    const strings: [number, number, number][] = balloons.map(([x, y], i) => [x, y + bob(i) + 4, i]);
    strings.push([7, 7 + bob(5) + 6, 5]);
    for (const [x0, y0, i] of strings) {
      const steps = Math.max(1, knot[1] - y0);
      for (let s = 0; s <= steps; s++) {
        const y = y0 + s;
        const x = Math.round(x0 + ((knot[0] - x0) * s) / steps);
        const owner = cover.get(`${x},${y}`);
        if (owner !== undefined && owner !== i) continue;
        if (y >= knot[1]) continue;
        P.px(x, y, s % 2 ? '#fbf5ea' : '#e6dccb');
      }
    }
  });
}

/** The striped canopy of a parasol, flat side on row `cy`, its scalloped hem under it. */
function canopy(P: Painter, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = -ry; y <= 0; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.45) * (ry + 0.45)))));
    for (let x = -half; x <= half; x++) {
      const stripe = Math.floor((x + rx + 100) / 3) % 2 === 0;
      const lit = x < -half / 2 || (y === -ry + 1 && x < 0);
      const shade = x > half / 2;
      P.px(cx + x, cy + y, stripe ? (lit ? PINK[0] : shade ? PINK[2] : PINK[1]) : lit ? '#ffffff' : shade ? '#ecdcc0' : '#fff6e0');
    }
  }
  for (let x = -rx; x <= rx; x++) {
    const k = (x + rx + 300) % 3;
    if (k === 2) continue;
    P.px(cx + x, cy + 1, Math.floor((x + rx + 100) / 3) % 2 === 0 ? PINK[2] : '#ecdcc0');
  }
}

/** A tub of ice cream in the counter: its scoop rounded on top, lit on the left, sprinkles on some. */
function tub(P: Painter, x: number, y: number, t: Three, sprinkles: boolean): void {
  P.rect(x - 1, y + 1, 4, 1, t[1]);
  P.rect(x, y, 2, 1, t[0]);
  P.px(x - 1, y + 1, t[0]);
  P.px(x + 2, y + 1, t[2]);
  P.px(x + 2, y, t[1]);
  if (sprinkles) {
    P.px(x, y + 1, '#6a98cc');
    P.px(x + 1, y, '#e0475b');
  }
}

const CHOC: Three = ['#a87563', '#7b4a3c', '#5f362c'];
const VANILLA: Three = ['#ffffff', '#fff6e0', '#ecdcc0'];

function iceCreamCartFace(): Sprite {
  return sprite(30, 34, (P) => {
    // The parasol on its striped pole, a cherry on top.
    P.rect(14, 8, 2, 12, '#ffffff');
    P.rect(15, 8, 1, 12, '#d8d2c8');
    for (let y = 9; y < 20; y += 3) {
      P.px(14, y, PINK[1]);
      P.px(15, y + 1, PINK[2]);
    }
    canopy(P, 15, 8, 13, 7);
    P.rect(14, 0, 2, 1, C.gold);
    P.px(15, 0, '#e0475b');
    P.px(14, 0, '#ff8a96');
    // The cart: mint body with a white panel, pink scallops under the counter, a cone painted on it.
    P.rect(4, 17, 22, 10, MINT[1]);
    P.rect(4, 17, 1, 10, MINT[0]);
    P.rect(23, 17, 3, 10, MINT[2]);
    P.rect(6, 19, 15, 4, '#ffffff');
    P.rect(6, 22, 15, 1, '#e3dccd');
    P.rect(20, 19, 1, 4, '#e3dccd');
    for (let x = 4; x < 26; x += 4) {
      P.rect(x, 24, 2, 2, PINK[1]);
      P.px(x, 24, PINK[0]);
      P.px(x + 1, 25, PINK[2]);
    }
    P.rect(4, 23, 22, 1, '#ffffff');
    P.rect(4, 26, 22, 1, MINT[2]);
    P.rect(3, 16, 24, 2, '#ffffff');
    P.rect(3, 17, 24, 1, '#ecdcc0');
    P.rect(25, 16, 2, 1, '#ecdcc0');
    // Tubs in the counter: strawberry, vanilla, chocolate, mint.
    tub(P, 7, 14, PINK, true);
    tub(P, 12, 14, VANILLA, false);
    tub(P, 17, 14, CHOC, true);
    tub(P, 21, 14, MINT, false);
    // The cone painted on the panel, three hearts by it.
    P.disc(9, 20, 1, PINK[1]);
    P.px(8, 19, PINK[0]);
    P.px(10, 21, PINK[2]);
    P.px(9, 18, '#e0475b');
    P.rect(8, 21, 3, 1, '#ecbd78');
    P.px(9, 22, '#c98a3f');
    for (const x of [13, 16]) {
      P.px(x, 20, '#ff8fb8');
      P.px(x + 1, 20, '#ff8fb8');
      P.px(x, 21, '#e8789e');
    }
    // Wheels and handle.
    for (const x of [8, 22]) {
      wheel(P, x, 29, 4, PINK, '#ffffff', '#ffb3cc', 6, '#fff0f5');
      P.px(x, 29, PINK[2]);
      P.px(x - 1, 28, '#ffffff');
    }
    P.line(26, 20, 29, 17, '#ffffff');
    P.line(26, 21, 28, 19, '#d8d2c8');
    P.px(29, 16, PINK[1]);
    P.px(29, 15, PINK[0]);
  });
}

/** From its end: the parasol round over it, the counter and its tubs running back, the wheels edge on. */
function iceCreamCartProfile(): Sprite {
  return sprite(14, 46, (P) => {
    for (const y of [24, 39]) {
      P.ellipse(1, y, 1, 4, PINK[2]);
      P.ellipse(12, y, 1, 4, PINK[2]);
      P.rect(1, y - 3, 1, 3, PINK[0]);
      P.px(12, y - 2, PINK[1]);
    }
    P.rect(2, 14, 10, 24, MINT[1]);
    P.rect(2, 14, 2, 24, MINT[0]);
    P.rect(10, 14, 2, 24, MINT[2]);
    P.rect(3, 15, 8, 20, '#ffffff');
    P.rect(10, 15, 1, 20, '#ecdcc0');
    for (const [y, col, spr] of [[17, PINK, true], [22, VANILLA, false], [27, CHOC, true], [32, MINT, false]] as const) {
      P.rect(4, y, 6, 3, '#d8d2c8');
      P.rect(4, y, 6, 1, '#c9c1b4');
      P.rect(5, y, 4, 2, col[1]);
      P.rect(5, y, 2, 1, col[0]);
      P.px(8, y + 1, col[2]);
      if (spr) {
        P.px(6, y + 1, '#6a98cc');
        P.px(7, y, '#ffd84a');
      }
    }
    P.rect(2, 38, 10, 6, MINT[1]);
    P.rect(2, 38, 1, 6, MINT[0]);
    P.rect(2, 38, 10, 1, '#ffffff');
    for (let x = 2; x < 12; x += 4) {
      P.rect(x, 41, 2, 2, PINK[1]);
      P.px(x, 41, PINK[0]);
    }
    P.rect(2, 43, 10, 1, MINT[2]);
    P.rect(10, 39, 2, 4, MINT[2]);
    P.rect(6, 12, 2, 6, '#ffffff');
    P.px(7, 12, '#d8d2c8');
    canopy(P, 7, 12, 7, 6);
    P.rect(6, 5, 2, 1, C.gold);
    P.px(7, 5, '#e0475b');
    P.px(6, 5, '#ff8a96');
  });
}

// -----------------------------------------------
// LEVELS 48 AND 49
// -----------------------------------------------

/** A paper lantern hanging from a branch, swaying `dx`; its flame bright or soft. */
function hangingLantern(P: Painter, x: number, y: number, [light, base, dark]: Three, dx: number, bright: boolean): void {
  P.px(x, y - 1, WIRE);
  const lx = x + dx;
  if (dx !== 0) P.px(lx, y - 1, WIRE);
  P.rect(lx - 1, y, 3, 1, OUTLINE);
  P.rect(lx - 1, y + 1, 3, 3, base);
  P.px(lx - 2, y + 2, light);
  P.px(lx + 2, y + 2, dark);
  P.px(lx - 1, y + 1, light);
  P.px(lx - 1, y + 2, light);
  P.px(lx, y + 2, bright ? '#fff3c4' : light);
  P.px(lx + 1, y + 3, dark);
  P.px(lx + 1, y + 1, base);
  P.rect(lx - 1, y + 4, 3, 1, OUTLINE);
  P.px(lx, y + 5, dark);
}

const TREE_LANTERNS: readonly [number, number, Three][] = [[3, 17, PINK], [8, 19, YELLOW], [13, 16, LILAC], [11, 9, ORANGE]];

function lanternTree(frame: number): Sprite {
  return sprite(16, 30, (P) => {
    // The trunk, its roots and bark, the two branches that carry the low lanterns.
    P.rect(7, 17, 3, 12, C.bark);
    P.rect(7, 17, 1, 12, '#a87a52');
    P.rect(9, 17, 1, 12, C.barkDark);
    P.px(8, 21, C.barkDark);
    P.px(8, 22, '#a87a52');
    P.px(8, 25, C.barkDark);
    P.rect(5, 28, 2, 1, C.bark);
    P.px(5, 28, '#a87a52');
    P.rect(10, 28, 2, 1, C.barkDark);
    P.line(8, 18, 3, 15, C.bark);
    P.line(9, 18, 13, 14, C.barkDark);
    P.px(4, 16, '#a87a52');
    tuft(P, 4, 29);
    tuft(P, 12, 29);
    // A round crown: dark underneath, clumps lit on the top left, a few blossoms.
    P.disc(8, 9, 7, C.leafDark);
    P.disc(7, 8, 6, C.leaf);
    for (const [x, y, r] of [[4, 6, 2], [9, 4, 2], [5, 11, 2], [11, 9, 2], [7, 8, 2]] as const) {
      P.disc(x, y, r, C.leaf);
      P.px(x - 1, y - 1, C.leafLight);
      P.px(x, y - 1, C.leafPale);
      P.px(x - 2, y, C.leafLight);
      P.px(x + 1, y + 1, C.leafDark);
    }
    for (const [x, y] of [[13, 11], [11, 14], [7, 15], [14, 7], [3, 13], [12, 5]] as const) P.px(x, y, C.leafDark);
    for (const [x, y] of [[6, 3], [3, 9], [10, 7], [13, 9]] as const) P.px(x, y, '#ffd0e0');
    TREE_LANTERNS.forEach(([x, y, t], i) => {
      const dx = [0, 1, 0, -1][(frame + i) % 4];
      hangingLantern(P, x, y, t, i === 3 ? 0 : dx, (frame + i) % 2 === 0);
    });
  });
}
const LANTERN_TREE_GLOWS: Glow[] = TREE_LANTERNS.map(([x, y], i) => ({ x: x + 1, y: y + 3, r: 8, tint: ['255, 170, 210', '255, 220, 120', '210, 180, 255', '255, 190, 120'][i] }));

/** The colour of a flower of the rainbow's band b at a pixel: petals light, base, shade, sometimes a white heart. */
function petal(b: number, x: number, y: number, edge: number): string {
  const n = hash(x, y);
  const t = RAINBOW[b];
  if (n < 0.05) return '#ffffff';
  // The bands are lit towards the light (edge < 0), shaded away from it (edge > 0).
  if (n < 0.3 - edge * 0.2) return t[0];
  if (n > 0.82 - edge * 0.25) return t[2];
  return t[1];
}

/** A white cloud of flowers, centred on cx, its base on row y: puffs lit on top, grey underneath. */
function flowerCloud(P: Painter, cx: number, y: number, w: number): void {
  P.ellipse(cx, y - 2, w, 2, '#cfd6e6');
  P.ellipse(cx, y - 3, w, 2, '#e3e8f2');
  P.ellipse(cx - (w >> 1), y - 4, w >> 1, 2, '#ffffff');
  P.ellipse(cx + (w >> 1), y - 4, w >> 1, 2, '#f4f6fb');
  P.ellipse(cx, y - 5, w >> 1, 2, '#ffffff');
  P.px(cx - 2, y - 6, '#ffffff');
  P.px(cx + (w >> 1) + 1, y - 4, '#e3e8f2');
  P.px(cx + w - 1, y - 2, '#b8c2d8');
  P.px(cx - w + 2, y - 1, C.leaf);
  P.px(cx + w - 2, y - 1, C.leafDark);
  P.px(cx - (w >> 1), y - 5, '#ffffff');
  bloom(P, cx - 2, y - 2, PINK, '#fff1a0');
  P.px(cx + 2, y - 3, '#fff1a0');
}

function flowerRainbowFace(): Sprite {
  const cx = 23;
  const cy = 27;
  return sprite(46, 30, (P) => {
    for (let y = 0; y <= cy; y++) {
      for (let x = 0; x < 46; x++) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < 9.5 || dist > 21.5) continue;
        const b = Math.min(5, Math.floor((21.5 - dist) / 2));
        // Each band rounds like a ribbon: lit on its outer half, shaded on its inner half; brighter to the left.
        const within = ((21.5 - dist) % 2) - 1;
        P.px(x, y, petal(b, x, y, within * 0.8 + ((x - cx) / 22) * 0.6));
      }
    }
    // Little flowers sprinkled over the bands.
    for (let a = 8; a < 180; a += 13) {
      const r = (a * Math.PI) / 180;
      const R = 11 + ((a * 7) % 10);
      const fx = Math.round(cx - R * Math.cos(r));
      const fy = Math.round(cy - R * Math.sin(r));
      P.px(fx, fy, '#ffffff');
      P.px(fx + 1, fy, '#fff6e0');
      P.px(fx, fy - 1, '#ffffff');
    }
    // Leaves along the outer edge.
    for (let a = 10; a < 180; a += 17) {
      const r = (a * Math.PI) / 180;
      const lx = Math.round(cx - 22 * Math.cos(r));
      const ly = Math.round(cy - 22 * Math.sin(r));
      P.px(lx, ly, a % 2 ? C.leaf : C.leafDark);
      P.px(lx + (lx < cx ? -1 : 1), ly, C.leafLight);
    }
    flowerCloud(P, 5, 30, 6);
    flowerCloud(P, 40, 30, 6);
  });
}

/** Turned a quarter: the arch runs away from the viewer, its front foot low, its back foot a tile and more higher. */
function flowerRainbowProfile(): Sprite {
  const foot = 58;
  return sprite(14, 60, (P) => {
    flowerCloud(P, 7, foot - 31, 6);
    // Seen edge-on the six bands stand side by side, red on the outside (left, towards the light).
    const top = foot - 42;
    for (let y = top; y < foot - 2; y++) {
      // The ribbon rounds over at the top of the arch.
      const trim = y - top < 3 ? 3 - (y - top) : 0;
      for (let x = 1 + trim; x < 13 - trim; x++) {
        const within = ((x - 1) % 2) - 0.5;
        P.px(x, y, petal(Math.min(5, (x - 1) >> 1), x, y, within * 0.8 + (y - top < 4 ? -0.6 : 0)));
      }
    }
    for (let y = top + 3; y < foot - 4; y += 5) {
      const x = 2 + ((y * 7) % 9);
      P.px(x, y, '#ffffff');
      P.px(x, y - 1, '#ffffff');
      P.px(x + 1, y, '#fff6e0');
    }
    // Leaves along both edges.
    for (let y = top + 5; y < foot - 4; y += 6) {
      P.px(0, y, C.leaf);
      P.px(0, y - 1, C.leafLight);
      P.px(13, y + 3, C.leafDark);
      P.px(13, y + 2, C.leaf);
    }
    flowerCloud(P, 7, foot + 1, 6);
  });
}

// -----------------------------------------------
// RARE LOOKS (data/styles.ts DECOR_STYLES), found in parcels
// -----------------------------------------------

const pairs = (from: readonly string[], to: readonly string[]): (readonly [string, string])[] => from.map((f, i) => [f, to[i]] as const);
const WHITE_MARBLE = ['#ffffff', '#efe9f2', '#d6cfe0'];

export const LOT4B_STYLE_RECIPES: Record<'goldenFrogs' | 'blackSwans' | 'rainbowBouncy', DecorRecipe> = {
  // Golden frogs on a white marble fountain, gold coins glinting in the water.
  goldenFrogs: {
    swaps: [
      ...pairs(FROG, ['#fff1b0', '#f2c94c', '#d9a339']), [FROG_BELLY, '#fff8dc'],
      ...pairs(GREY, WHITE_MARBLE), [GREY_DEEP, '#b8b0c6'],
    ],
    touch: 'sparkle', touchOn: FROG,
    extra: (put) => {
      for (const [x, y] of [[10, 20], [22, 21], [21, 17], [8, 18]] as const) put(x, y, C.gold);
    },
  },
  // Black swans with red beaks; the lit water glints.
  blackSwans: {
    swaps: [...pairs(SWAN, ['#6e6a80', '#45425a', '#2e2c3c']), ...pairs([BEAK, BEAK_DARK], ['#e0475b', '#b4353f'])],
    touch: 'sparkle', touchOn: [POND[1]],
  },
  // Each part of the castle its own colour of the rainbow, glitter on the cushion.
  rainbowBouncy: {
    swaps: [
      ...pairs(CASTLE_LEFT, RAINBOW[0]), ...pairs(CASTLE_WALL, RAINBOW[1]), ...pairs(CASTLE_BASE, RAINBOW[3]),
      ...pairs(CASTLE_FLOOR, ['#e6f0ff', '#b9d0f7', '#8fb2e8']), ...pairs(CASTLE_RIGHT, RAINBOW[5]),
    ],
    touch: 'sparkle', touchOn: CASTLE_BASE,
  },
};
