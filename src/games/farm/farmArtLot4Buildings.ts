import type { Lot4MachineId, Lot4PenId } from './data/types';
import {
  C, DOOR_BLUE, GLINT, IRON, IRON_LIGHT, OUTLINE, ROOF_BLUE, ROOF_CHOCO, ROOF_LAVENDER, ROOF_MUSTARD, ROOF_RED, ROOF_TEAL,
  TIMBER, TIMBER_LIGHT, WARM_STONE, backFence, eave, framedWindow, plankDoor, planks, sideAndFrontFence, sprite, stones,
  tiledGable, twinkle, type Painter, type Sprite, type Tones, type View,
} from './farmPaint';
import { DARK_INSIDE, flowers, grassYard, hay, hollyhock, shingles, trough } from './farmArtAnimals';

// -----------------------------------------------
// LEVELS 31 TO 50 (docs/ferme.md 30): six machines, three pens, the village's little train station
// -----------------------------------------------
// Built from the same kit as the others (farmPaint.ts), one light from the top left. The roofs keep the kit's tones
// (ROOF_TONES), so the building styles repaint them; farmArt.objectSprite caches every drawing.

export function lot4Machine(id: Lot4MachineId, view: View): Sprite {
  switch (id) {
    case 'friery': return friery(view);
    case 'chocolatier': return chocolatier(view);
    case 'lemonade': return lemonade(view);
    case 'patisserie': return patisserie(view);
    case 'perfumery': return perfumery(view);
    case 'toyWorkshop': return toyWorkshop(view);
  }
}

/** Top of each chimney, in sprite pixels (margin included): where the scene lets smoke rise while it works. */
export const LOT4_CHIMNEYS: Partial<Record<Lot4MachineId, Partial<Record<View, { x: number; y: number }>>>> = {
  friery: { face: { x: 25, y: 2 }, profile: { x: 24, y: 4 } },
  chocolatier: { face: { x: 6, y: 0 }, profile: { x: 23, y: 1 } },
  patisserie: { face: { x: 25, y: 0 }, profile: { x: 22, y: 1 } },
  toyWorkshop: { face: { x: 26, y: 2 }, profile: { x: 7, y: 6 } },
};

export function lot4Pen(id: Lot4PenId, view: View): Sprite {
  switch (id) {
    case 'alpacaPen': return alpacaPen(view);
    case 'donkeyStable': return donkeyStable(view);
    case 'peacockAviary': return peacockAviary(view);
  }
}

/** The pens' animals wander in the lower half of the yard, as in most pens: no area of their own. */
export const LOT4_PEN_AREAS: Partial<Record<Lot4PenId, Partial<Record<View, { x0: number; y0: number; x1: number; y1: number }>>>> = {};

// -----------------------------------------------
// TONES
// -----------------------------------------------

const RED = '#e0475b';
const RED_DARK = '#b4353f';
const PINK = '#f27aa8';
const PINK_DARK = '#d4568a';
const PINK_LIGHT = '#ffc0d6';
const FRY = '#f7cf3c';
const FRY_LIGHT = '#fff09a';
const FRY_DARK = '#d9a32a';
const CHOCO = ['#a0644a', '#7b4a3c', '#5a3328'] as const;
const LEMON = ['#fff3a0', '#f7d93c', '#d9b52a'] as const;
const MINT = ['#d8f5e8', '#a8e2cb', '#7cc6aa'] as const;
const LILAC = '#b99be6';
const DOOR_MINT: Tones = ['#c8f0de', '#62b39a', '#468f78', '#336b5a'];
const DOOR_RED: Tones = ['#ffb0a8', '#e0475b', '#b4353f', '#8a2a32'];
const DOOR_CHOCO: Tones = ['#c08a6a', '#8a5a44', '#6b4232', '#4a2c22'];
const IRON_PIPE = [IRON_LIGHT, IRON, '#463836'] as const;
const GLASS = '#e8f4fb';

// -----------------------------------------------
// SHARED PIECES (the machines' own helpers are private to farmArtMachines: the few needed are redrawn here)
// -----------------------------------------------

function brickChimney(P: Painter, x: number, top: number, w: number, h: number): void {
  P.rect(x, top, w, h, C.brick);
  for (let y = top + 4; y < top + h; y += 5) P.rect(x, y, w, 1, C.brickDark);
  P.rect(x, top + 1, 1, h - 1, '#e08a6a');
  P.rect(x - 1, top, w + 2, 2, C.brickDark);
}

function stovepipe(P: Painter, x: number, top: number, h: number, t: readonly [string, string, string], cap: string): void {
  P.rect(x, top, 3, h, t[1]);
  P.rect(x, top, 1, h, t[0]);
  P.rect(x + 2, top, 1, h, t[2]);
  P.rect(x - 1, top, 5, 2, cap);
  P.px(x - 1, top, t[0]);
}

/** A striped awning: three rows of stripes, its scalloped edge one row lower. */
function awning(P: Painter, x: number, y: number, w: number, a: string, b: string): void {
  for (let i = 0; i < w; i += 2) {
    const col = i % 4 === 0 ? a : b;
    P.rect(x + i, y, Math.min(2, w - i), 3, col);
    P.px(x + i + 1, y + 3, col);
  }
}

function signBoard(P: Painter, x: number, y: number, w: number, h: number): void {
  P.rect(x, y, w, h, C.woodDark);
  P.rect(x + 1, y + 1, w - 2, h - 2, '#fff6e4');
  P.rect(x + 1, y + h - 2, w - 2, 1, '#efe0c4');
  P.px(x + 1, y + 1, GLINT);
}

/** A bunting garland: triangles in turn pink, blue, yellow, green. */
function bunting(P: Painter, x0: number, x1: number, y: number): void {
  const flags = [PINK, '#5b9be0', C.gold, C.leafLight];
  P.rect(x0, y, x1 - x0, 1, C.white);
  let k = 0;
  for (let x = x0 + 1; x + 2 < x1; x += 4) {
    const col = flags[k++ % flags.length];
    P.rect(x, y + 1, 3, 1, col);
    P.px(x + 1, y + 2, col);
  }
}

/** A front roof in scalloped tiles like farmPaint.tiledRoof, from x0 instead of the sprite's left edge. */
function roofAt(P: Painter, x0: number, top: number, rows: number, width: number, t: Tones): void {
  const inset = (row: number) => Math.max(0, 6 - Math.floor(row * 0.5));
  for (let i = 0; i < rows; i++) P.rect(x0 + inset(i), top + i, width - 2 * inset(i), 1, i === 0 ? t[0] : t[1]);
  for (let i = 2; i < rows; i += 3) {
    const shift = Math.floor(i / 3) % 2 ? 2 : 0;
    const right = width - inset(i);
    for (let x = inset(i) + shift; x < right; x += 4) P.rect(x0 + x, top + i, Math.min(3, right - x), 1, t[2]);
  }
  for (let i = 0; i < rows; i++) P.rect(x0 + width - inset(i) - 3, top + i, 3, 1, i % 3 === 2 ? t[3] : t[2]);
}

/** A tent roof seen from the front, in stripes of the roof's tones and white, its right end in shade. */
function stripedTent(P: Painter, top: number, rows: number, t: Tones): void {
  const inset = (i: number) => Math.max(0, 7 - Math.floor(i * 0.7));
  for (let i = 0; i < rows; i++) {
    const x0 = inset(i);
    const x1 = 30 - inset(i);
    for (let x = x0; x < x1; x++) {
      const shaded = x >= x1 - 3;
      const red = Math.floor((x + 1) / 3) % 2 === 0;
      P.px(x, top + i, red ? t[shaded ? 2 : i < 2 ? 0 : 1] : shaded ? '#ecdcd8' : C.white);
    }
  }
}

/** The same tent seen from its end: a striped triangle. */
function stripedGable(P: Painter, cx: number, top: number, rows: number, slope: number, t: Tones): void {
  for (let i = 0; i < rows; i++) {
    const half = Math.round(i * slope) + 1;
    for (let x = cx - half - 1; x <= cx + half + 1; x++) {
      const edge = x <= cx - half || x >= cx + half;
      const red = Math.floor((x - cx + 30) / 3) % 2 === 0;
      P.px(x, top + i, edge ? (x > cx ? t[3] : t[0]) : red ? t[i < 2 ? 0 : 1] : C.white);
    }
  }
}

/** A scalloped valance under a roof. */
function valance(P: Painter, x: number, y: number, w: number, col: string, light: string): void {
  P.rect(x, y, w, 2, col);
  P.rect(x, y, w, 1, light);
  for (let i = 0; i < w; i += 3) {
    P.rect(x + i, y + 2, 2, 1, col);
    P.px(x + i, y + 2, light);
  }
}

/** A tall window with a round top. */
function archWindow(P: Painter, x: number, y: number, w: number, h: number, frame: string, glass?: string): void {
  framedWindow(P, x, y, w, h, { frame, glass });
  P.rect(x, y - 2, w, 1, frame);
  P.rect(x + 1, y - 3, w - 2, 1, frame);
  P.rect(x + 1, y - 2, w - 2, 1, glass ?? '#e8b54a');
}

/** A crate of round fruit (w wide): slatted wood, fruit heaped on top. */
function fruitCrate(P: Painter, x: number, y: number, w: number, [light, base, dark]: readonly [string, string, string]): void {
  for (let i = 0; i < w; i += 2) {
    P.rect(x + i, y, 2, 2, base);
    P.px(x + i, y, light);
    if (i + 1 < w) P.px(x + i + 1, y + 1, dark);
  }
  P.rect(x, y + 2, w, 3, C.woodLight);
  P.rect(x, y + 3, w, 1, C.wood);
  P.rect(x, y + 4, w, 1, C.woodDark);
}

// -----------------------------------------------
// FRITERIE: a fun-fair food stand, red and white striped tent, a big cone of fries on top
// -----------------------------------------------

/** A carton cone of fries (9 x 11): golden sticks fanning out of a red and white cone. */
function friesCone(P: Painter, x: number, y: number): void {
  P.map(x, y, [
    '.f.F.f.F.',
    'fF.fFf.fF',
    'FfFfFfFfd',
    'fFfFfFfdf',
    'rrrrrrrrR',
    'rwrrwrrwR',
    '.rwrrwrR.',
    '.rrwrrwR.',
    '..rrrrR..',
    '..rwrwR..',
    '...rrR...',
  ], { f: FRY, F: FRY_LIGHT, d: FRY_DARK, r: RED, R: RED_DARK, w: C.white });
}

/** A fryer behind the counter: a steel basket of fries. */
function fryer(P: Painter, x: number, y: number): void {
  P.rect(x, y + 2, 7, 4, '#c9c3bb');
  P.rect(x, y + 2, 7, 1, '#ece8e2');
  P.rect(x + 6, y + 2, 1, 4, '#9c958d');
  for (let i = 0; i < 6; i += 2) P.px(x + 1 + i, y + 1, FRY);
  P.px(x + 2, y, FRY_LIGHT);
  P.px(x + 4, y, FRY);
  P.rect(x + 7, y + 1, 2, 1, IRON);
}

/** A small chalk menu on a stand, three lines of yellow scribbles. */
function chalkMenu(P: Painter, x: number, y: number): void {
  P.rect(x, y, 6, 5, C.woodDark);
  P.rect(x + 1, y + 1, 4, 3, '#3e4a46');
  P.rect(x + 1, y + 1, 3, 1, FRY_LIGHT);
  P.rect(x + 2, y + 3, 2, 1, C.white);
  P.line(x, y + 5, x - 1, y + 7, C.woodDark);
  P.line(x + 5, y + 5, x + 6, y + 7, C.woodDark);
}

function friery(view: View): Sprite {
  const wall = '#fff1c4';
  const shade = '#f2dfa0';
  return sprite(30, 46, (P) => {
    if (view === 'face') {
      stovepipe(P, 23, 2, 12, IRON_PIPE, '#3a2e2c');
      stripedTent(P, 12, 10, ROOF_RED);
      friesCone(P, 10, 1);
      valance(P, 0, 22, 30, RED, '#ff8a96');
      P.rect(1, 25, 28, 16, wall);
      P.rect(23, 26, 5, 15, shade);
      // The serving hatch: a striped awning, the fryer inside, a counter with a cone ready.
      awning(P, 2, 25, 18, RED, C.white);
      P.rect(3, 29, 16, 6, DARK_INSIDE);
      fryer(P, 5, 30);
      P.rect(14, 31, 4, 1, '#c9c3bb');
      P.rect(2, 35, 18, 2, C.woodLight);
      P.rect(2, 36, 18, 1, C.wood);
      P.map(15, 32, ['FfF', 'rRr', '.r.'], { f: FRY, F: FRY_LIGHT, r: RED, R: C.white });
      plankDoor(P, 22, 29, 6, 12, DOOR_RED);
      chalkMenu(P, 4, 37);
      stones(P, 1, 41, 28, 5, WARM_STONE);
    } else {
      stovepipe(P, 22, 4, 9, IRON_PIPE, '#3a2e2c');
      stripedGable(P, 15, 7, 16, 0.78, ROOF_RED);
      P.map(11, 0, ['.f.F.f.F.', 'fF.fFf.fF', 'FfFfFfFfd', 'rrrrrrrrR', '.rwrrwrR.', '..rrrrR..'], { f: FRY, F: FRY_LIGHT, d: FRY_DARK, r: RED, R: RED_DARK, w: C.white });
      valance(P, 2, 23, 26, RED, '#ff8a96');
      P.rect(4, 26, 22, 15, wall);
      P.rect(20, 27, 5, 14, shade);
      awning(P, 6, 26, 13, RED, C.white);
      P.rect(7, 30, 11, 5, DARK_INSIDE);
      fryer(P, 8, 31);
      P.rect(6, 35, 13, 2, C.woodLight);
      P.rect(6, 36, 13, 1, C.wood);
      stones(P, 4, 41, 22, 5, WARM_STONE);
      // A cone of fries hanging from an iron arm at the corner.
      P.rect(21, 27, 8, 1, IRON);
      P.px(24, 28, IRON);
      P.map(21, 29, ['f.F.f', 'FfFfd', 'rrrrR', '.rwR.', '..R..'], { f: FRY, F: FRY_LIGHT, d: FRY_DARK, r: RED, R: RED_DARK, w: C.white });
    }
  });
}

// -----------------------------------------------
// CHOCOLATERIE: a cocoa-cream shop under a chocolate roof, pink trim, a big chocolate bar for a sign
// -----------------------------------------------

/** A chocolate bar (w x 8), half unwrapped: its squares on the left, the pink foil wrapper on the right. */
function chocolateBar(P: Painter, x: number, y: number, w: number): void {
  const bar = w - 5;
  P.rect(x, y, bar, 8, CHOCO[1]);
  for (let i = 0; i < bar; i += 3) {
    for (let j = 0; j < 8; j += 3) {
      P.rect(x + i, y + j, 2, 2, CHOCO[0]);
      P.px(x + i + 1, y + j + 1, CHOCO[1]);
      P.px(x + i + 2, y + j, CHOCO[2]);
    }
  }
  P.rect(x + bar, y - 1, 5, 10, PINK);
  P.rect(x + bar, y - 1, 1, 10, PINK_LIGHT);
  P.rect(x + bar + 4, y - 1, 1, 10, PINK_DARK);
  P.rect(x + bar + 1, y + 3, 3, 2, C.gold);
  P.px(x + bar + 1, y + 3, C.goldLight);
}

/** Pink icing scallops along an eave. */
function pinkTrim(P: Painter, x: number, y: number, w: number): void {
  P.rect(x, y, w, 1, PINK_LIGHT);
  for (let i = 0; i < w; i += 3) {
    P.rect(x + i, y + 1, 2, 1, PINK);
    P.px(x + i + 1, y + 2, PINK);
  }
}

/** Chocolates in a window: round bonbons, some with a pink or white swirl. */
function bonbons(P: Painter, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const bx = x + i * 3;
    P.rect(bx, y, 2, 2, CHOCO[i % 2 ? 2 : 1]);
    P.px(bx, y, i % 3 === 0 ? PINK_LIGHT : i % 3 === 1 ? C.white : CHOCO[0]);
  }
}

function chocolatier(view: View): Sprite {
  const wall = '#f3dfc8';
  const shade = '#e4cbae';
  const roof = ROOF_CHOCO;
  return sprite(30, 44, (P) => {
    if (view === 'face') {
      brickChimney(P, 4, 0, 4, 16);
      roofAt(P, 0, 6, 13, 30, roof);
      signBoard(P, 9, 7, 14, 11);
      chocolateBar(P, 10, 9, 12);
      P.rect(1, 20, 28, 19, wall);
      P.rect(22, 22, 6, 17, shade);
      P.rect(1, 20, 1, 19, roof[2]);
      eave(P, 0, 19, 30, roof, '#d8bc9c');
      pinkTrim(P, 0, 21, 30);
      // A pink and brown awning over the shop window full of chocolates.
      awning(P, 13, 25, 14, PINK, CHOCO[0]);
      framedWindow(P, 14, 29, 12, 6, { frame: CHOCO[2], glass: '#fbeef0' });
      bonbons(P, 15, 31, 4);
      bonbons(P, 16, 34, 3);
      P.rect(13, 36, 14, 1, C.woodLight);
      P.rect(13, 37, 14, 1, C.wood);
      plankDoor(P, 4, 26, 7, 13, DOOR_CHOCO);
      P.disc(7, 24, 1, PINK);
      stones(P, 1, 39, 28, 5, WARM_STONE);
    } else {
      brickChimney(P, 20, 1, 3, 14);
      tiledGable(P, 14, 5, 17, 0.7, roof, wall);
      P.disc(14, 15, 3, CHOCO[2]);
      P.disc(14, 15, 2, '#fbeef0');
      P.px(13, 14, GLINT);
      P.rect(3, 23, 22, 16, wall);
      P.rect(19, 24, 5, 15, shade);
      eave(P, 2, 22, 24, roof, '#d8bc9c');
      pinkTrim(P, 2, 24, 24);
      plankDoor(P, 5, 28, 6, 11, DOOR_CHOCO);
      framedWindow(P, 14, 29, 6, 5, { frame: CHOCO[2], glass: '#fbeef0' });
      bonbons(P, 15, 31, 2);
      stones(P, 3, 39, 26, 5, WARM_STONE);
      // The chocolate bar sign on an iron arm.
      P.rect(21, 25, 8, 1, IRON);
      P.px(23, 26, IRON);
      P.px(27, 26, IRON);
      chocolateBar(P, 20, 28, 9);
    }
  });
}

// -----------------------------------------------
// LIMONADERIE: a white and yellow kiosk, a mustard roof, a lemon on top, crates of lemons
// -----------------------------------------------

/** A lemon (r radius) seen cut: a yellow rind, pale flesh, segments. */
function lemonSlice(P: Painter, cx: number, cy: number, r: number): void {
  P.disc(cx, cy, r, LEMON[2]);
  P.disc(cx, cy, r - 1, LEMON[1]);
  P.disc(cx, cy, r - 2, '#fffbe0');
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    P.line(cx, cy, Math.round(cx + Math.cos(ang) * (r - 2)), Math.round(cy + Math.sin(ang) * (r - 2)), LEMON[0]);
  }
  P.px(cx, cy, C.white);
}

/** A glass jug of lemonade (5 x 7). */
function jug(P: Painter, x: number, y: number): void {
  P.map(x, y, ['.ggg.', 'gyyyg', 'gylyg.', 'gyyygh', 'gyyyg.', 'gyyyg', '.ggg.'], { g: '#d4e6ef', y: LEMON[1], l: '#fffbe0', h: '#d4e6ef' });
}

function lemonade(view: View): Sprite {
  const wall = '#fffbea';
  const shade = '#f1e8c6';
  const roof = ROOF_MUSTARD;
  return sprite(30, 44, (P) => {
    if (view === 'face') {
      roofAt(P, 0, 9, 11, 30, roof);
      // The lemon sign on the ridge, a leaf on it.
      P.rect(14, 8, 2, 3, C.woodDark);
      lemonSlice(P, 15, 5, 5);
      P.px(19, 1, C.leaf);
      P.px(20, 0, C.leafLight);
      P.rect(1, 20, 28, 19, wall);
      P.rect(22, 22, 6, 17, shade);
      // Yellow and white planks up the walls.
      for (let x = 2; x < 22; x += 4) P.rect(x, 21, 2, 18, '#fff3b8');
      eave(P, 0, 19, 30, roof, '#e6dcae');
      awning(P, 2, 22, 26, LEMON[1], C.white);
      framedWindow(P, 4, 28, 9, 6, { frame: LEMON[2], glass: GLASS });
      jug(P, 6, 28);
      P.px(11, 31, LEMON[1]);
      P.px(11, 30, LEMON[0]);
      P.rect(3, 35, 11, 1, C.woodLight);
      P.rect(3, 36, 11, 1, C.wood);
      plankDoor(P, 18, 27, 6, 12, DOOR_MINT);
      fruitCrate(P, 24, 34, 5, LEMON);
      stones(P, 1, 39, 28, 5, WARM_STONE);
    } else {
      tiledGable(P, 15, 6, 16, 0.75, roof, wall);
      lemonSlice(P, 15, 14, 3);
      P.rect(4, 22, 22, 17, wall);
      P.rect(20, 23, 5, 16, shade);
      for (let x = 5; x < 20; x += 4) P.rect(x, 23, 2, 16, '#fff3b8');
      eave(P, 3, 21, 24, roof, '#e6dcae');
      awning(P, 5, 24, 13, LEMON[1], C.white);
      framedWindow(P, 7, 29, 8, 5, { frame: LEMON[2], glass: GLASS });
      jug(P, 9, 28);
      P.rect(6, 35, 11, 1, C.woodLight);
      P.rect(6, 36, 11, 1, C.wood);
      fruitCrate(P, 19, 34, 6, LEMON);
      stones(P, 4, 39, 22, 5, WARM_STONE);
    }
  });
}

// -----------------------------------------------
// PATISSERIE: a pink shop under a mint roof, a three-tier cake on the ridge, a window of pastries
// -----------------------------------------------

/** A three-tier cake (11 x 11): white and pink layers, a cherry on top. */
function tierCake(P: Painter, x: number, y: number): void {
  P.map(x, y, [
    '.....r.....',
    '....rR.....',
    '...wwwww...',
    '...pppppd..',
    '..wwwwwwwd.',
    '..LwwwwwwD.',
    '..ppppppd..',
    '.wwwwwwwwwd',
    '.LwLwwLwwwD',
    '.ppppppppDd',
    'kkkkkkkkkkk',
  ], { r: RED, R: RED_DARK, w: C.white, L: '#fff6fa', p: '#ffc4d8', d: '#f2a0bc', D: '#e8d8dc', k: '#e8eef4' });
}

/** Pastries on a shelf: a croissant, macarons in pastel colours, an eclair. */
function pastries(P: Painter, x: number, y: number): void {
  P.map(x, y, ['.cCc.', 'cCCCc', 'C...C'], { c: '#e8a54a', C: '#c9813f' });
  const macs = ['#ffc4d8', '#c8f0de', '#fff3a0', '#dccaf2'];
  macs.forEach((col, i) => {
    P.rect(x + 7 + i * 3, y, 2, 1, col);
    P.rect(x + 7 + i * 3, y + 1, 2, 1, '#fff6e4');
    P.rect(x + 7 + i * 3, y + 2, 2, 1, col);
  });
}

function patisserie(view: View): Sprite {
  const wall = '#ffdce6';
  const shade = '#f2c4d2';
  const roof = ROOF_TEAL;
  return sprite(30, 46, (P) => {
    if (view === 'face') {
      brickChimney(P, 23, 0, 4, 16);
      roofAt(P, 0, 9, 13, 30, roof);
      tierCake(P, 9, 2);
      P.rect(1, 23, 28, 18, wall);
      P.rect(22, 25, 6, 16, shade);
      P.rect(1, 23, 1, 18, C.white);
      P.rect(28, 23, 1, 18, '#e8c8d4');
      eave(P, 0, 22, 30, roof, '#e8c0cc');
      awning(P, 1, 25, 28, MINT[2], C.white);
      // The big shop window and its pastries, the mint door, a croissant sign above it.
      framedWindow(P, 3, 30, 13, 7, { frame: C.white, glass: '#fff8f0' });
      pastries(P, 4, 32);
      P.rect(2, 38, 15, 1, MINT[1]);
      plankDoor(P, 20, 29, 6, 12, DOOR_MINT);
      stones(P, 1, 41, 28, 5, WARM_STONE);
    } else {
      brickChimney(P, 19, 1, 3, 14);
      tiledGable(P, 15, 7, 16, 0.75, roof, wall);
      tierCake(P, 10, 0);
      P.rect(4, 24, 22, 17, wall);
      P.rect(20, 25, 5, 16, shade);
      eave(P, 3, 23, 24, roof, '#e8c0cc');
      awning(P, 4, 26, 22, MINT[2], C.white);
      framedWindow(P, 6, 31, 12, 6, { frame: C.white, glass: '#fff8f0' });
      pastries(P, 6, 33);
      stones(P, 4, 41, 22, 5, WARM_STONE);
      // A croissant hanging at the corner.
      P.rect(22, 29, 7, 1, IRON);
      P.px(24, 30, IRON);
      P.map(21, 31, ['.cCc.', 'cCCCc', 'C...C'], { c: '#e8a54a', C: '#c9813f' });
    }
  });
}

// -----------------------------------------------
// PARFUMERIE: a lilac boutique under a ribbed dome, arched windows, a perfume bottle on its sign
// -----------------------------------------------

/** A ribbed dome (2r + 1 wide, h high) standing on row `base`: light ribs left, the right side in shade. */
function dome(P: Painter, cx: number, base: number, r: number, h: number, t: Tones): void {
  for (let y = 0; y < h; y++) {
    const half = Math.round(r * Math.sqrt(1 - Math.pow((h - y) / h, 2)));
    const row = base - h + y;
    P.rect(cx - half, row, 2 * half + 1, 1, y < 2 ? t[0] : t[1]);
    for (let x = cx - half; x <= cx + half; x++) {
      const rib = (x - cx + 40) % 4 === 0;
      if (rib) P.px(x, row, t[2]);
      if (x > cx + half - 3) P.px(x, row, rib ? t[3] : t[2]);
      if (x < cx - half + 2 && y > 1) P.px(x, row, t[0]);
    }
  }
}

/** A perfume bottle (7 x 9): a faceted pink flask, a gold neck, a bulb atomizer on a tube. */
function perfumeBottle(P: Painter, x: number, y: number): void {
  P.map(x, y, [
    '.....bb',
    '..gg.bB',
    '..gGt..',
    '.ppppp.',
    'pPppppd',
    'pPpwppd',
    'pPppppd',
    'ppppppd',
    '.ddddd.',
  ], { b: '#f27aa8', B: '#d4568a', g: C.gold, G: C.goldDark, t: '#c9c3bb', p: '#ffc4dc', P: '#ffe8f2', w: C.white, d: '#e89ab8' });
}

function roses(P: Painter, x: number, y: number, w: number): void {
  P.rect(x, y + 1, w, 3, C.leafDark);
  P.rect(x, y + 1, w, 1, C.leaf);
  for (let i = 1; i < w; i += 3) {
    P.px(x + i, y, PINK);
    P.px(x + i, y + 1, PINK_DARK);
    P.px(x + i - 1, y, PINK_LIGHT);
  }
}

function perfumery(view: View): Sprite {
  const wall = '#efe4fa';
  const shade = '#ddcdf0';
  const trim = '#fffaff';
  const roof = ROOF_LAVENDER;
  return sprite(30, 44, (P) => {
    const front = view === 'face';
    const x0 = front ? 1 : 3;
    const w = front ? 28 : 24;
    const cx = x0 + Math.floor(w / 2);
    // The gold finial: a little bottle stopper on a spike.
    P.rect(cx, 1, 1, 4, C.goldDark);
    P.disc(cx, 2, 1, C.gold);
    P.px(cx - 1, 1, C.goldLight);
    dome(P, cx, 20, front ? 13 : 11, 15, roof);
    P.rect(x0 - 1, 19, w + 2, 2, trim);
    P.rect(x0 - 1, 20, w + 2, 1, '#e0d2ee');
    P.rect(x0, 21, w, 18, wall);
    P.rect(x0 + w - 6, 22, 5, 17, shade);
    // Pilasters, white like the cornice.
    for (const px of front ? [x0, x0 + 9, x0 + 18, x0 + w - 1] : [x0, x0 + w - 1]) P.rect(px, 21, 1, 18, trim);
    if (front) {
      archWindow(P, x0 + 2, 27, 6, 8, LILAC, '#f6f0ff');
      archWindow(P, x0 + 20, 27, 6, 8, LILAC, '#f6f0ff');
      P.px(x0 + 4, 32, '#ffc4dc');
      P.px(x0 + 22, 31, '#c8f0de');
      P.px(x0 + 24, 32, '#ffc4dc');
      signBoard(P, x0 + 10, 22, 8, 11);
      perfumeBottle(P, x0 + 10, 23);
      plankDoor(P, x0 + 11, 33, 6, 6, DOOR_BLUE);
      roses(P, x0 + 1, 36, 8);
      roses(P, x0 + 19, 36, 8);
    } else {
      archWindow(P, x0 + 3, 27, 7, 8, LILAC, '#f6f0ff');
      P.px(x0 + 5, 31, '#ffc4dc');
      roses(P, x0 + 2, 36, 9);
      plankDoor(P, x0 + 14, 28, 6, 11, DOOR_BLUE);
      P.rect(x0 + w - 2, 24, 6, 1, IRON);
      P.px(x0 + w, 25, IRON);
      perfumeBottle(P, x0 + w - 3, 26);
    }
    stones(P, x0, 39, w, 5, WARM_STONE);
  });
}

// -----------------------------------------------
// FABRIQUE DE JOUETS: a sunny workshop under a blue roof, a round tower with a red cone, bunting, a kite on its sign
// -----------------------------------------------

/** A kite (7 x 11): four coloured panels on a cross, a bow-tied tail. */
function kite(P: Painter, x: number, y: number): void {
  P.map(x, y, [
    '...r...',
    '..rRy..',
    '.rrRyy.',
    'rrrRyyy',
    'bbbRggg',
    '.bbRgg.',
    '..bRg..',
    '...R...',
    '....p..',
    '...R...',
    '..p....',
  ], { r: RED, y: C.gold, b: '#5b9be0', g: C.leafLight, R: C.white, p: PINK });
}

/** A round tower (w wide) from `top` to `bottom`, under a cone roof with a flag. */
function tower(P: Painter, x: number, top: number, bottom: number, w: number, wall: string, shade: string, t: Tones): void {
  P.rect(x, top, w, bottom - top, wall);
  P.rect(x + w - 3, top, 3, bottom - top, shade);
  P.rect(x, top, 1, bottom - top, '#fffbe8');
  const cx = x + Math.floor(w / 2);
  const h = 11;
  for (let i = 0; i < h; i++) {
    const half = Math.round((i / (h - 1)) * (w / 2 + 1));
    const row = top - h + i;
    P.rect(cx - half, row, 2 * half + 1, 1, i < 3 ? t[0] : t[1]);
    P.rect(cx + Math.max(0, half - 2), row, Math.min(3, half + 1), 1, t[2]);
    if (i % 3 === 2) for (let xx = cx - half + 1; xx < cx + half - 1; xx += 3) P.px(xx, row, t[2]);
  }
  P.rect(cx - Math.round(w / 2) - 1, top - 1, w + 2, 1, t[3]);
  P.rect(cx, top - h - 5, 1, 5, IRON);
  P.rect(cx + 1, top - h - 5, 4, 2, PINK);
  P.px(cx + 4, top - h - 4, PINK_DARK);
}

/** A big striped ball on the ground. */
function ball(P: Painter, cx: number, cy: number): void {
  P.disc(cx, cy, 2, RED);
  P.rect(cx - 2, cy, 5, 1, C.gold);
  P.px(cx - 1, cy - 1, '#ff9aa6');
  P.px(cx, cy - 2, C.white);
}

function toyWorkshop(view: View): Sprite {
  const wall = '#fff0bc';
  const shade = '#f1dc98';
  const roof = ROOF_BLUE;
  return sprite(30, 44, (P) => {
    if (view === 'face') {
      brickChimney(P, 24, 2, 4, 14);
      roofAt(P, 6, 10, 11, 24, roof);
      P.rect(9, 21, 20, 18, wall);
      P.rect(23, 23, 5, 16, shade);
      eave(P, 6, 20, 24, roof, '#e2cc8a');
      bunting(P, 8, 29, 22);
      tower(P, 0, 14, 39, 9, '#ffe4ee', '#f2c4d4', ROOF_RED);
      P.disc(4, 21, 2, C.woodDark);
      P.disc(4, 21, 1, GLASS);
      framedWindow(P, 2, 28, 4, 5, { frame: C.woodDark });
      // The kite on a sign board, the red door, a ball and a toy block by the door.
      signBoard(P, 11, 11, 9, 13);
      kite(P, 12, 12);
      plankDoor(P, 12, 28, 6, 11, DOOR_RED);
      framedWindow(P, 21, 28, 5, 5, { flowers: true, frame: C.woodDark });
      stones(P, 0, 39, 30, 5, WARM_STONE);
      ball(P, 20, 36);
      P.rect(26, 35, 3, 3, '#5b9be0');
      P.px(26, 35, '#a4c8ee');
      P.px(27, 36, C.white);
    } else {
      tower(P, 19, 16, 39, 9, '#ffe4ee', '#f2c4d4', ROOF_RED);
      brickChimney(P, 5, 6, 3, 12);
      tiledGable(P, 11, 7, 15, 0.75, roof, wall);
      kite(P, 8, 9);
      P.rect(1, 22, 19, 17, wall);
      P.rect(15, 23, 4, 16, shade);
      eave(P, 0, 21, 21, roof, '#e2cc8a');
      bunting(P, 1, 19, 23);
      plankDoor(P, 3, 28, 6, 11, DOOR_RED);
      framedWindow(P, 12, 29, 4, 4, { flowers: true, frame: C.woodDark });
      framedWindow(P, 22, 24, 3, 4, { frame: C.woodDark });
      stones(P, 0, 39, 30, 5, WARM_STONE);
      ball(P, 24, 36);
    }
  });
}

// -----------------------------------------------
// ALPACAS' PEN: an adobe shelter, woven blankets in bright stripes, a pompom garland
// -----------------------------------------------

const ADOBE = ['#f2caa2', '#e3ab80', '#c48c62'] as const;
const WEAVE = ['#f06a96', '#f5a04a', '#ffd84a', '#3fb3a4', '#9b7fd0'];

/** A woven blanket hanging over a rail (w x h), in bands of bright colours with a zigzag. */
function blanket(P: Painter, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) {
    const band = WEAVE[Math.floor(j / 2) % WEAVE.length];
    P.rect(x, y + j, w, 1, band);
    if (j % 2 === 1) for (let i = (j >> 1) % 2; i < w; i += 2) P.px(x + i, y + j, C.white);
  }
  for (let i = 0; i < w; i += 2) P.px(x + i, y + h, WEAVE[(i >> 1) % WEAVE.length]);
}

/** Pompoms along a string. */
function pompoms(P: Painter, x0: number, x1: number, y: number): void {
  P.rect(x0, y, x1 - x0, 1, C.woodDark);
  for (let x = x0 + 1, k = 0; x < x1; x += 3, k++) {
    P.rect(x, y + 1, 2, 2, WEAVE[k % WEAVE.length]);
    P.px(x, y + 1, C.white);
  }
}

function alpacaPen(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 97);
    backFence(P, 9);
    const front = view === 'face';
    const sx = front ? 2 : 14;
    // The adobe shelter: thick rounded walls, a wide open front, a mustard shingle roof.
    P.rect(sx, 17, 30, 15, ADOBE[1]);
    P.rect(sx, 17, 2, 15, ADOBE[0]);
    P.rect(sx + 26, 17, 4, 15, ADOBE[2]);
    for (const [dx, dy] of [[5, 20], [20, 19], [12, 29], [25, 27]] as const) P.px(sx + dx, dy, ADOBE[2]);
    P.rect(sx + 6, 22, 16, 10, DARK_INSIDE);
    P.rect(sx + 6, 22, 16, 1, ADOBE[2]);
    hay(P, sx + 7, 28, 14, 4);
    shingles(P, sx - 2, 9, 34, 8, ROOF_MUSTARD);
    P.rect(sx - 2, 16, 34, 1, ROOF_MUSTARD[3]);
    pompoms(P, sx - 1, sx + 31, 17);
    // A rail with a woven blanket hung over it.
    const bx = front ? 34 : 2;
    P.rect(bx, 19, 1, 14, TIMBER);
    P.rect(bx + 9, 19, 1, 14, TIMBER);
    P.rect(bx - 1, 19, 12, 2, C.wood);
    P.rect(bx - 1, 19, 12, 1, C.woodLight);
    blanket(P, bx + 1, 21, 8, 8);
    trough(P, front ? 4 : 30, 36, 11, '#e9c45a', '#f5dc8a');
    flowers(P, 2, 44, 42, 8, 10, front ? 11 : 13, ['#ff8fb8', C.gold, C.white]);
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// DONKEYS' STABLE: a little plank stable under a red roof, a half door, a horseshoe, hay bales
// -----------------------------------------------

/** A square bale of hay (w x h), tied with two strings. */
function hayBale(P: Painter, x: number, y: number, w: number, h: number): void {
  hay(P, x, y, w, h);
  P.rect(x + 2, y, 1, h, '#c9a23a');
  P.rect(x + w - 3, y, 1, h, '#c9a23a');
}

function horseshoe(P: Painter, x: number, y: number): void {
  P.map(x, y, ['k...k', 'k...k', 'kl.lk', '.kkk.'], { k: '#9c958d', l: '#dad5ce' });
}

function donkeyStable(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 113);
    backFence(P, 9);
    if (view === 'face') {
      planks(P, 4, 16, 28, 16);
      tiledGable(P, 18, 1, 15, 1.0, ROOF_RED, C.woodLight);
      P.rect(1, 16, 34, 2, ROOF_RED[3]);
      P.rect(1, 16, 34, 1, ROOF_RED[2]);
      P.rect(5, 18, 26, 1, '#a8743f');
      // A round loft hatch with hay, the half door: the top open, the bottom closed.
      P.disc(18, 9, 3, TIMBER);
      P.disc(18, 9, 2, DARK_INSIDE);
      hay(P, 16, 9, 5, 2);
      P.rect(12, 21, 12, 11, TIMBER);
      P.rect(13, 22, 10, 4, DARK_INSIDE);
      planks(P, 13, 26, 10, 6);
      P.rect(13, 26, 10, 1, TIMBER_LIGHT);
      horseshoe(P, 16, 19);
      P.rect(5, 24, 4, 3, DARK_INSIDE);
      P.rect(4, 23, 6, 1, TIMBER);
      hayBale(P, 35, 26, 9, 6);
      hayBale(P, 37, 21, 6, 5);
      trough(P, 4, 37, 12, C.waterLight, C.white);
    } else {
      // The long side: two stall windows with their shutters, a shingle roof.
      planks(P, 14, 17, 30, 15);
      shingles(P, 12, 8, 34, 9, ROOF_RED);
      P.rect(12, 16, 34, 1, ROOF_RED[3]);
      P.rect(15, 17, 28, 1, '#a8743f');
      for (const x of [18, 32]) {
        P.rect(x, 21, 7, 5, DARK_INSIDE);
        P.rect(x - 1, 20, 9, 1, TIMBER);
        P.rect(x - 2, 21, 2, 5, C.woodDark);
        P.rect(x + 7, 21, 2, 5, C.woodDark);
      }
      horseshoe(P, 27, 20);
      hayBale(P, 2, 26, 9, 6);
      hayBale(P, 3, 21, 6, 5);
      trough(P, 30, 37, 12, C.waterLight, C.white);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// PEACOCKS' AVIARY: a white wrought-iron cage with a mint onion top, a perch, topiaries and roses round a lawn
// -----------------------------------------------

const IRON_WHITE = ['#ffffff', '#ece6ee', '#c9c0cc'] as const;

/** The cage (2r + 1 wide), its bars rising from a stone ring at `base` up to a dome, a mint onion cap on top. */
function cage(P: Painter, cx: number, base: number, r: number, wallH: number): void {
  const domeH = 9;
  const top = base - wallH;
  // Inside: leafy shade, a branch perch with a little swing.
  P.rect(cx - r, top, 2 * r + 1, wallH, '#cfe8c4');
  for (let y = 0; y < domeH; y++) {
    const half = Math.round(r * Math.sqrt(1 - Math.pow((domeH - y) / domeH, 2)));
    P.rect(cx - half, top - domeH + y, 2 * half + 1, 1, '#dff0d6');
  }
  P.ellipse(cx - r + 4, base - 4, 4, 3, C.leaf);
  P.ellipse(cx + r - 4, base - 5, 4, 4, C.leafDark);
  P.px(cx + r - 5, base - 7, C.leafLight);
  P.line(cx - r + 2, top + 6, cx + r - 3, top + 4, C.bark);
  P.line(cx - 2, top + 5, cx - 2, top + 11, IRON_WHITE[2]);
  P.line(cx + 3, top + 5, cx + 3, top + 11, IRON_WHITE[2]);
  P.rect(cx - 3, top + 11, 8, 1, C.bark);
  // The bars: one every three pixels, the right side in shade, rings round them.
  for (let x = cx - r; x <= cx + r; x += 3) {
    const shaded = x > cx + r - 5;
    P.rect(x, top, 1, wallH, shaded ? IRON_WHITE[2] : IRON_WHITE[0]);
    const dx = (x - cx) / r;
    const y0 = top - Math.round(domeH * Math.sqrt(Math.max(0, 1 - dx * dx)));
    P.line(x, top, Math.round(cx + (x - cx) * 0.25), y0 + Math.round((top - y0) * 0.15), shaded ? IRON_WHITE[2] : IRON_WHITE[1]);
  }
  for (let y = 0; y <= domeH; y++) {
    const half = Math.round(r * Math.sqrt(1 - Math.pow((domeH - y) / domeH, 2)));
    P.px(cx - half, top - domeH + y, IRON_WHITE[0]);
    P.px(cx + half, top - domeH + y, IRON_WHITE[2]);
  }
  P.rect(cx - r, top, 2 * r + 1, 1, IRON_WHITE[1]);
  P.rect(cx - r, top + Math.floor(wallH / 2), 2 * r + 1, 1, IRON_WHITE[1]);
  // The onion cap and its gold finial.
  P.map(cx - 3, top - domeH - 7, ['...g...', '...G...', '..ttt..', '.tTttd.', 'tTtttdd', '.dddddd'], { g: C.goldLight, G: C.gold, t: ROOF_TEAL[1], T: ROOF_TEAL[0], d: ROOF_TEAL[2] });
  stones(P, cx - r - 1, base, 2 * r + 3, 3, WARM_STONE);
}

/** A topiary ball on a stem, in a pot. */
function topiary(P: Painter, x: number, y: number): void {
  P.disc(x, y, 4, C.leafDark);
  P.disc(x - 1, y - 1, 3, C.leaf);
  P.px(x - 2, y - 3, C.leafLight);
  P.px(x - 1, y - 2, C.leafPale);
  P.rect(x, y + 4, 1, 3, C.bark);
  P.rect(x - 2, y + 7, 5, 3, C.brick);
  P.rect(x - 2, y + 7, 5, 1, '#e08a6a');
}

function peacockAviary(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 131);
    backFence(P, 9);
    const front = view === 'face';
    cage(P, front ? 21 : 25, 30, 13, 15);
    topiary(P, front ? 41 : 5, 22);
    hollyhock(P, front ? 3 : 42, 12, 30, '#ff8fb8', '#ffc4d9');
    hollyhock(P, front ? 6 : 39, 15, 31, '#b99be6', '#dccbf5');
    // A few blue and green feathers dropped on the lawn, flowers.
    for (const [x, y] of [[12, 40], [33, 44], [26, 49]] as const) {
      P.px(x, y, '#2f8f7a');
      P.px(x + 1, y - 1, '#3e7cc4');
      P.px(x + 2, y - 2, C.gold);
    }
    flowers(P, 2, 36, 42, 16, 14, front ? 17 : 19, ['#ff8fb8', C.white, '#b99be6']);
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// THE TRAIN STATION: a platform, a little station house, and the train when it is in (docs/ferme.md 30)
// -----------------------------------------------
// A 4 x 2 gift seen from the front (62 wide), 2 x 4 in profile (30 wide). The train is pastel: a red engine, three
// open wagons, mint, yellow and pink, each with its load.

const LETTERS: Record<string, readonly string[]> = {
  G: ['###', '#..', '#.#', '#.#', '###'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  E: ['###', '#..', '##.', '#..', '###'],
};

function word(P: Painter, x: number, y: number, text: string, col: string): void {
  [...text].forEach((ch, i) => P.map(x + i * 4, y, LETTERS[ch], { '#': col }));
}

const SLEEPER = '#8a5a3b';
const RAIL = '#9c958d';
const RAIL_LIGHT = '#dad5ce';
const WAGONS = [
  { light: '#c8f0de', base: '#7cc6aa', dark: '#5aa58a' },
  { light: '#fff3a0', base: '#f2c94c', dark: '#d9a339' },
  { light: '#ffd0e0', base: '#f27aa8', dark: '#d4568a' },
] as const;

/** The track seen from the front: sleepers, a far rail and a near rail. */
function trackAcross(P: Painter, x0: number, x1: number, y: number): void {
  for (let x = x0 + 1; x < x1; x += 3) P.rect(x, y, 2, 5, SLEEPER);
  P.rect(x0, y + 1, x1 - x0, 1, RAIL);
  P.rect(x0, y, x1 - x0, 1, RAIL_LIGHT);
  P.rect(x0, y + 4, x1 - x0, 1, RAIL);
  P.rect(x0, y + 3, x1 - x0, 1, RAIL_LIGHT);
}

/** The load of a wagon: lettuces, sacks, flowers... a few colours heaped. */
function load(P: Painter, x: number, y: number, w: number, k: number): void {
  const loads = [[C.leafLight, C.leaf], [C.strawLight, C.straw], ['#ff8fb8', C.white]];
  const [a, b] = loads[k % loads.length];
  for (let i = 0; i < w; i += 2) {
    P.rect(x + i, y + 1, 2, 2, a);
    P.px(x + i + 1, y + 2, b);
  }
  P.rect(x + 1, y, w - 2, 1, a);
}

/** A wheel: dark rim, light hub. */
function wheel(P: Painter, cx: number, cy: number): void {
  P.disc(cx, cy, 2, IRON);
  P.px(cx, cy, IRON_LIGHT);
}

/** The train side-on, engine on the right (47 x 18), standing with its wheels on row `y` + 17. */
function trainSide(P: Painter, x: number, y: number): void {
  WAGONS.forEach((t, i) => {
    const wx = x + i * 11;
    load(P, wx + 1, y + 7, 8, i);
    P.rect(wx, y + 10, 10, 5, t.base);
    P.rect(wx, y + 10, 10, 1, t.light);
    P.rect(wx + 8, y + 11, 2, 4, t.dark);
    P.rect(wx + 1, y + 12, 7, 1, t.light);
    wheel(P, wx + 2, y + 16);
    wheel(P, wx + 7, y + 16);
    P.rect(wx + 10, y + 13, 1, 1, IRON);
  });
  // The engine: a red boiler, a cab with a window, a tall chimney with a gold band, a cowcatcher.
  const ex = x + 33;
  P.rect(ex + 2, y + 2, 2, 6, '#3e3a42');
  P.rect(ex + 1, y + 1, 4, 2, '#3e3a42');
  P.rect(ex + 1, y + 1, 4, 1, '#6a6470');
  P.rect(ex + 2, y + 5, 2, 1, C.gold);
  P.rect(ex, y + 8, 10, 6, RED);
  P.rect(ex, y + 8, 10, 1, '#ff8a96');
  P.rect(ex, y + 12, 10, 1, RED_DARK);
  P.rect(ex + 6, y + 9, 1, 3, C.gold);
  P.rect(ex + 8, y + 3, 6, 11, '#5b86b8');
  P.rect(ex + 8, y + 3, 6, 1, '#86acd6');
  P.rect(ex + 7, y + 2, 8, 2, RED_DARK);
  P.rect(ex + 9, y + 5, 3, 3, GLASS);
  P.px(ex + 9, y + 5, GLINT);
  P.rect(ex - 1, y + 13, 2, 2, C.gold);
  wheel(P, ex + 3, y + 16);
  wheel(P, ex + 11, y + 16);
  P.rect(ex, y + 15, 14, 1, IRON);
  P.disc(ex - 1, y + 10, 1, C.goldLight);
}

/** A lamp post on the platform. */
function lampPost(P: Painter, x: number, top: number, bottom: number): void {
  P.rect(x, top + 3, 1, bottom - top - 3, IRON);
  P.rect(x - 1, top, 3, 3, C.glow);
  P.rect(x - 1, top - 1, 3, 1, IRON);
  P.px(x, top - 2, IRON);
  P.px(x - 1, top, '#fff3c4');
}

/** A bench, seen from the front (8 wide). */
function bench(P: Painter, x: number, y: number): void {
  P.rect(x, y, 8, 2, C.wood);
  P.rect(x, y, 8, 1, C.woodLight);
  P.rect(x, y + 3, 8, 1, C.woodLight);
  P.rect(x, y + 4, 8, 1, C.wood);
  P.rect(x + 1, y + 5, 1, 2, IRON);
  P.rect(x + 6, y + 5, 1, 2, IRON);
}

/** A round station clock on a bracket. */
function clock(P: Painter, cx: number, cy: number): void {
  P.disc(cx, cy, 3, IRON);
  P.disc(cx, cy, 2, C.white);
  P.px(cx, cy - 1, OUTLINE);
  P.px(cx, cy, OUTLINE);
  P.px(cx + 1, cy, OUTLINE);
}

/** Flowers in a long window box. */
function flowerBox(P: Painter, x: number, y: number, w: number): void {
  P.rect(x, y + 1, w, 2, C.wood);
  P.rect(x, y + 1, w, 1, C.woodLight);
  for (let i = 0; i < w; i += 2) {
    P.px(x + i, y, i % 4 === 0 ? '#ff8fb8' : C.gold);
    if (i + 1 < w) P.px(x + i + 1, y, C.leaf);
  }
}

export function trainStation(view: View, train: boolean): Sprite {
  return view === 'face' ? stationFace(train) : stationProfile(train);
}

function stationFace(train: boolean): Sprite {
  return sprite(62, 44, (P) => {
    // The track at the back, the buffer stop at its right end.
    trackAcross(P, 0, 62, 21);
    P.rect(58, 17, 3, 5, RED);
    P.rect(58, 17, 3, 1, '#ff8a96');
    P.rect(57, 18, 1, 2, IRON);
    if (train) trainSide(P, 14, 6);
    // The platform: a cream stone top with its yellow line, a stone front.
    P.rect(0, 27, 62, 8, WARM_STONE[0]);
    for (let x = 4; x < 62; x += 8) P.rect(x, 28, 1, 6, '#e6d6ba');
    P.rect(0, 27, 62, 1, C.gold);
    stones(P, 0, 35, 62, 7, WARM_STONE);
    P.rect(0, 35, 62, 1, WARM_STONE[2]);
    // The little station house at the left: a red roof, the sign, the clock, a flower box.
    P.rect(1, 14, 15, 19, '#fff3e2');
    P.rect(12, 15, 4, 18, '#f1dfc6');
    P.rect(1, 14, 1, 19, TIMBER);
    P.rect(15, 14, 1, 19, TIMBER);
    for (let i = 0; i < 9; i++) {
      const inset = Math.max(0, 4 - i);
      P.rect(inset - 1, 5 + i, 19 - 2 * inset, 1, i < 2 ? ROOF_RED[0] : ROOF_RED[1]);
      if (i % 3 === 2) for (let x = inset; x < 17 - inset; x += 4) P.rect(x, 5 + i, 3, 1, ROOF_RED[2]);
      P.rect(16 - inset, 5 + i, 2, 1, ROOF_RED[2]);
    }
    P.rect(-1, 14, 19, 1, ROOF_RED[3]);
    signBoard(P, 0, 15, 17, 7);
    word(P, 1, 16, 'GARE', '#3d6a9a');
    plankDoor(P, 3, 24, 5, 9, DOOR_BLUE);
    framedWindow(P, 10, 25, 3, 4, { frame: C.woodDark });
    flowerBox(P, 9, 30, 5);
    clock(P, 8, 2);
    P.rect(8, 5, 1, 1, IRON);
    // On the platform: a bench, a lamp, a trunk and a pot of flowers.
    bench(P, 22, 26);
    lampPost(P, 36, 17, 32);
    P.rect(44, 29, 6, 4, '#b5763f');
    P.rect(44, 29, 6, 1, '#d9a06a');
    P.rect(46, 29, 1, 4, C.gold);
    P.rect(53, 30, 4, 3, C.brick);
    P.rect(53, 28, 4, 2, C.leaf);
    P.px(54, 27, '#ff8fb8');
    P.px(56, 28, C.gold);
    if (train) {
      twinkle(P, 49, 2);
      P.disc(51, 1, 1, '#f1efec');
      P.disc(54, 0, 1, C.white);
    }
  });
}

function stationProfile(train: boolean): Sprite {
  return sprite(30, 72, (P) => {
    // The track running away, at the right: sleepers across, two rails.
    for (let y = 8; y < 72; y += 3) P.rect(16, y, 13, 1, SLEEPER);
    P.rect(18, 8, 1, 64, RAIL_LIGHT);
    P.rect(19, 8, 1, 64, RAIL);
    P.rect(26, 8, 1, 64, RAIL_LIGHT);
    P.rect(27, 8, 1, 64, RAIL);
    P.rect(19, 5, 8, 3, RED);
    P.rect(19, 5, 8, 1, '#ff8a96');
    // The platform at the left, the house at its far end.
    P.rect(0, 22, 15, 50, WARM_STONE[0]);
    for (let y = 26; y < 72; y += 8) P.rect(1, y, 13, 1, '#e6d6ba');
    P.rect(14, 22, 1, 50, C.gold);
    P.rect(15, 22, 1, 50, WARM_STONE[2]);
    P.rect(0, 8, 14, 15, '#fff3e2');
    P.rect(10, 9, 4, 14, '#f1dfc6');
    tiledGable(P, 7, 0, 9, 0.75, ROOF_RED, '#fff3e2');
    P.rect(-1, 8, 16, 1, ROOF_RED[3]);
    clock(P, 7, 4);
    plankDoor(P, 2, 14, 5, 9, DOOR_BLUE);
    framedWindow(P, 9, 14, 3, 4, { frame: C.woodDark });
    // A bench seen from its end, a lamp, flowers.
    P.rect(3, 36, 6, 2, C.woodLight);
    P.rect(3, 38, 6, 2, C.wood);
    P.rect(3, 40, 1, 2, IRON);
    P.rect(8, 40, 1, 2, IRON);
    lampPost(P, 7, 47, 60);
    P.rect(3, 64, 4, 3, C.brick);
    P.rect(3, 62, 4, 2, C.leaf);
    P.px(4, 61, '#ff8fb8');
    if (train) {
      // The train seen from its front: three wagons' loads going away, the engine nearest, its round boiler front.
      WAGONS.forEach((t, i) => {
        const wy = 12 + i * 12;
        P.rect(17, wy, 12, 10, t.base);
        P.rect(17, wy, 12, 1, t.light);
        P.rect(27, wy + 1, 2, 9, t.dark);
        load(P, 18, wy + 2, 8, i);
        P.rect(22, wy + 10, 2, 2, IRON);
      });
      P.rect(17, 48, 12, 14, '#5b86b8');
      P.rect(17, 48, 12, 1, '#86acd6');
      P.rect(16, 47, 14, 2, RED_DARK);
      P.rect(17, 58, 12, 11, RED);
      P.rect(17, 58, 1, 11, '#ff8a96');
      P.rect(27, 58, 2, 11, RED_DARK);
      P.disc(23, 64, 3, '#3e3a42');
      P.disc(23, 64, 2, '#6a6470');
      P.disc(23, 64, 1, C.goldLight);
      P.rect(21, 52, 4, 6, '#3e3a42');
      P.rect(20, 51, 6, 2, '#3e3a42');
      P.rect(21, 55, 4, 1, C.gold);
      P.rect(17, 69, 12, 2, C.gold);
      for (const x of [16, 28]) P.rect(x, 66, 2, 4, IRON);
      twinkle(P, 26, 46);
    }
  });
}
