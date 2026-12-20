import type { ItemId, ProjectDecorId } from './data/types';
import { C, DOOR, OUTLINE, IRON, IRON_LIGHT, ROOF_RED, SKIN, WATER_MIST, WARM_STONE, eave, sprite, stones, twinkle } from './farmPaint';
import type { DecorAnimation, Painter, PixelMap, Sprite, View } from './farmPaint';
import type { Glow } from './farmArtDecor';

// -----------------------------------------------
// WHAT THE GREAT PROJECTS GIVE (docs/ferme.md 29): Christmas, the school's bell, the fishing pond, the fish
// -----------------------------------------------
// Same recipe as the other decorations: one light from the top left, three or four tones per material.

const PROJECT_DECOR = new Set<string>([
  'candyCane', 'snowman', 'christmasTree', 'sleigh', 'christmasChalet', 'schoolBell',
  'iceLantern', 'igloo', 'iceSwan', 'skatingRink',
  'cottonCandyStand', 'tinCanAlley', 'duckFishing', 'crepeStand', 'stationClock', 'giantEgg', 'easterBasket',
  'chocolateBunny', 'castleTurret', 'banners', 'goldenCup',
] satisfies ProjectDecorId[]);

export function isProjectDecor(id: string): id is ProjectDecorId {
  return PROJECT_DECOR.has(id);
}

/** Seen the same from every side; the sleigh and the three stalls have a profile. */
export const PROJECT_SYMMETRIC: ReadonlySet<ProjectDecorId> = new Set<ProjectDecorId>([
  'candyCane', 'snowman', 'christmasTree', 'christmasChalet', 'schoolBell',
  'iceLantern', 'igloo', 'iceSwan', 'skatingRink',
  'duckFishing', 'stationClock', 'giantEgg', 'easterBasket', 'chocolateBunny', 'castleTurret', 'banners', 'goldenCup',
]);

/** The frames of one lap round the little rink. */
const RINK_FRAMES_COUNT = 16;

const SNOW = { light: '#ffffff', base: '#eef4fb', dark: '#cddced', deep: '#a9c0d8' };
const CANDY = { light: '#ff8a96', base: '#e0475b', dark: '#b4353f' };
const FIR = { light: '#7cc486', base: '#3f8f5a', dark: '#2c6e45', deep: '#1f5436' };

/** The pieces that move, and how (DecorAnimation): projectDecor(id, view, frame) draws each frame. */
export const PROJECT_ANIMATIONS: Partial<Record<ProjectDecorId, DecorAnimation>> = {
  // The cloud of candy floss turns in its bowl.
  cottonCandyStand: { frames: 4, ms: 160 },
  // The ducks bob on the water, each in its own time.
  duckFishing: { frames: 4, ms: 300 },
  // The pennant flaps on the turret.
  castleTurret: { frames: 4, ms: 220 },
  // The banner ripples and sways.
  banners: { frames: 4, ms: 260 },
  // A glint runs over the swan of ice.
  iceSwan: { frames: 4, ms: 450 },
  // Two children skate round the little rink; the garland blinks.
  skatingRink: { frames: RINK_FRAMES_COUNT, ms: 180 },
};

export function projectDecor(id: ProjectDecorId, view: View, frame = 0): Sprite {
  switch (id) {
    case 'candyCane': return candyCane();
    case 'snowman': return snowman();
    case 'christmasTree': return christmasTree();
    case 'sleigh': return view === 'face' ? sleighFace() : sleighProfile();
    case 'christmasChalet': return christmasChalet();
    case 'schoolBell': return schoolBell();
    case 'iceLantern': return iceLantern();
    case 'igloo': return igloo();
    case 'iceSwan': return iceSwan(frame);
    case 'skatingRink': return skatingRink(frame);
    case 'cottonCandyStand': return view === 'face' ? cottonCandyFace(frame) : cottonCandyProfile(frame);
    case 'tinCanAlley': return view === 'face' ? tinCanFace() : tinCanProfile();
    case 'duckFishing': return duckFishing(frame);
    case 'crepeStand': return view === 'face' ? crepeStandFace() : crepeStandProfile();
    case 'stationClock': return stationClock();
    case 'giantEgg': return giantEgg();
    case 'easterBasket': return easterBasket();
    case 'chocolateBunny': return chocolateBunny();
    case 'castleTurret': return castleTurret(frame);
    case 'banners': return banners(frame);
    case 'goldenCup': return goldenCup();
  }
}

export function projectGlows(id: ProjectDecorId): Glow[] {
  if (id === 'christmasTree') return [{ x: 9, y: 4, r: 16 }, { x: 9, y: 18, r: 20 }];
  if (id === 'christmasChalet') return [{ x: 16, y: 24, r: 28 }];
  if (id === 'stationClock') return [{ x: 8, y: 8, r: 11 }];
  if (id === 'castleTurret') return [{ x: 16, y: 32, r: 14 }];
  if (id === 'iceLantern') return [{ x: 6, y: 12, r: 12 }];
  if (id === 'igloo') return [{ x: 16, y: 19, r: 16 }];
  if (id === 'skatingRink') return [{ x: 8, y: 5, r: 12 }, { x: 42, y: 5, r: 12 }];
  return [];
}

/** A small heap of snow at the foot of a piece. */
function snowHeap(P: Painter, x: number, y: number, w: number): void {
  P.rect(x + 1, y, w - 2, 1, SNOW.light);
  P.rect(x, y + 1, w, 2, SNOW.base);
  P.rect(x + w - 3, y + 1, 3, 2, SNOW.dark);
}

function candyCane(): Sprite {
  return sprite(11, 25, (P) => {
    // The crook, then the stick: red and white bands leaning the same way all along.
    const band = (i: number) => (Math.floor(i / 3) % 2 === 0 ? CANDY : { light: '#ffffff', base: '#fff3f0', dark: '#e2d2d4' });
    const crook: [number, number][] = [[8, 6], [8, 5], [8, 4], [7, 2], [6, 1], [5, 1], [4, 1], [3, 2], [2, 4], [2, 5]];
    crook.forEach(([x, y], i) => {
      const t = band(i + 1);
      P.rect(x - 1, y - 1, 3, 2, t.base);
      P.px(x - 1, y - 1, t.light);
      P.px(x + 1, y, t.dark);
    });
    for (let y = 6; y < 23; y++) {
      const t = band(y + 2);
      P.px(1, y, t.light);
      P.px(2, y, t.base);
      P.px(3, y, t.dark);
    }
    // A green ribbon.
    P.rect(0, 12, 5, 2, FIR.base);
    P.px(1, 12, FIR.light);
    P.px(5, 11, FIR.light);
    P.px(6, 10, FIR.base);
    P.px(5, 14, FIR.dark);
    P.px(6, 15, FIR.dark);
    snowHeap(P, 0, 22, 8);
  });
}

function snowman(): Sprite {
  return sprite(15, 26, (P) => {
    const ball = (cx: number, cy: number, r: number) => {
      P.disc(cx, cy, r, SNOW.dark);
      P.disc(cx - 1, cy - 1, r - 1, SNOW.base);
      P.disc(cx - 1, cy - 2, Math.max(1, r - 3), SNOW.light);
    };
    ball(7, 20, 5);
    ball(7, 11, 4);
    // Hat, its band.
    P.rect(4, 1, 7, 5, '#5d4a5c');
    P.rect(4, 1, 2, 5, '#7c687a');
    P.rect(4, 4, 7, 1, CANDY.base);
    P.rect(2, 6, 11, 1, '#463646');
    // Face: coal eyes, a carrot nose, a smile, pink cheeks.
    P.rect(5, 9, 1, 2, OUTLINE);
    P.rect(9, 9, 1, 2, OUTLINE);
    P.rect(7, 11, 3, 1, C.orange);
    P.px(10, 11, C.orangeDark);
    P.px(4, 11, '#f7b6c2');
    P.px(6, 13, OUTLINE);
    P.px(7, 13, OUTLINE);
    // Scarf, buttons, two twig arms.
    P.rect(3, 15, 9, 2, CANDY.base);
    P.rect(3, 15, 4, 1, CANDY.light);
    P.rect(9, 17, 2, 4, CANDY.dark);
    P.rect(9, 18, 2, 1, '#ffffff');
    P.px(6, 19, OUTLINE);
    P.px(6, 22, OUTLINE);
    P.line(2, 18, 0, 14, C.bark);
    P.line(12, 18, 14, 14, C.bark);
  });
}

function christmasTree(): Sprite {
  return sprite(17, 38, (P) => {
    // The pot and the trunk.
    P.rect(7, 31, 3, 3, C.bark);
    P.rect(5, 33, 7, 5, CANDY.base);
    P.rect(5, 33, 2, 5, CANDY.light);
    P.rect(10, 34, 2, 4, CANDY.dark);
    P.rect(4, 33, 9, 1, '#ffffff');
    // Three tiers of branches, wider and wider, each with its shade and its snow.
    for (const [top, rows, from] of [[4, 9, 0], [10, 11, 2], [18, 13, 2]] as const) {
      for (let i = 0; i < rows; i++) {
        const half = Math.min(8, from + Math.floor(i * 0.55));
        P.rect(8 - half, top + i, 2 * half + 1, 1, FIR.base);
        P.rect(8 - half, top + i, Math.max(1, Math.floor(half * 0.7)), 1, FIR.light);
        if (half > 1) P.rect(8 + Math.ceil(half * 0.4), top + i, half - Math.ceil(half * 0.4) + 1, 1, FIR.dark);
      }
      const half = Math.min(8, from + Math.floor((rows - 1) * 0.55));
      for (let x = 8 - half; x <= 8 + half; x += 2) P.px(x, top + rows - 1, x < 8 ? SNOW.light : SNOW.dark);
      P.rect(8 - half + 1, top + rows, 2 * half - 1, 1, FIR.deep);
    }
    // Garlands of gold, then the balls.
    for (const [x0, y0, x1, y1] of [[5, 10, 11, 12], [3, 18, 13, 21], [2, 26, 14, 28]] as const) P.line(x0, y0, x1, y1, C.gold);
    for (const [x, y, a, b] of [[7, 8, CANDY.base, CANDY.light], [10, 15, C.blue, C.blueLight], [5, 16, CANDY.base, CANDY.light], [4, 23, '#b58ee0', '#d6b8f5'], [9, 24, CANDY.base, CANDY.light], [13, 24, C.gold, C.goldLight], [6, 29, C.blue, C.blueLight], [12, 30, CANDY.base, CANDY.light]] as const) {
      P.rect(x, y, 2, 2, a);
      P.px(x, y, b);
    }
    // The star.
    P.rect(7, 1, 3, 3, C.gold);
    P.px(8, 0, C.goldLight);
    P.px(6, 2, C.gold);
    P.px(10, 2, C.goldDark);
    P.px(8, 2, '#ffffff');
  });
}

/** A red sleigh on gold runners, its sack of presents behind. */
function sleighFace(): Sprite {
  return sprite(30, 23, (P) => {
    // Presents and the sack.
    P.ellipse(20, 7, 6, 6, '#a8673f');
    P.ellipse(18, 5, 4, 4, '#c98a5c');
    P.rect(17, 0, 5, 2, '#8a5233');
    P.rect(17, 1, 5, 1, C.gold);
    P.rect(8, 5, 6, 6, C.blue);
    P.rect(8, 5, 2, 6, C.blueLight);
    P.rect(10, 5, 2, 6, C.gold);
    P.px(9, 4, C.gold);
    P.px(12, 4, C.gold);
    P.rect(4, 7, 4, 4, FIR.light);
    P.rect(5, 7, 1, 4, '#ffffff');
    // The body: a curl in front, a high back.
    P.rect(3, 10, 24, 7, CANDY.base);
    P.rect(3, 10, 24, 1, CANDY.light);
    P.rect(3, 15, 24, 2, CANDY.dark);
    P.rect(24, 4, 4, 11, CANDY.base);
    P.rect(24, 4, 1, 11, CANDY.light);
    P.rect(27, 5, 1, 11, CANDY.dark);
    P.rect(24, 3, 4, 1, C.gold);
    P.rect(1, 9, 3, 5, CANDY.base);
    P.rect(0, 8, 3, 2, C.gold);
    P.rect(4, 12, 20, 1, C.gold);
    for (let x = 6; x < 23; x += 4) P.px(x, 13, C.goldLight);
    // The runners.
    P.rect(6, 17, 2, 3, C.goldDark);
    P.rect(21, 17, 2, 3, C.goldDark);
    P.rect(3, 20, 25, 2, C.gold);
    P.rect(3, 21, 25, 1, C.goldDark);
    P.px(2, 19, C.gold);
    P.px(1, 18, C.gold);
    P.px(1, 17, C.gold);
  });
}

function sleighProfile(): Sprite {
  return sprite(14, 29, (P) => {
    // Seen from behind: the sack over the back board, the two runners running away.
    P.ellipse(7, 8, 5, 6, '#a8673f');
    P.ellipse(6, 6, 3, 4, '#c98a5c');
    P.rect(5, 0, 4, 3, '#8a5233');
    P.rect(5, 2, 4, 1, C.gold);
    P.rect(1, 11, 12, 12, CANDY.base);
    P.rect(1, 11, 3, 12, CANDY.light);
    P.rect(10, 12, 3, 11, CANDY.dark);
    P.rect(1, 10, 12, 1, C.gold);
    P.rect(1, 20, 12, 1, C.gold);
    P.rect(6, 14, 2, 4, C.gold);
    P.rect(5, 15, 4, 2, C.gold);
    P.px(6, 15, C.goldLight);
    for (const x of [1, 11]) {
      P.rect(x, 23, 2, 5, C.gold);
      P.rect(x + 1, 23, 1, 5, C.goldDark);
    }
  });
}

/** A wooden market stall under a snowy roof: a striped awning, jars and gingerbread on the counter, lights. */
function christmasChalet(): Sprite {
  return sprite(30, 39, (P) => {
    // Walls of warm planks, the open front glowing.
    P.rect(2, 15, 26, 23, C.wood);
    for (let y = 17; y < 38; y += 3) P.rect(2, y, 26, 1, C.woodDark);
    P.rect(2, 15, 1, 23, C.woodLight);
    P.rect(25, 15, 3, 23, '#ad7645');
    P.rect(5, 20, 20, 9, '#8a5233');
    P.rect(6, 20, 18, 9, C.glow);
    P.rect(6, 20, 18, 2, '#e8b54a');
    // On the shelf and the counter: gingerbread hearts, jars, a little fir.
    for (const [x, col] of [[8, CANDY.base], [12, '#a8673f'], [16, CANDY.base], [20, '#a8673f']] as const) {
      P.rect(x, 22, 3, 1, col);
      P.px(x + 1, 23, col);
      P.px(x + 1, 21, C.woodDark);
    }
    P.rect(8, 26, 2, 3, '#b58ee0');
    P.rect(8, 25, 2, 1, '#ffffff');
    P.rect(12, 26, 2, 3, C.orange);
    P.rect(12, 25, 2, 1, '#ffffff');
    P.rect(19, 27, 3, 2, FIR.base);
    P.px(20, 25, FIR.light);
    P.px(20, 26, FIR.base);
    P.rect(3, 29, 24, 2, C.woodLight);
    P.rect(3, 31, 24, 1, C.woodDark);
    // A wreath under the counter.
    P.ellipse(15, 34, 3, 2, FIR.base);
    P.rect(14, 34, 3, 1, C.wood);
    P.px(13, 32, FIR.light);
    P.px(15, 36, CANDY.base);
    P.px(14, 36, CANDY.light);
    // The roof, its thick snow, the lights along the eave.
    for (let i = 0; i < 13; i++) {
      const half = 3 + i;
      P.rect(15 - half, 2 + i, 2 * half, 1, i < 7 ? SNOW.light : SNOW.base);
      P.rect(15 + Math.floor(half / 2), 2 + i, half - Math.floor(half / 2), 1, i < 7 ? SNOW.base : SNOW.dark);
    }
    eave(P, 0, 15, 30, ROOF_RED, '#9a6639');
    for (let x = 1; x < 29; x += 4) P.rect(x, 14, 2, 2, SNOW.light);
    for (let x = 2; x < 29; x += 4) {
      const col = [C.gold, CANDY.base, '#7ad07a', C.blueLight][Math.floor(x / 4) % 4];
      P.px(x, 18, col);
      P.px(x + 1, 18, col);
    }
    // A star on the ridge, two posts of candy.
    P.rect(14, 0, 2, 3, C.gold);
    P.px(13, 1, C.gold);
    P.px(16, 1, C.goldDark);
    for (const x of [2, 26]) for (let y = 19; y < 38; y++) P.rect(x, y, 2, 1, Math.floor(y / 2) % 2 ? CANDY.base : '#ffffff');
    P.rect(0, 37, 30, 1, SNOW.light);
    P.rect(0, 38, 30, 1, SNOW.dark);
  });
}

/** The school's bell under its little roof, on a stone foot. */
function schoolBell(): Sprite {
  return sprite(15, 31, (P) => {
    stones(P, 1, 25, 13, 6, WARM_STONE);
    for (const x of [2, 11]) {
      P.rect(x, 7, 2, 18, C.wood);
      P.rect(x, 7, 1, 18, C.woodLight);
    }
    for (let i = 0; i < 6; i++) {
      P.rect(7 - i - 1, 1 + i, 2 * i + 3, 1, i < 2 ? ROOF_RED[0] : ROOF_RED[1]);
      P.rect(7 + i, 1 + i, 2, 1, ROOF_RED[2]);
    }
    P.rect(0, 7, 15, 1, ROOF_RED[3]);
    P.rect(3, 9, 9, 1, DOOR[3]);
    // The bell: crown, shoulders, wide lip, clapper and rope.
    P.rect(7, 10, 1, 1, IRON);
    P.rect(6, 11, 3, 1, C.gold);
    P.rect(5, 12, 5, 4, C.gold);
    P.rect(5, 12, 1, 4, C.goldLight);
    P.rect(9, 12, 1, 4, C.goldDark);
    P.rect(4, 16, 7, 2, C.gold);
    P.rect(4, 17, 7, 1, C.goldDark);
    P.px(6, 13, '#ffffff');
    P.rect(7, 18, 1, 2, IRON);
    P.rect(7, 20, 1, 4, '#e9d3a5');
    P.px(7, 24, CANDY.base);
  });
}

// -----------------------------------------------
// LEVELS 31 TO 50 (docs/ferme.md 30): the fair's stalls, Candlemas, the station, Easter, the castle, the contest
// -----------------------------------------------

type Three = { light: string; base: string; dark: string };
const PINK3: Three = { light: '#ffd0e4', base: '#ff9ec4', dark: '#e0709e' };
const MINT3: Three = { light: '#d4f5e6', base: '#9fe0c4', dark: '#6cbf9e' };
const SKY3: Three = { light: '#d6ecff', base: '#9cc8ef', dark: '#6f9fd0' };
const LEMON3: Three = { light: '#fff6c0', base: '#ffe07a', dark: '#e8b84a' };
const LILAC3: Three = { light: '#ece0fb', base: '#c9b0f0', dark: '#9f84d0' };
const WHITE3: Three = { light: '#ffffff', base: '#fff6f0', dark: '#e6dccd' };
const BRETON3: Three = { light: '#6a98d4', base: '#3f6fb0', dark: '#2f5590' };
const CHOCO3 = { light: '#b07a5c', base: '#83503c', dark: '#5f362a', deep: '#47271f' };
const ROYAL3: Three = { light: '#8fb0f2', base: '#4f74d6', dark: '#3a58b4' };
const CASTLE_STONE: Three = { light: '#f4f0f7', base: '#dcd4e6', dark: '#b6abc8' };
const IRON_GREEN: Three = { light: '#5e9478', base: '#3d6f58', dark: '#2a5040' };
const WICKER: Three = { light: '#ecc283', base: '#d49f5a', dark: '#a8763c' };

/**
 * A striped awning from (x, y), `rows` tall: stripes of `stripe` pixels in two materials, the last row in shade, then
 * a scalloped edge, one tongue per stripe.
 */
function awning(P: Painter, x: number, y: number, w: number, rows: number, a: Three, b: Three, stripe = 3): void {
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < w; k++) {
      const t = Math.floor(k / stripe) % 2 === 0 ? a : b;
      P.px(x + k, y + i, i === 0 ? t.light : i === rows - 1 ? t.dark : t.base);
    }
  }
  for (let k = 0; k < w; k++) {
    const t = Math.floor(k / stripe) % 2 === 0 ? a : b;
    const edge = k % stripe;
    if (stripe <= 2 || (edge !== 0 && edge !== stripe - 1) || stripe === 3) P.px(x + k, y + rows, edge === 0 && stripe > 3 ? t.dark : t.base);
    if (stripe >= 3 && edge === Math.floor(stripe / 2)) P.px(x + k, y + rows + 1, t.dark);
  }
}

/** A post of `h` pixels, lit on its left. */
function post(P: Painter, x: number, y: number, h: number, t: Three, w = 2): void {
  P.rect(x, y, w, h, t.base);
  P.rect(x, y, 1, h, t.light);
  if (w > 2) P.rect(x + w - 1, y, 1, h, t.dark);
}

/** A wooden post with its grain: lit on its left, a knot now and then, its foot darker. */
function woodPost(P: Painter, x: number, y: number, h: number): void {
  P.rect(x, y, 2, h, C.wood);
  P.rect(x, y, 1, h, C.woodLight);
  P.rect(x + 1, y + h - 3, 1, 3, C.woodDark);
  for (let i = 4; i < h - 4; i += 7) P.px(x + 1, y + i, C.woodDark);
}

/** A post striped like a stick of rock, its stripes leaning. */
function candyPost(P: Painter, x: number, y: number, h: number, a: Three, b: Three): void {
  for (let i = 0; i < h; i++) {
    P.px(x, y + i, (Math.floor(i / 2) % 2 ? b : a).light);
    P.px(x + 1, y + i, (Math.floor((i + 1) / 2) % 2 ? b : a).base);
  }
}

const RED3: Three = { light: '#ff8a96', base: '#e0475b', dark: '#b4353f' };
/** The back wall of the candy floss cart, lilac and white like a sweet wrapper. */
const FLOSS_BACK: Three = { light: '#e6d8f6', base: '#d6c2ee', dark: '#b9a0db' };
const STEEL: Three = { light: '#e3e9f0', base: '#aab6c4', dark: '#7d8a99' };
/** A five-point star, 5 x 5: l lit, y gold, d shade. */
const STAR5 = ['..l..', '.lyy.', 'lyyyd', '.yyd.', '.y.d.'];
const STAR_PAL = { l: C.goldLight, y: C.gold, d: C.goldDark };

/** A fluffy cloud of candy floss on its stick. */
function candyFloss(P: Painter, x: number, y: number, t: Three, stickTo: number): void {
  P.line(x, y + 2, x, stickTo, '#fffaf2');
  P.px(x, stickTo, WHITE3.dark);
  P.ellipse(x, y, 3, 2, t.base);
  P.ellipse(x - 1, y - 1, 2, 1, t.light);
  P.px(x - 2, y - 2, t.light);
  P.px(x - 1, y, '#ffffff');
  P.px(x + 2, y + 1, t.dark);
  P.px(x + 3, y, t.dark);
  P.px(x + 1, y + 2, t.dark);
}

/** The big cloud rising out of the machine's bowl; a swirl of light turns in it, a quarter turn a frame. */
function flossCloud(P: Painter, cx: number, cy: number, frame: number, big: boolean): void {
  const rx = big ? 5 : 3;
  P.ellipse(cx, cy, rx, 3, PINK3.base);
  if (big) {
    P.ellipse(cx - 3, cy - 2, 2, 1, PINK3.base);
    P.ellipse(cx + 3, cy - 2, 2, 1, PINK3.base);
    P.ellipse(cx - 3, cy - 2, 1, 0, PINK3.light);
  }
  P.ellipse(cx - 1, cy - 2, 2, 1, PINK3.light);
  P.px(cx - rx, cy, PINK3.light);
  P.px(cx + rx, cy + 1, PINK3.dark);
  P.px(cx + rx - 1, cy + 2, PINK3.dark);
  P.rect(cx, cy + 3, 3, 1, PINK3.dark);
  const a = (frame * Math.PI) / 2;
  for (let k = 0; k < 3; k++) {
    const t = a + k * 0.7;
    P.px(cx + Math.round(Math.cos(t) * (rx - 2)), cy + Math.round(Math.sin(t) * 1.5), k === 2 ? '#ffffff' : PINK3.light);
  }
  const b = a + Math.PI + 0.6;
  P.px(cx + Math.round(Math.cos(b) * (rx - 2)), cy + Math.round(Math.sin(b) * 1.5), PINK3.dark);
}

/** The fair's candy floss cart: a pink and white awning, the steel bowl spinning a cloud, sticks ready on the side. */
function cottonCandyFace(frame: number): Sprite {
  return sprite(30, 31, (P) => {
    // The back wall in the awning's shade, striped like a sweet wrapper.
    P.rect(4, 8, 22, 9, FLOSS_BACK.base);
    for (let x = 6; x < 26; x += 4) P.rect(x, 9, 2, 8, FLOSS_BACK.light);
    P.rect(4, 8, 22, 2, FLOSS_BACK.dark);
    candyPost(P, 2, 8, 20, PINK3, WHITE3);
    candyPost(P, 26, 8, 20, PINK3, WHITE3);
    awning(P, 0, 1, 30, 6, PINK3, WHITE3);
    P.rect(1, 0, 28, 1, PINK3.dark);
    P.rect(2, 1, 8, 1, '#ffe3ef');
    // The steel machine: the pink cloud spinning up out of its bowl.
    flossCloud(P, 15, 11, frame, true);
    P.ellipse(15, 15, 6, 1, STEEL.dark);
    P.rect(9, 14, 13, 1, STEEL.base);
    P.rect(11, 14, 8, 1, STEEL.light);
    P.rect(10, 14, 2, 1, '#ffffff');
    P.rect(20, 14, 2, 1, STEEL.dark);
    // Two sticks ready to sell, blue and lilac.
    candyFloss(P, 6, 11, SKY3, 16);
    candyFloss(P, 24, 11, LILAC3, 16);
    // The counter: a white top, a pink scalloped trim, mint planks, a cloud-shaped sign.
    P.rect(3, 19, 24, 9, MINT3.base);
    for (let x = 7; x < 24; x += 4) P.rect(x, 21, 1, 6, MINT3.dark);
    P.rect(3, 19, 2, 9, MINT3.light);
    P.rect(24, 19, 3, 9, MINT3.dark);
    P.rect(2, 17, 26, 2, WHITE3.base);
    P.rect(2, 17, 26, 1, WHITE3.light);
    P.rect(22, 18, 6, 1, WHITE3.dark);
    P.rect(3, 19, 24, 1, PINK3.base);
    for (let x = 4; x < 27; x += 3) P.px(x, 20, PINK3.base);
    P.ellipse(15, 24, 5, 2, WHITE3.dark);
    P.ellipse(15, 23, 5, 2, '#ffffff');
    P.ellipse(12, 22, 2, 1, '#ffffff');
    P.ellipse(17, 21, 2, 1, '#ffffff');
    P.disc(15, 22, 1, PINK3.base);
    P.px(14, 21, PINK3.light);
    P.px(16, 23, PINK3.dark);
    P.rect(15, 24, 1, 1, C.woodLight);
    P.rect(3, 27, 24, 1, MINT3.dark);
    // Two wheels with their hubs.
    for (const x of [7, 22]) {
      P.disc(x, 28, 2, IRON);
      P.px(x - 1, 27, IRON_LIGHT);
      P.px(x - 2, 28, IRON_LIGHT);
      P.px(x, 28, C.greyLight);
      P.px(x + 1, 29, '#3f3331');
    }
  }, true, 1, (P) => {
    // Threads of sugar flung off the bowl as it turns.
    const a = (frame * Math.PI) / 2;
    for (const k of [0, Math.PI]) P.px(15 + Math.round(Math.cos(a + k) * 7), 14 + Math.round(Math.sin(a + k)), '#ffe3ef');
  });
}

function cottonCandyProfile(frame: number): Sprite {
  return sprite(14, 31, (P) => {
    P.rect(2, 8, 10, 9, FLOSS_BACK.base);
    for (let x = 4; x < 12; x += 4) P.rect(x, 9, 2, 8, FLOSS_BACK.light);
    P.rect(2, 8, 10, 2, FLOSS_BACK.dark);
    candyPost(P, 1, 8, 20, PINK3, WHITE3);
    candyPost(P, 11, 8, 20, PINK3, WHITE3);
    awning(P, 0, 1, 14, 6, PINK3, WHITE3, 7);
    P.rect(1, 0, 12, 1, PINK3.dark);
    P.ellipse(7, 15, 4, 1, STEEL.dark);
    P.rect(3, 14, 9, 1, STEEL.base);
    P.rect(4, 14, 3, 1, STEEL.light);
    flossCloud(P, 7, 11, frame, false);
    P.rect(1, 19, 12, 9, MINT3.base);
    P.rect(1, 19, 2, 9, MINT3.light);
    P.rect(10, 19, 3, 9, MINT3.dark);
    P.rect(6, 21, 1, 6, MINT3.dark);
    P.rect(0, 17, 14, 2, WHITE3.base);
    P.rect(0, 17, 14, 1, WHITE3.light);
    P.rect(1, 19, 12, 1, PINK3.base);
    for (let x = 2; x < 13; x += 3) P.px(x, 20, PINK3.base);
    P.disc(8, 23, 1, PINK3.base);
    P.px(7, 22, PINK3.light);
    P.rect(1, 27, 12, 1, MINT3.dark);
    P.disc(7, 28, 2, IRON);
    P.px(6, 27, IRON_LIGHT);
    P.px(7, 28, C.greyLight);
  });
}

/** One tin can of the fair's game, w x 4: a bright rim, its colour, a white label. */
function can(P: Painter, x: number, y: number, t: Three, w = 4): void {
  P.rect(x, y, w, 4, t.base);
  P.rect(x, y, 1, 4, t.light);
  P.rect(x + w - 1, y, 1, 4, t.dark);
  P.rect(x, y, w, 1, C.greyLight);
  P.px(x + 1, y, '#ffffff');
  P.px(x + w - 1, y, C.grey);
  P.rect(x + 1, y + 2, w - 2, 1, '#fffaf2');
  P.px(x + w - 2, y + 2, WHITE3.dark);
  if (w > 4) P.px(x + 2, y + 2, t.base);
}

const CAN_TONES: Three[] = [RED3, SKY3, LEMON3, MINT3, LILAC3, { light: '#ffc79a', base: '#f5a04a', dark: '#d07a2a' }];
/** The back board of the tin can alley: a night blue, darker under the awning. */
const NIGHT: Three = { light: '#5079ad', base: '#3d5f8c', dark: '#2b4670' };

/** The booth's front: red and white boards, shaded under the counter and on the right. */
function boothFront(P: Painter, x0: number, w: number): void {
  for (let x = x0; x < x0 + w; x++) {
    const red = Math.floor((x - x0) / 4) % 2 === 0;
    const right = x >= x0 + w - 3;
    P.rect(x, 19, 1, 6, red ? (right ? RED3.dark : RED3.base) : right ? WHITE3.dark : '#fffaf2');
    P.px(x, 19, red ? RED3.dark : WHITE3.dark);
  }
  P.rect(x0, 24, w, 1, RED3.dark);
}

/** The fair's tin can alley: a pyramid of cans on a booth, a basket of cloth balls, a starry back board. */
function tinCanFace(): Sprite {
  return sprite(30, 26, (P) => {
    woodPost(P, 0, 2, 23);
    woodPost(P, 28, 2, 23);
    P.rect(2, 5, 26, 12, NIGHT.base);
    P.rect(2, 14, 26, 3, NIGHT.light);
    P.rect(2, 5, 26, 2, NIGHT.dark);
    for (const [x, y] of [[4, 8], [24, 7], [26, 12], [3, 12]] as const) {
      P.px(x, y, C.goldLight);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) P.px(x + dx, y + dy, C.gold);
    }
    for (const [x, y] of [[8, 8], [21, 11], [7, 13], [20, 6], [12, 7], [23, 14]] as const) P.px(x, y, C.goldLight);
    awning(P, 0, 0, 30, 3, RED3, WHITE3);
    // The cans: three, two, one.
    [[9, 13], [14, 13], [19, 13], [11, 9], [16, 9], [14, 5]].forEach(([x, y], i) => can(P, x - 1, y, CAN_TONES[i % CAN_TONES.length], 5));
    // A can already knocked down, lying on the counter.
    P.rect(23, 14, 4, 3, LILAC3.base);
    P.rect(23, 14, 4, 1, LILAC3.light);
    P.rect(23, 16, 4, 1, LILAC3.dark);
    P.rect(24, 14, 1, 3, '#fffaf2');
    P.rect(27, 14, 1, 3, C.greyLight);
    P.px(27, 15, C.grey);
    // The counter, the booth, a gold star for the winners.
    P.rect(0, 17, 30, 2, C.woodLight);
    P.rect(0, 18, 30, 1, C.wood);
    P.px(5, 17, '#ecc08a');
    boothFront(P, 1, 28);
    P.map(13, 19, STAR5, STAR_PAL);
    // The basket of balls.
    P.rect(2, 14, 6, 3, WICKER.base);
    P.rect(2, 14, 6, 1, WICKER.light);
    for (let x = 3; x < 8; x += 2) P.px(x, 15, WICKER.dark);
    P.px(2, 16, WICKER.dark);
    P.px(7, 16, WICKER.dark);
    for (const [x, y, col, hi] of [[2, 12, '#e0475b', '#ff8a96'], [4, 11, '#5c9fd6', '#a8d6f5'], [6, 12, '#ffd84a', '#fff1a0']] as const) {
      P.rect(x, y, 2, 2, col);
      P.px(x, y, hi);
    }
  });
}

function tinCanProfile(): Sprite {
  return sprite(14, 26, (P) => {
    woodPost(P, 0, 2, 23);
    woodPost(P, 12, 2, 23);
    P.rect(2, 4, 10, 13, NIGHT.base);
    P.rect(2, 14, 10, 3, NIGHT.light);
    P.rect(2, 4, 10, 2, NIGHT.dark);
    P.px(3, 8, C.gold);
    P.px(10, 11, C.goldLight);
    P.px(10, 6, C.gold);
    awning(P, 0, 0, 14, 3, RED3, WHITE3, 7);
    can(P, 5, 13, CAN_TONES[0]);
    can(P, 5, 9, CAN_TONES[1]);
    can(P, 5, 5, CAN_TONES[2]);
    P.rect(0, 17, 14, 2, C.woodLight);
    P.rect(0, 18, 14, 1, C.wood);
    boothFront(P, 1, 12);
  });
}

/** A yellow rubber duck, 6 x 4, facing right (or left): a lit back, a wing, an orange beak. */
const DUCK = ['...ly.', 'l..ykb', 'lyyyy.', '.dwwd.'];
const DUCK_LEFT = DUCK.map((r) => [...r].reverse().join(''));
const DUCK_PAL = { l: '#fff1a0', y: '#ffd84a', w: '#f2b632', d: '#e0a52a', k: OUTLINE, b: C.orange };

/** The fair's duck fishing: a round striped tub of water, yellow ducks bobbing, under a little tent. */
function duckFishing(frame: number): Sprite {
  const ducks = [[5, 21, false], [17, 20, true], [11, 24, false], [20, 24, true]] as const;
  const bob = (i: number) => [0, 0, 1, 1][(frame + i * 3) % 4];
  return sprite(31, 36, (P) => {
    // The tent: red and white segments up to a gold pompom, lit on the left.
    for (let i = 0; i < 10; i++) {
      const half = 1 + Math.round(i * 1.45);
      for (let x = 15 - half; x <= 15 + half; x++) {
        const red = Math.floor((x - 15 + 40) / 4) % 2 === 0;
        const base = red ? RED3.base : '#fffaf2';
        P.px(x, 2 + i, x < 15 - half / 3 ? (red ? RED3.light : '#ffffff') : x > 15 + half / 3 ? (red ? RED3.dark : WHITE3.dark) : base);
      }
    }
    P.disc(15, 1, 1, C.gold);
    P.px(14, 0, C.goldLight);
    P.px(16, 2, C.goldDark);
    // Its scalloped valance, pennants hanging under it.
    for (let x = 1; x < 30; x++) {
      const red = Math.floor((x - 1) / 3) % 2 === 0;
      P.px(x, 12, red ? RED3.base : '#fffaf2');
      if ((x - 1) % 3 === 1) P.px(x, 13, red ? RED3.dark : WHITE3.dark);
    }
    for (let x = 3; x < 28; x += 4) {
      const col = ['#ffd84a', '#5c9fd6', '#7cc456', '#ff9ec4'][(x >> 2) % 4];
      P.rect(x, 14, 3, 1, col);
      P.px(x + 1, 15, col);
    }
    candyPost(P, 2, 14, 12, RED3, WHITE3);
    candyPost(P, 27, 14, 12, RED3, WHITE3);
    // The tub: a striped side lit on the left, a white rim, clear water.
    for (let x = 1; x < 30; x++) {
      const red = Math.floor((x - 1) / 4) % 2 === 0;
      const col = x < 5 ? (red ? RED3.light : '#ffffff') : x > 25 ? (red ? RED3.dark : WHITE3.dark) : red ? RED3.base : '#fffaf2';
      P.rect(x, 26, 1, 7, col);
    }
    P.rect(2, 31, 27, 1, C.gold);
    P.rect(2, 31, 6, 1, C.goldLight);
    P.rect(24, 31, 5, 1, C.goldDark);
    P.ellipse(15, 33, 14, 1, RED3.dark);
    P.ellipse(15, 25, 14, 5, WHITE3.base);
    P.ellipse(14, 24, 13, 4, WHITE3.light);
    P.ellipse(15, 25, 12, 4, C.waterDark);
    P.ellipse(15, 25, 11, 3, C.water);
    P.ellipse(13, 24, 7, 1, '#6aaee0');
    P.rect(9, 23, 6, 1, '#82bfe9');
    ducks.forEach(([x, y, left], i) => P.map(x, y + bob(i), left ? DUCK_LEFT : DUCK, DUCK_PAL));
    // A rod with its hook, leaning on the right pole.
    P.line(28, 27, 21, 14, C.bark);
    P.px(27, 25, C.barkDark);
  }, true, 1, (P) => {
    // The line and its hook, ripples round the ducks.
    P.line(21, 15, 21, 21, '#e8f4fc');
    P.px(21, 22, IRON_LIGHT);
    ducks.forEach(([x, y], i) => {
      const yy = y + 4;
      if (bob(i)) {
        P.px(x - 1, yy, C.waterLight);
        P.px(x + 6, yy, C.waterLight);
      } else {
        P.px(x - 2, yy, WATER_MIST);
        P.px(x + 7, yy, WATER_MIST);
      }
    });
    P.px(6 + frame, 27, '#ffffff');
  });
}

/** Candlemas' stall: a Breton blue and white awning, a griddle with its crepe, a stack folded on a plate, jam. */
function crepeStandFace(): Sprite {
  return sprite(30, 30, (P) => {
    // The back wall in the awning's shade, a garland of little flags along it.
    P.rect(4, 7, 22, 10, '#e9d6b4');
    P.rect(4, 7, 22, 2, '#cdb48c');
    for (let x = 4; x < 26; x += 3) {
      const col = [BRETON3.base, '#ffffff', '#e0475b'][(x / 3) % 3 | 0];
      P.rect(x, 9, 2, 1, col);
      P.px(x, 10, col);
    }
    woodPost(P, 2, 7, 21);
    woodPost(P, 26, 7, 21);
    awning(P, 0, 1, 30, 5, BRETON3, WHITE3, 3);
    P.rect(1, 0, 28, 1, BRETON3.dark);
    // The counter of planks, lit on the left; a white sign with a folded crepe on it.
    P.rect(2, 18, 26, 10, C.wood);
    for (let y = 20; y < 28; y += 3) P.rect(2, y, 26, 1, C.woodDark);
    for (const [x, y] of [[6, 21], [19, 24], [12, 27]] as const) P.px(x, y, C.woodLight);
    P.rect(2, 18, 1, 10, C.woodLight);
    P.rect(25, 18, 3, 10, '#ad7645');
    P.rect(1, 17, 28, 2, C.woodLight);
    P.rect(1, 18, 28, 1, C.wood);
    P.rect(8, 20, 14, 7, BRETON3.base);
    P.rect(9, 21, 12, 5, '#ffffff');
    P.rect(9, 25, 12, 1, WHITE3.dark);
    for (let i = 0; i < 4; i++) P.rect(12 + i, 22 + i, 6 - 2 * i, 1, i % 2 ? '#e8b064' : '#f5cf88');
    P.px(12, 22, '#fff1c8');
    P.px(14, 22, '#c98a40');
    P.px(16, 23, '#c98a40');
    // The griddle on its stand, a crepe cooking, a wooden spreader.
    P.rect(4, 15, 12, 1, '#4a4242');
    P.rect(4, 15, 3, 1, '#6b6060');
    P.px(5, 16, '#2f2a2a');
    P.px(14, 16, '#2f2a2a');
    P.rect(5, 14, 10, 1, '#f5cf88');
    P.rect(6, 13, 8, 1, '#f5cf88');
    P.rect(6, 13, 3, 1, '#fff1c8');
    P.px(9, 14, '#d9963f');
    P.px(12, 13, '#d9963f');
    P.px(13, 14, '#e8b064');
    P.rect(3, 12, 4, 1, C.woodLight);
    P.px(2, 12, C.woodDark);
    // A plate of folded crepes, a jar of jam with its checked lid, a bowl of batter.
    P.rect(16, 15, 8, 1, '#e8eef4');
    P.rect(17, 16, 6, 1, '#b9c8d6');
    for (const [x, y] of [[17, 13], [18, 11], [17, 9]] as const) {
      P.rect(x, y, 5, 2, '#f5cf88');
      P.rect(x, y + 1, 5, 1, '#d9963f');
      P.px(x, y, '#fff1c8');
      P.px(x + 4, y, '#e8b064');
    }
    P.px(19, 8, '#e0475b');
    P.rect(24, 12, 3, 4, '#e0475b');
    P.rect(24, 12, 1, 4, '#ff8a96');
    P.px(26, 15, '#a8283b');
    P.rect(24, 11, 3, 1, '#ffffff');
    P.px(25, 11, '#e0475b');
    P.rect(24, 10, 3, 1, '#e0475b');
    P.px(24, 10, '#ffffff');
    P.px(26, 10, '#ffffff');
  }, true, 1, (P) => {
    // Steam rising off the griddle.
    P.px(9, 11, '#ffffff');
    P.px(10, 10, '#f2f5f8');
    P.px(11, 11, '#ffffff');
  });
}

function crepeStandProfile(): Sprite {
  return sprite(14, 30, (P) => {
    P.rect(3, 7, 8, 10, '#e9d6b4');
    P.rect(3, 7, 8, 2, '#cdb48c');
    woodPost(P, 1, 7, 21);
    woodPost(P, 11, 7, 21);
    awning(P, 0, 1, 14, 5, BRETON3, WHITE3, 7);
    P.rect(1, 0, 12, 1, BRETON3.dark);
    P.rect(1, 18, 12, 10, C.wood);
    for (let y = 20; y < 28; y += 3) P.rect(1, y, 12, 1, C.woodDark);
    P.rect(1, 18, 1, 10, C.woodLight);
    P.rect(10, 18, 3, 10, '#ad7645');
    P.rect(0, 17, 14, 2, C.woodLight);
    P.rect(0, 18, 14, 1, C.wood);
    P.rect(3, 15, 7, 1, '#4a4242');
    P.rect(4, 14, 5, 1, '#f5cf88');
    P.px(4, 14, '#fff1c8');
    P.rect(4, 12, 4, 1, '#f5cf88');
    P.rect(4, 13, 4, 1, '#d9963f');
    P.rect(9, 12, 3, 4, '#e0475b');
    P.rect(9, 12, 1, 4, '#ff8a96');
    P.rect(9, 11, 3, 1, '#ffffff');
    P.px(10, 11, '#e0475b');
  });
}

/** The station's clock: a gold-rimmed face on a fluted green cast-iron post, the station's enamel sign. */
function stationClock(): Sprite {
  return sprite(15, 37, (P) => {
    // A stepped foot.
    P.rect(2, 34, 11, 3, IRON_GREEN.dark);
    P.rect(2, 34, 11, 1, IRON_GREEN.base);
    P.rect(2, 34, 3, 1, IRON_GREEN.light);
    P.rect(3, 32, 9, 2, IRON_GREEN.base);
    P.rect(3, 32, 2, 2, IRON_GREEN.light);
    P.rect(10, 32, 2, 2, IRON_GREEN.dark);
    P.rect(4, 31, 7, 1, C.gold);
    P.px(4, 31, C.goldLight);
    // The fluted post, gold rings.
    post(P, 6, 13, 18, IRON_GREEN, 3);
    P.rect(7, 14, 1, 17, '#4f8268');
    for (const y of [16, 29]) {
      P.rect(5, y, 5, 1, C.gold);
      P.px(5, y, C.goldLight);
      P.px(9, y, C.goldDark);
    }
    // The station's sign: blue enamel, a white border and a white line of letters.
    P.rect(1, 21, 13, 5, '#2f5590');
    P.rect(2, 22, 11, 3, '#3f6fb0');
    P.rect(2, 22, 11, 1, '#6a98d4');
    for (const x of [3, 5, 6, 8, 10, 11]) P.px(x, 23, '#ffffff');
    P.px(1, 21, '#6a98d4');
    // Scrolls holding the clock.
    P.px(4, 14, IRON_GREEN.base);
    P.px(10, 14, IRON_GREEN.dark);
    P.px(3, 13, IRON_GREEN.light);
    P.px(11, 13, IRON_GREEN.dark);
    P.px(3, 12, IRON_GREEN.base);
    P.px(11, 12, IRON_GREEN.dark);
    // The clock: a gold rim lit at the top left, a white face, twelve marks, its hands at ten past ten.
    P.disc(7, 7, 6, C.goldDark);
    P.ellipse(6, 6, 5, 5, C.gold);
    P.px(3, 3, C.goldLight);
    P.px(4, 2, C.goldLight);
    P.px(2, 5, C.goldLight);
    P.disc(7, 7, 5, '#b07d22');
    P.disc(7, 7, 4, '#ffffff');
    P.ellipse(8, 8, 3, 3, '#f3eee6');
    for (const [x, y] of [[7, 3], [11, 7], [7, 11], [3, 7]] as const) P.px(x, y, IRON);
    P.line(7, 7, 5, 6, OUTLINE);
    P.line(7, 7, 8, 4, OUTLINE);
    P.px(7, 7, C.goldDark);
    // The finial.
    P.disc(7, 0, 1, C.gold);
    P.px(6, 0, C.goldLight);
  });
}

/** A giant Easter egg in its straw nest, painted with pastel bands, a zigzag, dots and little flowers. */
function giantEgg(): Sprite {
  return sprite(15, 25, (P) => {
    // The nest at the back.
    P.ellipse(7, 21, 7, 2, C.strawDark);
    // The egg, row by row: narrower above.
    for (let y = 2; y <= 21; y++) {
      const dy = (y - 13) / 10.5;
      const w = (dy < 0 ? 5.3 : 6.4) * Math.sqrt(Math.max(0, 1 - dy * dy));
      const x0 = Math.round(7.5 - w);
      const x1 = Math.round(7.5 + w) - 1;
      if (x1 < x0) continue;
      const band = y >= 11 && y <= 13 ? MINT3 : y === 17 || y === 18 ? LEMON3 : PINK3;
      P.rect(x0, y, x1 - x0 + 1, 1, band.base);
      P.px(x0, y, band.light);
      if (x1 - x0 > 3) P.px(x0 + 1, y, band.light);
      P.px(x1, y, band.dark);
      if (x1 - x0 > 6) P.px(x1 - 1, y, band.dark);
      // Lines of white piping round the bands.
      if (y === 10 || y === 14 || y === 16 || y === 19) P.rect(x0 + 1, y, x1 - x0 - 1, 1, '#ffffff');
    }
    // A zigzag on the lemon band, scallops on the mint one, dots and flowers on the pink.
    for (let x = 2; x < 13; x++) P.px(x, x % 2 ? 17 : 18, '#ffffff');
    for (let x = 3; x < 12; x += 2) P.px(x, 12, '#ffffff');
    for (const [x, y, col] of [[5, 6, LILAC3.base], [9, 5, '#ffffff'], [10, 8, LILAC3.base], [6, 9, SKY3.base], [8, 21, LILAC3.base]] as const) P.px(x, y, col);
    for (const [x, y, col] of [[4, 15, SKY3.base], [8, 15, LILAC3.base], [11, 15, SKY3.base]] as const) {
      P.px(x, y, '#ffffff');
      P.px(x - 1, y, col);
      P.px(x + 1, y, col);
    }
    // The shine.
    P.px(4, 4, '#ffffff');
    P.px(3, 5, '#ffffff');
    P.px(3, 6, '#ffffff');
    P.px(5, 3, PINK3.light);
    // The nest's front, its straws sticking out.
    P.ellipse(7, 22, 7, 1, C.straw);
    P.rect(1, 23, 13, 1, C.strawDark);
    for (const x of [0, 3, 6, 9, 12]) P.px(x, 21, C.strawLight);
    for (const x of [1, 5, 8, 11, 14]) P.px(x, 22, C.strawDark);
    for (const x of [2, 7, 10]) P.px(x, 23, C.straw);
    P.px(0, 20, C.straw);
    P.px(14, 20, C.strawDark);
  });
}

/** A wicker basket of painted eggs on green grass, a twisted handle with a pink bow on it. */
function easterBasket(): Sprite {
  return sprite(15, 18, (P) => {
    // The handle, twisted.
    for (let i = 0; i <= 10; i++) {
      const x = 2 + i;
      const y = 9 - Math.round(7 * Math.sin((Math.PI * i) / 10));
      P.rect(x, y, 1, 2, i % 2 ? WICKER.light : WICKER.dark);
      P.px(x, y, i < 5 ? WICKER.light : WICKER.base);
    }
    // The grass, the eggs on it, each painted.
    P.rect(1, 9, 13, 1, C.leaf);
    for (const [x, y, t, deco] of [[3, 6, SKY3, '#ffffff'], [7, 5, PINK3, '#ffffff'], [11, 6, LEMON3, '#ff9ec4'], [5, 8, MINT3, '#ffffff'], [9, 8, LILAC3, '#fff6c0']] as const) {
      P.ellipse(x, y, 1, 2, t.base);
      P.px(x - 1, y - 1, t.light);
      P.px(x, y - 2, t.light);
      P.px(x + 1, y + 1, t.dark);
      P.px(x, y, deco);
    }
    for (const x of [1, 4, 8, 12, 13]) P.px(x, 8, C.leafLight);
    P.px(6, 7, C.leafLight);
    // The basket: a braided rim, woven rows, its right side in shade.
    P.rect(1, 10, 13, 7, WICKER.base);
    for (let y = 12; y < 17; y++) for (let x = 1 + (y % 2); x < 14; x += 2) P.px(x, y, WICKER.dark);
    for (let y = 12; y < 17; y += 2) P.px(2, y, WICKER.light);
    P.rect(11, 11, 3, 6, WICKER.dark);
    for (let y = 12; y < 17; y += 2) P.px(12, y, WICKER.base);
    for (let x = 0; x < 15; x++) {
      P.px(x, 9, x % 2 ? WICKER.light : WICKER.base);
      P.px(x, 10, x % 2 ? WICKER.base : WICKER.dark);
    }
    P.rect(1, 10, 1, 7, WICKER.light);
    P.rect(2, 16, 11, 1, '#8f6232');
    // The bow and its tails.
    P.rect(4, 0, 3, 2, PINK3.base);
    P.px(4, 0, PINK3.light);
    P.px(5, 0, PINK3.light);
    P.rect(8, 0, 3, 2, PINK3.dark);
    P.px(8, 0, PINK3.base);
    P.px(7, 1, '#e0709e');
    P.px(7, 0, PINK3.base);
    P.px(6, 2, PINK3.base);
    P.px(5, 3, PINK3.dark);
    P.px(8, 2, PINK3.dark);
    P.px(9, 3, PINK3.dark);
  });
}

/** A chocolate bunny sitting on crinkled gold foil, a red bow and a little bell at its neck, icing on its face. */
function chocolateBunny(): Sprite {
  return sprite(13, 24, (P) => {
    // The foil, crinkled.
    P.ellipse(6, 22, 6, 1, C.goldDark);
    P.ellipse(6, 21, 6, 1, C.gold);
    for (const x of [1, 4, 7, 10]) P.px(x, 21, C.goldLight);
    for (const x of [3, 6, 9]) P.px(x, 22, '#b07d22');
    // Ears, a groove down each.
    for (const x of [3, 8]) {
      P.rect(x, 0, 2, 7, CHOCO3.base);
      P.px(x, 0, CHOCO3.light);
      P.rect(x, 1, 1, 5, CHOCO3.light);
      P.rect(x + 1, 1, 1, 4, CHOCO3.dark);
      P.px(x + 1, 6, CHOCO3.dark);
    }
    P.px(9, 0, CHOCO3.dark);
    // Body and head, a paler belly, the shade on the right.
    P.ellipse(6, 16, 5, 5, CHOCO3.base);
    P.ellipse(5, 15, 3, 4, CHOCO3.light);
    P.ellipse(6, 17, 2, 2, '#c08a6a');
    P.rect(9, 14, 2, 6, CHOCO3.dark);
    P.px(10, 13, CHOCO3.dark);
    P.ellipse(6, 9, 4, 3, CHOCO3.base);
    P.ellipse(5, 8, 2, 2, CHOCO3.light);
    P.px(9, 10, CHOCO3.dark);
    P.px(10, 9, CHOCO3.dark);
    P.px(3, 7, '#d6a283');
    // Icing eyes with a dark dot, a pink nose, whiskers, paws.
    for (const x of [4, 8]) {
      P.px(x, 8, '#fffaf2');
      P.px(x, 9, CHOCO3.deep);
    }
    P.px(6, 10, '#ff9ec4');
    P.px(6, 11, CHOCO3.deep);
    P.px(3, 10, '#fffaf2');
    P.px(9, 11, '#fffaf2');
    for (const x of [4, 8]) {
      P.rect(x - 1, 19, 3, 2, CHOCO3.light);
      P.px(x + 1, 20, CHOCO3.dark);
      P.px(x - 1, 19, '#d6a283');
    }
    // Bow, ribbon and bell.
    P.rect(2, 12, 9, 1, '#e0475b');
    P.rect(2, 12, 3, 1, '#ff8a96');
    P.rect(9, 12, 2, 1, '#b4353f');
    P.rect(2, 11, 2, 2, '#e0475b');
    P.px(2, 11, '#ff8a96');
    P.px(4, 12, '#b4353f');
    P.rect(5, 13, 3, 2, C.gold);
    P.px(5, 13, C.goldLight);
    P.px(7, 14, C.goldDark);
    P.px(6, 15, '#b07d22');
  });
}

const ROOF_BLUE_T = ['#8fb0f2', '#4f74d6', '#3a58b4', '#2a4290'] as const;
const MOSS = '#8cb85a';

/** The old castle's turret: a round tower of pale stone, a glowing window, a blue pointed roof, its pink pennant. */
function castleTurret(frame: number): Sprite {
  return sprite(30, 56, (P) => {
    // The pennant, flapping: each column rises and falls a frame after the one before, more towards its tip.
    P.rect(15, 0, 1, 9, IRON);
    P.px(15, 0, C.gold);
    for (let i = 0; i < 8; i++) {
      const dy = Math.round(Math.sin(i * 0.9 - (frame * Math.PI) / 2) * Math.min(1, i / 3));
      const tall = i < 6 ? 3 : 2;
      const x = 16 + i;
      const y = 2 + dy + (i >= 6 ? (i - 5) % 2 : 0);
      for (let k = 0; k < tall; k++) P.px(x, y + k, k === 0 ? (dy > 0 ? PINK3.base : PINK3.light) : dy > 0 ? PINK3.dark : PINK3.base);
      if (i === 7) P.px(x, y + (tall - 1), PINK3.dark);
    }
    // The roof: a cone of blue slates in scalloped rows, a gold ball on its tip.
    for (let i = 0; i < 13; i++) {
      const half = 1 + Math.round(i * 1.08);
      for (let x = 15 - half; x <= 15 + half; x++) {
        const t = x < 15 - half * 0.35 ? ROOF_BLUE_T[0] : x > 15 + half * 0.4 ? ROOF_BLUE_T[2] : ROOF_BLUE_T[1];
        const scallop = i % 3 === 2 && (x + Math.floor(i / 3)) % 3 !== 1;
        P.px(x, 8 + i, scallop ? (x > 15 + half * 0.4 ? ROOF_BLUE_T[3] : ROOF_BLUE_T[2]) : t);
      }
      if (i > 1 && i % 3 === 0) P.px(15 - half + 1, 8 + i, '#c6d8fa');
    }
    P.disc(15, 8, 1, C.gold);
    P.px(14, 7, C.goldLight);
    P.rect(1, 21, 28, 1, ROOF_BLUE_T[3]);
    P.rect(1, 20, 4, 1, ROOF_BLUE_T[0]);
    // The battlements under the roof, on their corbels.
    P.rect(3, 22, 24, 3, CASTLE_STONE.base);
    P.rect(3, 22, 24, 1, CASTLE_STONE.light);
    P.rect(22, 22, 5, 3, CASTLE_STONE.dark);
    for (let x = 3; x < 27; x += 4) {
      P.rect(x, 24, 2, 2, CASTLE_STONE.dark);
      P.px(x + 2, 25, '#9a8fb0');
    }
    // The tower, a cylinder of blocks: lit on the left, some stones paler, moss in the joints.
    for (let y = 26; y < 53; y++) {
      const course = Math.floor(y / 4);
      for (let x = 5; x < 25; x++) {
        const shift = course % 2 ? 3 : 0;
        const joint = y % 4 === 0 || (x + shift) % 6 === 0;
        const stone = Math.floor((x + shift) / 6) * 7 + course * 3;
        const tone = x < 9 ? CASTLE_STONE.light : x > 20 ? CASTLE_STONE.dark : stone % 5 === 0 ? CASTLE_STONE.light : CASTLE_STONE.base;
        P.px(x, y, joint ? (x > 20 ? '#9a8fb0' : CASTLE_STONE.dark) : tone);
      }
    }
    for (const [x, y] of [[6, 48], [7, 48], [9, 52], [20, 44], [21, 44], [10, 36], [18, 52], [19, 52]] as const) P.px(x, y, MOSS);
    // An arrow slit, a window arched and lit with its shutters and pink flowers.
    P.rect(21, 30, 1, 5, '#3f3448');
    P.rect(20, 32, 3, 1, '#3f3448');
    P.rect(12, 30, 7, 9, CASTLE_STONE.dark);
    P.rect(13, 31, 5, 6, C.glow);
    P.rect(13, 30, 5, 1, CASTLE_STONE.dark);
    P.rect(14, 30, 3, 1, C.glow);
    P.rect(15, 30, 1, 7, '#e8b54a');
    P.rect(13, 33, 5, 1, '#e8b54a');
    P.px(13, 31, '#fff3c4');
    for (const x of [10, 19]) {
      P.rect(x, 30, 2, 7, ROOF_BLUE_T[1]);
      P.px(x, 30, ROOF_BLUE_T[0]);
      P.px(x + 1, 33, ROOF_BLUE_T[2]);
    }
    P.rect(11, 37, 9, 2, C.wood);
    P.rect(11, 38, 9, 1, C.woodDark);
    for (const x of [12, 14, 16, 18]) {
      P.px(x, 36, x % 4 ? PINK3.base : '#ffffff');
      P.px(x + 1, 36, C.leaf);
    }
    // Ivy up the right of the tower.
    for (let y = 40; y < 53; y++) {
      const x = 22 + Math.round(Math.sin(y * 0.7));
      P.px(x, y, y % 3 ? C.leaf : C.leafDark);
      if (y % 4 === 0) P.px(x - 1, y, C.leafLight);
    }
    // The door: an arch of stones, oak planks, iron bands and a ring.
    P.rect(11, 43, 8, 10, CASTLE_STONE.light);
    P.rect(12, 42, 6, 1, CASTLE_STONE.light);
    P.rect(12, 44, 6, 9, DOOR[3]);
    P.rect(13, 43, 4, 1, DOOR[3]);
    P.rect(13, 45, 4, 8, DOOR[1]);
    P.rect(13, 45, 1, 8, DOOR[0]);
    P.rect(15, 45, 1, 8, DOOR[2]);
    for (const y of [46, 50]) P.rect(13, y, 4, 1, IRON);
    P.px(16, 48, C.gold);
    P.rect(4, 53, 22, 1, CASTLE_STONE.dark);
    // Grass at its foot.
    for (const [x, y] of [[5, 52], [8, 52], [23, 52], [24, 51], [11, 52]] as const) P.px(x, y, C.leafLight);
  });
}

/** A heraldic banner hanging from a gold crossbar: royal blue, a gold crown, a fleur-de-lys, a fringed swallowtail. */
function banners(frame: number): Sprite {
  return sprite(13, 37, (P) => {
    // The plinth.
    P.rect(2, 33, 9, 4, CASTLE_STONE.base);
    P.rect(2, 33, 9, 1, CASTLE_STONE.light);
    P.rect(2, 34, 2, 3, CASTLE_STONE.light);
    P.rect(9, 34, 2, 3, CASTLE_STONE.dark);
    P.px(5, 35, CASTLE_STONE.dark);
    // The pole, its gold finial, the crossbar with its knobs and cords.
    post(P, 5, 3, 30, { light: C.woodLight, base: C.wood, dark: C.woodDark }, 3);
    P.disc(6, 2, 2, C.gold);
    P.px(5, 1, C.goldLight);
    P.px(7, 3, C.goldDark);
    P.rect(1, 5, 11, 1, C.gold);
    P.rect(1, 5, 3, 1, C.goldLight);
    P.px(0, 5, C.goldDark);
    P.px(12, 5, C.goldDark);
    // The banner, rippling: its folds slide along, its foot sways.
    const sway = [0, 1, 0, -1][frame % 4];
    for (let y = 6; y < 30; y++) {
      const ox = y > 17 ? Math.round(sway * ((y - 17) / 12)) : 0;
      for (let x = 2; x < 11; x++) {
        if (y >= 26 && Math.abs(x - 6) < y - 25) continue;
        const fold = (x + frame + (y >> 3)) % 4;
        const col = x === 2 || x === 10 ? (x === 2 ? C.goldLight : C.goldDark) : fold === 0 ? ROYAL3.light : fold === 2 ? ROYAL3.dark : ROYAL3.base;
        P.px(x + ox, y, col);
      }
    }
    // Its fringe of gold at the tips.
    const ox = Math.round(sway);
    P.px(2 + ox, 30, C.gold);
    P.px(3 + ox, 30, C.goldDark);
    P.px(9 + ox, 30, C.gold);
    P.px(10 + ox, 30, C.goldDark);
    // The crown and the fleur-de-lys, which ride with the cloth.
    P.map(4, 8, ['y.y.y', 'yyryy', 'yyyyy'], { y: C.gold, r: '#e0475b' });
    P.px(4, 8, C.goldLight);
    P.rect(3, 12, 7, 1, C.goldLight);
    P.map(4, 15, ['..y..', '.yly.', 'y.y.y', 'yyyyy', '.y.y.'], { y: C.gold, l: C.goldLight });
    P.rect(3, 22, 7, 1, C.goldLight);
    // Gold cords hanging at the ends of the crossbar.
    P.rect(1, 6, 1, 3, C.goldDark);
    P.px(1, 9, C.gold);
    P.rect(11, 6, 1, 3, C.goldDark);
    P.px(11, 9, C.gold);
  });
}

/** The contest's gold cup on a marble plinth with its plaque, a blue rosette pinned below, a sparkle. */
function goldenCup(): Sprite {
  return sprite(15, 29, (P) => {
    // The plinth: marble with a vein, a moulding, a gold plaque.
    P.rect(2, 19, 11, 9, CASTLE_STONE.base);
    P.rect(2, 19, 2, 9, CASTLE_STONE.light);
    P.rect(11, 19, 2, 9, CASTLE_STONE.dark);
    P.rect(1, 18, 13, 1, CASTLE_STONE.light);
    P.rect(1, 27, 13, 1, CASTLE_STONE.dark);
    P.line(3, 26, 5, 24, '#c9bfd8');
    P.px(10, 20, '#c9bfd8');
    // The rosette and its tails.
    P.rect(5, 24, 2, 3, C.blue);
    P.px(5, 26, C.blueDark);
    P.rect(8, 24, 2, 3, C.blueDark);
    P.px(9, 26, C.blue);
    P.disc(7, 22, 2, C.blue);
    for (const [x, y] of [[5, 22], [7, 20], [9, 22], [7, 24]] as const) P.px(x, y, C.blueLight);
    P.px(8, 23, C.blueDark);
    P.px(7, 22, C.gold);
    P.px(6, 21, C.goldLight);
    // The cup: foot, knotted stem, bowl with its rim, an engraved band and a star; handles.
    P.rect(4, 16, 7, 2, C.gold);
    P.rect(4, 17, 7, 1, C.goldDark);
    P.px(4, 16, C.goldLight);
    P.rect(6, 13, 3, 3, C.gold);
    P.rect(5, 14, 5, 1, C.gold);
    P.px(5, 14, C.goldLight);
    P.px(9, 14, C.goldDark);
    P.px(6, 13, C.goldLight);
    for (let y = 4; y < 13; y++) {
      const half = y < 9 ? 5 : 5 - (y - 8);
      P.rect(7 - half, y, 2 * half + 1, 1, C.gold);
      P.px(7 - half, y, C.goldLight);
      P.px(7 - half + 1, y, C.goldLight);
      P.px(7 + half, y, C.goldDark);
      if (half > 2) P.px(7 + half - 1, y, '#e8b54a');
    }
    P.rect(3, 4, 9, 1, '#b07d22');
    P.rect(4, 3, 7, 1, C.goldLight);
    P.px(3, 3, C.gold);
    P.px(11, 3, C.goldDark);
    P.rect(3, 6, 9, 1, C.goldDark);
    P.rect(3, 6, 2, 1, C.gold);
    P.map(5, 7, STAR5.slice(0, 4), { l: '#ffffff', y: C.goldLight, d: C.goldDark });
    for (const x of [0, 13]) {
      P.rect(x, 5, 2, 1, C.gold);
      P.rect(x + (x ? 1 : 0), 6, 1, 3, x ? C.goldDark : C.goldLight);
      P.rect(x, 9, 2, 1, C.gold);
    }
    P.px(4, 5, '#ffffff');
    P.px(4, 8, '#ffffff');
    P.px(4, 9, '#fff1b0');
    twinkle(P, 12, 1);
  });
}

// -----------------------------------------------
// THE FISHING POND (3 x 3): a bank of grass and stones, clear water, a jetty, a little boat
// -----------------------------------------------

export function fishingPond(): Sprite {
  return sprite(46, 44, (P) => {
    // The bank, an uneven ring of stones, the water in three depths.
    P.ellipse(22, 23, 22, 19, C.leafDark);
    P.ellipse(22, 22, 22, 19, C.leaf);
    P.ellipse(22, 22, 20, 17, WARM_STONE[2]);
    P.ellipse(22, 21, 20, 16, WARM_STONE[1]);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const x = Math.round(22 + Math.cos(a) * 19);
      const y = Math.round(21 + Math.sin(a) * 15.5);
      P.rect(x, y, 2, 1, i % 3 === 0 ? WARM_STONE[2] : WARM_STONE[0]);
    }
    P.ellipse(22, 22, 18, 14, C.waterDark);
    P.ellipse(22, 22, 17, 13, C.water);
    P.ellipse(20, 20, 13, 9, '#6aaee0');
    P.ellipse(18, 18, 7, 4, '#82bfe9');
    // Two shadows of fish.
    for (const [x, y] of [[11, 24], [24, 15]] as const) {
      P.rect(x, y, 5, 2, '#4a86bd');
      P.px(x - 1, y, '#4a86bd');
      P.px(x + 5, y - 1, '#4a86bd');
      P.px(x + 5, y + 2, '#4a86bd');
    }
    // Lily pads.
    for (const [x, y, flower] of [[8, 17, true], [13, 29, false], [33, 13, false]] as const) {
      P.ellipse(x, y, 2, 1, C.leafDark);
      P.rect(x - 1, y - 1, 3, 1, C.leafLight);
      if (flower) {
        P.rect(x - 1, y - 2, 3, 1, '#ff9ec4');
        P.px(x, y - 3, '#ffd0e4');
      }
    }
    // The jetty, from the south bank to the middle.
    for (const [x, y] of [[26, 22], [34, 22], [26, 36], [34, 36]] as const) P.rect(x, y, 2, 6, C.woodDark);
    for (let y = 22; y < 43; y += 2) {
      P.rect(26, y, 10, 1, C.woodLight);
      P.rect(26, y + 1, 10, 1, y % 4 === 0 ? C.wood : '#b57c49');
    }
    P.rect(26, 22, 1, 21, '#ecc08a');
    P.rect(35, 22, 1, 21, C.woodDark);
    // A rod leaning on it, its float; the bucket.
    P.line(33, 27, 17, 12, C.bark);
    P.line(17, 12, 15, 19, '#e8f4fc');
    P.rect(14, 19, 2, 1, CANDY.base);
    P.rect(14, 20, 2, 1, '#ffffff');
    P.rect(30, 31, 5, 5, C.greyDark);
    P.rect(30, 31, 2, 5, C.greyLight);
    P.rect(30, 31, 5, 1, C.water);
    // Reeds.
    for (const [x, y, h] of [[38, 17, 11], [40, 19, 13], [42, 21, 9], [4, 31, 10], [6, 33, 8]] as const) {
      P.line(x, y, x, y - h, C.leafDark);
      P.rect(x, y - h, 1, 3, C.bark);
    }
  }, true, 1, (P) => {
    P.rect(12, 14, 4, 1, C.waterLight);
    P.rect(9, 21, 3, 1, WATER_MIST);
    P.rect(17, 27, 4, 1, C.waterLight);
    P.px(21, 17, '#ffffff');
  });
}

// -----------------------------------------------
// FISH AND THEIR DISHES: icons
// -----------------------------------------------

export type LakeItem = Extract<ItemId, 'perch' | 'trout' | 'crayfish' | 'fishPie' | 'troutGalette' | 'crayfishOmelette'>;

const EYE = '#2c1c20';
const FISH_ROWS = ['.....ff....', '..llgglg..t', '.lksgsgsgtt', 'llgsgsgsgt.', '.bbgsgsggtt', '..bbbbbb..t', '....ff.....'];

export const LAKE_ITEM_MAPS: Record<LakeItem, PixelMap> = {
  perch: { rows: FISH_ROWS, pal: { f: '#e8743c', t: '#e8743c', l: '#d6dc84', g: '#a9b24c', s: '#6c7a30', b: '#f6f0c4', k: EYE } },
  trout: {
    rows: ['.....ff....', '..llllll..t', '.lkgdggdgtt', 'llppppppgt.', '.bbgdggdgtt', '..bbbbbb..t', '....ff.....'],
    pal: { f: '#8fa4b8', t: '#8fa4b8', l: '#dbe8f2', g: '#b3c6d6', p: '#f2a0b4', d: '#6c8298', b: '#ffffff', k: EYE },
  },
  crayfish: {
    rows: ['rr.......rr', 'rhr.k.k.rhr', '.rr.rrr.rr.', '..rrhrrrr..', '...rhrrd...', '.r.drrrd.r.', '...rhrrd...', '.r.drrrd.r.', '....rrd....', '...rdrdr...'],
    pal: { r: '#e0503c', h: '#ff9a7c', d: '#b03428', k: EYE },
  },
  fishPie: {
    rows: ['...aaaaaa..', '.aabbbbbbaa', 'abbcccbbcba', 'abcccccccba', 'abbcccbbcba', 'aaaaaaaaaaa', '.ddddddddd.'],
    pal: { a: '#c98840', b: '#efc07a', c: '#a86a30', d: '#9ab0c4' },
  },
  troutGalette: {
    rows: ['.ggggggg.', 'gbbbbbbbg', 'gbpppqbbg', 'gbpqppplg', 'gblppqpbg', 'gbblpppbg', 'gbbbbbbbg', '.ggggggg.', 'sssssssss', '.ttttttt.'],
    pal: { g: '#8a5a3b', b: '#c08a50', p: '#f59a8c', q: '#ffd0c4', l: '#7cc456', s: '#e8eef4', t: '#b9c8d6' },
  },
  crayfishOmelette: {
    rows: ['...yyyy...', '.yyrhyyry.', 'yylrryyrhy', 'yyyyyyryoo', '.oooooooo.', 'pppppppppp', '.qqqqqqqq.'],
    pal: { y: '#f8d65a', l: '#fff0a8', o: '#e0a83a', r: '#e0503c', h: '#ff9a7c', p: '#e8eef4', q: '#b9c8d6' },
  },
};

/** The golden fish never reaches the barn: it has its icon here. */
export const GOLDEN_FISH_MAP: PixelMap = { rows: FISH_ROWS, pal: { f: '#ffb42e', t: '#ffb42e', l: '#fff3b0', g: '#ffd84a', s: '#f2b632', b: '#fff8d8', k: EYE } };

/** A fish's shadow under the water, for the fishing card. */
export const FISH_SHADOW_ROWS = ['...aaaaa....', '.aaaaaaaaa.a', 'aaaaaaaaaaaa', '.aaaaaaaaa.a', '...aaaaa....'];

/** The fishing float, for the fishing card. */
export function bobberSprite(): Sprite {
  return sprite(7, 10, (P) => {
    P.rect(3, 0, 1, 3, IRON_LIGHT);
    P.rect(1, 3, 5, 3, CANDY.base);
    P.rect(1, 3, 2, 2, CANDY.light);
    P.rect(1, 6, 5, 3, '#ffffff');
    P.rect(4, 6, 2, 3, '#d8dfe8');
  });
}

// -----------------------------------------------
// THE SKATING RINK (docs/ferme.md 31): ice lanterns, an igloo, a swan of ice, the little rink and its skaters
// -----------------------------------------------

const ICE = { light: '#f4fbff', base: '#d6ecfb', dark: '#a9cfee', deep: '#7fb0dc' };

/** A block of ice hollowed round a candle, a cap of snow on top. */
function iceLantern(): Sprite {
  return sprite(11, 18, (P) => {
    snowHeap(P, 0, 15, 11);
    // The block: its lit side on the left, its shaded side, the cold foot.
    P.rect(1, 4, 9, 12, ICE.base);
    P.rect(1, 4, 2, 12, ICE.light);
    P.rect(8, 4, 2, 12, ICE.dark);
    P.rect(1, 15, 9, 1, ICE.deep);
    // The arch cut in its front, the candle glowing inside.
    P.rect(3, 7, 5, 7, '#ffe3a0');
    P.rect(4, 6, 3, 1, '#ffe3a0');
    P.rect(3, 12, 5, 2, C.glow);
    P.rect(5, 10, 1, 3, '#ffffff');
    P.px(5, 9, C.orange);
    P.px(5, 8, C.gold);
    P.px(9, 9, ICE.deep);
    // The cap of snow.
    P.rect(0, 2, 11, 2, SNOW.base);
    P.rect(1, 1, 8, 1, SNOW.light);
    P.rect(8, 3, 3, 1, SNOW.dark);
  }, true, 1, (P) => {
    P.px(1, 5, '#ffffff');
    P.px(2, 7, '#ffffff');
  });
}

/** Half-width of a dome of half-width `rx` and height `ry`, `up` rows above its foot. */
function domeHalf(rx: number, ry: number, up: number): number {
  const t = up / ry;
  return t > 1 ? -1 : Math.round(rx * Math.sqrt(1 - t * t));
}

/** A dome of snow blocks, its little tunnel glowing from inside. */
function igloo(): Sprite {
  const foot = 21;
  return sprite(30, 24, (P) => {
    // The dome, row by row: lit on the left, shaded on the right.
    for (let y = 2; y <= foot; y++) {
      const half = domeHalf(14, 19, foot - y);
      if (half <= 0) continue;
      P.rect(15 - half, y, 2 * half, 1, SNOW.base);
      P.rect(15 - half, y, Math.max(1, Math.round(half * 0.5)), 1, SNOW.light);
      const shade = Math.max(1, Math.round(half * 0.35));
      P.rect(15 + half - shade, y, shade, 1, SNOW.dark);
    }
    // The joints of the blocks: rings, and a seam every few pixels, staggered from one ring to the next.
    [17, 13, 9, 5].forEach((y, ring) => {
      const half = domeHalf(14, 19, foot - y);
      P.rect(15 - half + 1, y, 2 * half - 2, 1, SNOW.deep);
      const below = domeHalf(14, 19, foot - y - 3);
      for (let x = 15 - below + 3 + (ring % 2) * 3; x < 15 + below - 1; x += 6) P.rect(x, y + 1, 1, 3, SNOW.dark);
    });
    // The tunnel, then its opening, warm inside.
    for (let y = 12; y <= foot; y++) {
      const half = domeHalf(6, 9, foot - y);
      if (half <= 0) continue;
      P.rect(15 - half, y, 2 * half, 1, SNOW.light);
      P.rect(15 + half - 2, y, 2, 1, SNOW.dark);
    }
    for (let y = 15; y <= foot; y++) {
      const half = domeHalf(4, 6, foot - y);
      if (half <= 0) continue;
      P.rect(15 - half, y, 2 * half, 1, '#e8b54a');
      if (half > 1) P.rect(15 - half + 1, y + 1, 2 * half - 2, 1, C.glow);
    }
    // The snow it sits in.
    P.rect(0, foot, 30, 2, SNOW.base);
    P.rect(0, foot, 9, 1, SNOW.light);
    P.rect(0, foot + 2, 30, 1, SNOW.dark);
  });
}

/** A swan carved in ice on a block of packed snow; a glint runs over it. */
function iceSwan(frame: number): Sprite {
  const glints = [[3, 8], [12, 5], [7, 15], [10, 10]] as const;
  return sprite(16, 24, (P) => {
    // The block of snow.
    P.rect(1, 17, 14, 6, SNOW.base);
    P.rect(1, 17, 14, 1, SNOW.light);
    P.rect(1, 18, 3, 5, SNOW.light);
    P.rect(12, 18, 3, 5, SNOW.dark);
    P.rect(1, 22, 14, 1, SNOW.deep);
    // The body.
    P.ellipse(7, 14, 6, 3, ICE.dark);
    P.ellipse(6, 13, 5, 2, ICE.base);
    P.rect(2, 13, 4, 1, ICE.light);
    // The raised wing, its feathers fanning back.
    P.ellipse(4, 10, 4, 3, ICE.base);
    P.ellipse(3, 9, 3, 2, ICE.light);
    P.line(2, 10, 6, 12, ICE.dark);
    P.line(3, 8, 7, 10, ICE.dark);
    // The long neck, the head bowed forward, its beak.
    for (const [x, y] of [[10, 13], [11, 12], [11, 11], [11, 10], [10, 9], [10, 8], [10, 7], [11, 6]] as const) {
      P.rect(x, y, 2, 1, ICE.base);
      P.px(x, y, ICE.light);
    }
    P.ellipse(12, 4, 2, 1, ICE.base);
    P.px(11, 3, ICE.light);
    P.rect(14, 5, 2, 1, ICE.dark);
    P.px(12, 4, ICE.deep);
  }, true, 1, (P) => {
    const [x, y] = glints[frame % glints.length];
    twinkle(P, x, y);
    P.px(2, 12, '#ffffff');
  });
}

/** A little skater, 7 x 10, facing right: a pompom hat, a scarf flying back, arms out, white skates. */
const SKATER_ROWS = [
  ['...w...', '..bbb..', '..ffe..', '.ssss..', 'hcccccH', '..ccc..', '..ccc..', '..l.l..', '..l.l..', '.kk.kk.'],
  // Pushing: the legs apart.
  ['...w...', '..bbb..', '..ffe..', '.ssss..', 'hcccccH', '..ccc..', '..ccc..', '..l.l..', '.l...l.', 'kk...kk'],
];
const SKATERS = [
  { w: '#ffffff', b: CANDY.base, h: CANDY.base, H: CANDY.base, s: '#ffd84a', c: '#5c9fd6', f: SKIN, e: OUTLINE, l: '#5d4a5c', k: '#fffaf2' },
  { w: '#ffffff', b: '#6cbf9e', h: '#6cbf9e', H: '#6cbf9e', s: '#ff9ec4', c: '#c9b0f0', f: SKIN, e: OUTLINE, l: '#5d4a5c', k: '#fffaf2' },
];
const RINK_FRAMES = RINK_FRAMES_COUNT;

/** A lamppost at the back of the rink, its lantern lit. */
function rinkLamp(P: Painter, x: number): void {
  P.rect(x, 6, 2, 15, IRON);
  P.rect(x, 6, 1, 15, IRON_LIGHT);
  P.rect(x - 2, 20, 6, 1, IRON);
  P.rect(x - 2, 1, 6, 1, IRON);
  P.rect(x - 1, 2, 4, 4, C.glow);
  P.rect(x - 1, 2, 1, 4, '#fff1c0');
  P.rect(x - 2, 6, 6, 1, IRON);
  P.rect(x - 1, 0, 4, 1, SNOW.light);
}

/** The little rink: a bank of snow, the ice, a low wooden barrier in front, two lampposts and a garland; two children skate round. */
function skatingRink(frame: number): Sprite {
  const cx = 24;
  const cy = 30;
  return sprite(48, 50, (P) => {
    // The bank of snow and the ice inside it, lighter where it was swept.
    P.ellipse(cx, cy + 1, 23, 17, SNOW.dark);
    P.ellipse(cx, cy, 23, 17, SNOW.base);
    P.ellipse(cx - 2, cy - 2, 20, 14, SNOW.light);
    P.ellipse(cx, cy, 20, 14, ICE.dark);
    P.ellipse(cx, cy - 1, 19, 13, ICE.base);
    P.ellipse(cx - 4, cy - 4, 12, 7, ICE.light);
    // The marks of the blades, round and round.
    for (let i = 0; i < 40; i += 2) {
      const a = (i / 40) * Math.PI * 2;
      P.px(Math.round(cx + Math.cos(a) * 15), Math.round(cy + 1 + Math.sin(a) * 9), ICE.dark);
    }
    for (let i = 1; i < 30; i += 3) {
      const a = (i / 30) * Math.PI * 2;
      P.px(Math.round(cx + Math.cos(a) * 9), Math.round(cy + Math.sin(a) * 5), ICE.dark);
    }
    rinkLamp(P, 6);
    rinkLamp(P, 40);
    // The skaters, the one at the back first; each faces the way it goes.
    const skaters = SKATERS.map((pal, i) => {
      const a = ((frame / RINK_FRAMES) + i / 2) * Math.PI * 2;
      return { pal, x: Math.round(cx + Math.cos(a) * 14) - 3, y: Math.round(cy + Math.sin(a) * 8), left: Math.sin(a) > 0.05 };
    }).sort((p, q) => p.y - q.y);
    for (const s of skaters) {
      const rows = SKATER_ROWS[(frame >> 1) % 2].map((r) => (s.left ? [...r].reverse().join('') : r));
      P.map(s.x, s.y - 9, rows, s.pal);
    }
    // The low barrier along the front, its posts.
    for (let x = 4; x <= 44; x++) {
      const t = (x - cx) / 21;
      if (Math.abs(t) > 1) continue;
      const y = Math.round(cy + 15 * Math.sqrt(1 - t * t));
      if (y < cy + 5) continue;
      P.rect(x, y - 2, 1, 3, C.wood);
      P.px(x, y - 2, C.woodLight);
      if (x % 6 === 0) P.rect(x, y - 4, 1, 5, C.woodDark);
    }
  }, true, 1, (P) => {
    // The garland between the lampposts, its bulbs blinking in turn.
    const bulbs = [C.gold, CANDY.base, '#7ad07a', C.blueLight];
    for (let x = 9; x <= 39; x++) {
      const y = 4 + Math.round(5 * Math.sin((Math.PI * (x - 9)) / 30));
      P.px(x, y, '#7a6a6a');
      if ((x - 9) % 3 === 1) {
        const i = Math.floor((x - 9) / 3);
        P.px(x, y + 1, (i + frame) % 4 === 0 ? '#ffffff' : bulbs[i % 4]);
      }
    }
    P.rect(cx - 10, cy - 7, 5, 1, '#ffffff');
    P.px(cx + 6, cy + 5, '#ffffff');
  });
}
