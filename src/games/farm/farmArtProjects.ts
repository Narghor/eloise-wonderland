import type { ItemId, ProjectDecorId } from './data/types';
import { C, DOOR, OUTLINE, IRON, IRON_LIGHT, ROOF_RED, WATER_MIST, WARM_STONE, eave, sprite, stones } from './farmPaint';
import type { Painter, PixelMap, Sprite, View } from './farmPaint';
import type { Glow } from './farmArtDecor';

// -----------------------------------------------
// WHAT THE GREAT PROJECTS GIVE (docs/ferme.md 29): Christmas, the school's bell, the fishing pond, the fish
// -----------------------------------------------
// Same recipe as the other decorations: one light from the top left, three or four tones per material.

const PROJECT_DECOR = new Set<string>(['candyCane', 'snowman', 'christmasTree', 'sleigh', 'christmasChalet', 'schoolBell'] satisfies ProjectDecorId[]);

export function isProjectDecor(id: string): id is ProjectDecorId {
  return PROJECT_DECOR.has(id);
}

/** Seen the same from every side; the sleigh alone has a profile. */
export const PROJECT_SYMMETRIC: ReadonlySet<ProjectDecorId> = new Set<ProjectDecorId>(['candyCane', 'snowman', 'christmasTree', 'christmasChalet', 'schoolBell']);

const SNOW = { light: '#ffffff', base: '#eef4fb', dark: '#cddced', deep: '#a9c0d8' };
const CANDY = { light: '#ff8a96', base: '#e0475b', dark: '#b4353f' };
const FIR = { light: '#7cc486', base: '#3f8f5a', dark: '#2c6e45', deep: '#1f5436' };

export function projectDecor(id: ProjectDecorId, view: View): Sprite {
  switch (id) {
    case 'candyCane': return candyCane();
    case 'snowman': return snowman();
    case 'christmasTree': return christmasTree();
    case 'sleigh': return view === 'face' ? sleighFace() : sleighProfile();
    case 'christmasChalet': return christmasChalet();
    case 'schoolBell': return schoolBell();
  }
}

export function projectGlows(id: ProjectDecorId): Glow[] {
  if (id === 'christmasTree') return [{ x: 9, y: 4, r: 16 }, { x: 9, y: 18, r: 20 }];
  if (id === 'christmasChalet') return [{ x: 16, y: 24, r: 28 }];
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
