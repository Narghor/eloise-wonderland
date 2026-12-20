import { mulberry32 } from '../../random';
import type { AnimalId, BreedId } from './data/types';
import {
  C, OUTLINE, ROOF_BLUE, ROOF_BROWN, ROOF_SAGE, ROOF_SLATE, THATCH_SHEEPFOLD, TIMBER, TIMBER_LIGHT, WARM_STONE, backFence, framedWindow, plankDoor, planks,
  sideAndFrontFence, sprite, stones, tiledGable, yard, type Painter, type Sprite, type Tones, type View,
} from './farmPaint';

// -----------------------------------------------
// LOT 2 PENS (3 x 3) (docs/ferme.md 18), THEN EVERY ANIMAL
// -----------------------------------------------
// The pens are built like lot 1's coop and cowshed (farmArt.ts); farmArt caches pens and animals.
// Each pen keeps its building in the upper half: the animals wander in the lower half, drawn over it.

export type Lot2Pen = 'sheepfold' | 'pigsty' | 'hive' | 'goatShed' | 'duckPond' | 'hutch';

/**
 * Where an animal sprite's top-left corner may stand, in pen sprite pixels (margin included): the duck pond's water
 * (a whole duck on it, above the front rail), the air the bees fly in. Kept in step with pondWater, apiary and the
 * size of the duck and bee drawings below.
 */
export const LOT2_PEN_AREAS: Partial<Record<Lot2Pen, Partial<Record<View, { x0: number; y0: number; x1: number; y1: number }>>>> = {
  duckPond: { face: { x0: 7, y0: 33, x1: 26, y1: 40 }, profile: { x0: 9, y0: 33, x1: 28, y1: 40 } },
  hive: { face: { x0: 3, y0: 6, x1: 33, y1: 38 }, profile: { x0: 3, y0: 6, x1: 33, y1: 38 } },
};

export function lot2Pen(id: Lot2Pen, view: View): Sprite {
  switch (id) {
    case 'sheepfold': return sheepfold(view);
    case 'pigsty': return pigsty(view);
    case 'hive': return apiary(view);
    case 'goatShed': return goatShed(view);
    case 'duckPond': return duckPond(view);
    case 'hutch': return hutch(view);
  }
}

// -----------------------------------------------
// PEN PIECES
// -----------------------------------------------

/** Meadow grass: base, dark, light. */
export const GRASS = ['#a2d273', '#8cbd60', '#bfe394'] as const;
export const DARK_INSIDE = '#5a4038';
const SPARKLE = '#fff6c8';

export function grassYard(P: Painter, top: number, seed: number): void {
  yard(P, top, GRASS[0], GRASS[1], GRASS[2], seed);
}

/** Tiny flowers scattered over a band. */
export function flowers(P: Painter, x0: number, y0: number, w: number, h: number, count: number, seed: number, colours: readonly string[]): void {
  const r = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = x0 + Math.floor(r() * w);
    const y = y0 + Math.floor(r() * h);
    P.px(x, y + 1, C.leafDark);
    P.px(x, y, colours[i % colours.length]);
  }
}

/** Loose hay: a golden heap, straws on top, shade at its foot. */
export function hay(P: Painter, x: number, y: number, w: number, h: number): void {
  P.rect(x, y, w, h, '#e9c45a');
  for (let hx = x; hx < x + w; hx += 2) P.px(hx, y, '#f5dc8a');
  P.rect(x, y + h - 1, w, 1, '#c9a23a');
  P.rect(x + w - 2, y + 1, 2, h - 1, '#d6b048');
}

/** A wooden trough on the ground, its content showing on top. */
export function trough(P: Painter, x: number, y: number, w: number, fill: string, fillLight: string): void {
  P.rect(x, y, w, 4, C.woodDark);
  P.rect(x, y, w, 1, C.wood);
  P.rect(x + 1, y + 1, w - 2, 1, fill);
  for (let i = x + 2; i < x + w - 2; i += 3) P.px(i, y + 1, fillLight);
  P.rect(x + 1, y + 2, w - 2, 1, C.wood);
  P.px(x, y + 3, C.barkDark);
  P.px(x + w - 1, y + 3, C.barkDark);
}

/** A sloping board or shingle roof seen from its low edge: courses of tiles, the right end in shade. */
export function shingles(P: Painter, x: number, y: number, w: number, h: number, t: Tones): void {
  P.rect(x, y, w, h, t[1]);
  P.rect(x, y, w, 1, t[0]);
  for (let row = 2; row < h; row += 3) {
    const shift = Math.floor(row / 3) % 2 ? 2 : 0;
    for (let px = x + shift; px < x + w; px += 4) {
      P.px(px, y + row, t[2]);
      P.px(px + 1, y + row - 1, t[0]);
    }
    P.rect(x, y + row, w, 1, t[2]);
    for (let px = x + 1 + shift; px < x + w - 4; px += 4) P.px(px, y + row + 1, t[0]);
  }
  P.rect(x + w - 3, y, 3, h, t[2]);
  P.px(x, y, t[0]);
}


/** A thatched roof seen from its long side: rounded ridge, straw courses, a ragged fringe. */
function thatch(P: Painter, x: number, top: number, w: number, h: number, seed: number): void {
  const insets = [7, 4, 3, 2, 1, 1];
  const r = mulberry32(seed);
  for (let i = 0; i < h; i++) {
    const inset = insets[i] ?? 0;
    P.rect(x + inset, top + i, w - 2 * inset, 1, i < 2 ? THATCH_SHEEPFOLD[0] : THATCH_SHEEPFOLD[1]);
    P.rect(x + w - inset - 4, top + i, 4, 1, THATCH_SHEEPFOLD[2]);
    P.px(x + inset, top + i, THATCH_SHEEPFOLD[0]);
  }
  for (let i = 4; i < h - 2; i += 4) {
    P.rect(x + 1, top + i, w - 2, 1, THATCH_SHEEPFOLD[2]);
    P.rect(x + 1, top + i + 1, w - 6, 1, THATCH_SHEEPFOLD[0]);
  }
  for (let i = 0; i < 40; i++) {
    const sx = x + 2 + Math.floor(r() * (w - 4));
    const sy = top + 2 + Math.floor(r() * (h - 4));
    P.px(sx, sy, r() < 0.6 ? THATCH_SHEEPFOLD[2] : THATCH_SHEEPFOLD[0]);
  }
  // The fringe, hanging unevenly.
  for (let fx = x; fx < x + w; fx++) {
    P.px(fx, top + h - 1, THATCH_SHEEPFOLD[3]);
    if ((fx * 7) % 3 === 0) P.px(fx, top + h, THATCH_SHEEPFOLD[3]);
  }
}

/** A hay rack on legs: a V of slats holding hay. */
function hayRack(P: Painter, x: number, y: number, w: number): void {
  P.rect(x, y + 3, 2, 12, TIMBER);
  P.rect(x + w - 2, y + 3, 2, 12, TIMBER);
  P.px(x, y + 3, TIMBER_LIGHT);
  hay(P, x + 1, y, w - 2, 5);
  for (let i = x + 1; i < x + w - 1; i += 2) P.line(i, y + 4, i + (i < x + w / 2 ? 1 : -1), y + 9, C.woodLight);
  P.rect(x, y + 4, w, 1, C.wood);
  P.rect(x + 1, y + 9, w - 2, 2, C.woodDark);
  P.rect(x + 1, y + 9, w - 2, 1, C.wood);
}

/** Rounded rocks: light top left, dark under, a tuft of moss. */
export function rock(P: Painter, cx: number, cy: number, rx: number, ry: number): void {
  P.ellipse(cx, cy, rx, ry, C.greyDark);
  P.ellipse(cx - 1, cy - 1, rx - 1, ry - 1, C.grey);
  P.ellipse(cx - 2, cy - 2, Math.max(1, rx - 3), Math.max(1, ry - 2), C.greyLight);
  P.px(cx - rx + 2, cy - ry + 2, C.white);
  P.rect(cx - rx + 1, cy + ry, 2 * rx - 1, 1, '#7d766f');
}

// -----------------------------------------------
// SHEEPFOLD: stone and timber under thatch, a hay rack
// -----------------------------------------------

function sheepfold(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 21);
    backFence(P, 9);
    if (view === 'face') {
      stones(P, 2, 19, 32, 13, WARM_STONE);
      P.rect(28, 19, 6, 13, '#cdb791');
      P.rect(2, 19, 2, 13, TIMBER);
      P.rect(32, 19, 2, 13, TIMBER);
      P.rect(17, 19, 2, 13, TIMBER);
      P.px(2, 19, TIMBER_LIGHT);
      P.px(17, 19, TIMBER_LIGHT);
      thatch(P, 0, 4, 36, 15, 5);
      P.rect(2, 19, 32, 1, '#b49a76');
      // A wide open doorway, hay on its floor.
      P.rect(6, 22, 9, 10, DARK_INSIDE);
      P.rect(6, 22, 9, 1, TIMBER);
      P.rect(6, 22, 1, 10, TIMBER);
      P.rect(14, 22, 1, 10, TIMBER);
      hay(P, 7, 29, 7, 3);
      framedWindow(P, 23, 23, 4, 3, { frame: TIMBER });
      hayRack(P, 36, 19, 9);
    } else {
      // The gable end: thatch slopes framing a stone wall, a round loft door.
      const cx = 29;
      for (let i = 0; i < 17; i++) {
        const half = Math.round(i * 0.75) + 2;
        P.rect(cx - half - 2, 1 + i, 2 * half + 5, 1, i < 3 ? THATCH_SHEEPFOLD[0] : THATCH_SHEEPFOLD[1]);
        P.rect(cx + half, 1 + i, 3, 1, THATCH_SHEEPFOLD[2]);
        P.px(cx - half - 2, 1 + i, THATCH_SHEEPFOLD[0]);
        if (i % 3 === 2) P.px(cx - half - 1, 1 + i, THATCH_SHEEPFOLD[2]);
        if (i % 3 === 1) P.px(cx + half + 1, 1 + i, THATCH_SHEEPFOLD[3]);
      }
      for (let i = 4; i < 17; i++) {
        const half = Math.round(i * 0.75) - 1;
        P.rect(cx - half, 1 + i, 2 * half + 1, 1, i < 6 ? '#e6d5b6' : WARM_STONE[1]);
        P.px(cx + half, 1 + i, '#cdb791');
      }
      stones(P, 15, 18, 30, 14, WARM_STONE);
      P.rect(39, 18, 6, 14, '#cdb791');
      P.rect(14, 17, 32, 1, THATCH_SHEEPFOLD[3]);
      P.rect(15, 18, 30, 1, '#b49a76');
      P.rect(15, 18, 2, 14, TIMBER);
      P.rect(43, 18, 2, 14, TIMBER);
      P.disc(cx, 11, 3, TIMBER);
      P.disc(cx, 11, 2, DARK_INSIDE);
      hay(P, cx - 2, 11, 5, 3);
      P.rect(24, 22, 10, 10, DARK_INSIDE);
      P.rect(24, 22, 10, 1, TIMBER);
      P.rect(24, 22, 1, 10, TIMBER);
      P.rect(33, 22, 1, 10, TIMBER);
      hay(P, 25, 29, 8, 3);
      hayRack(P, 2, 19, 10);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// PIGSTY: a low shed, a mud puddle, a trough
// -----------------------------------------------

const EARTH = ['#d2a777', '#bd9062', '#e2be92'] as const;

function mudPuddle(P: Painter, cx: number, cy: number, rx: number, ry: number): void {
  P.ellipse(cx, cy, rx, ry, '#8a5c3e');
  P.ellipse(cx + 1, cy, rx - 2, ry - 1, '#74492f');
  P.ellipse(cx + 2, cy + 1, rx - 5, ry - 2, '#6a412a');
  P.rect(cx - rx + 3, cy - 1, 3, 1, '#a87a56');
  P.px(cx - 2, cy - 1, '#c9a07a');
  P.px(cx + 4, cy + 1, '#a87a56');
  P.px(cx - rx + 2, cy + 1, '#a87a56');
}

function pigsty(view: View): Sprite {
  return sprite(46, 58, (P) => {
    yard(P, 12, EARTH[0], EARTH[1], EARTH[2], 31);
    backFence(P, 9);
    if (view === 'face') {
      planks(P, 2, 20, 30, 12);
      shingles(P, 0, 13, 34, 7, ROOF_BROWN);
      P.rect(0, 19, 34, 1, ROOF_BROWN[3]);
      P.rect(2, 20, 30, 1, '#a8743f');
      // A low pig door, its half door open, a pig sign above.
      P.rect(9, 24, 8, 8, DARK_INSIDE);
      P.rect(9, 24, 8, 1, ROOF_BROWN[3]);
      P.rect(17, 27, 3, 5, C.woodLight);
      P.rect(19, 27, 1, 5, C.woodDark);
      P.disc(25, 25, 2, '#f7b0bf');
      P.px(25, 26, '#e07a92');
      P.px(24, 25, OUTLINE);
      P.px(26, 25, OUTLINE);
      trough(P, 33, 29, 11, '#b7c46a', '#e0475b');
      mudPuddle(P, 17, 45, 13, 4);
    } else {
      // The lean-to seen from its end: a wall high at the back, a sloping plank roof.
      for (let x = 14; x < 44; x++) {
        const top = 13 + Math.round((x - 14) * 0.2);
        P.rect(x, top, 1, 32 - top, x > 38 ? '#ad7645' : C.wood);
        if ((x - 14) % 4 === 2) P.rect(x, top, 1, 32 - top, C.woodDark);
      }
      P.rect(14, 13, 1, 19, C.woodLight);
      P.rect(14, 31, 30, 1, C.woodDark);
      for (let x = 12; x < 46; x++) {
        const top = 9 + Math.round((x - 12) * 0.2);
        P.rect(x, top, 1, 4, ROOF_BROWN[1]);
        P.px(x, top, ROOF_BROWN[0]);
        P.px(x, top + 3, ROOF_BROWN[3]);
        if ((x - 12) % 5 === 0) P.px(x, top + 2, ROOF_BROWN[2]);
      }
      P.rect(22, 21, 8, 11, DARK_INSIDE);
      P.rect(22, 21, 8, 1, C.woodDark);
      P.rect(30, 26, 2, 6, C.woodLight);
      framedWindow(P, 36, 21, 3, 3);
      trough(P, 2, 29, 10, '#b7c46a', '#e0475b');
      mudPuddle(P, 28, 45, 13, 4);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// APIARY: beehives among tall flowers, a flowery yard
// -----------------------------------------------

const HIVE_WHITE = ['#ffffff', '#f4eee3', '#ddd3c2'] as const;
const HIVE_YELLOW = ['#fff0a8', '#f7d65c', '#ddb03c'] as const;

/** A box hive seen from its entrance: a gabled lid, stacked boxes, the entrance slit and its landing board. */
function hiveBox(P: Painter, x: number, y: number, w: number, h: number, [light, base, dark]: readonly [string, string, string]): void {
  P.rect(x + 1, y + h, 1, 3, TIMBER);
  P.rect(x + w - 2, y + h, 1, 3, TIMBER);
  P.rect(x, y + 3, w, h - 3, base);
  P.rect(x, y + 3, 1, h - 3, light);
  P.rect(x + w - 2, y + 3, 2, h - 3, dark);
  for (let sy = y + 3 + 5; sy < y + h - 2; sy += 5) P.rect(x, sy, w, 1, dark);
  P.rect(x + 2, y + 5, w - 4, 1, dark);
  // The lid, a little roof of its own.
  P.rect(x - 1, y + 2, w + 2, 2, C.woodDark);
  P.rect(x - 1, y + 2, w + 2, 1, C.wood);
  P.rect(x + 1, y, w - 2, 2, C.woodLight);
  P.rect(x + w - 4, y, 3, 2, C.wood);
  P.rect(x + 2, y + h - 2, w - 4, 1, OUTLINE);
  P.rect(x + 1, y + h - 1, w - 2, 1, C.woodLight);
}

/** A side of a box hive: no entrance, a hand hold. */
function hiveSide(P: Painter, x: number, y: number, w: number, h: number, tones: readonly [string, string, string]): void {
  hiveBox(P, x, y, w, h, tones);
  P.rect(x + 2, y + h - 2, w - 4, 1, tones[1]);
  P.rect(x + 1, y + h - 1, w - 2, 1, tones[2]);
  P.rect(x + Math.floor(w / 2) - 1, y + 8, 3, 1, tones[2]);
}

function sunflower(P: Painter, x: number, top: number, bottom: number): void {
  P.rect(x, top + 2, 1, bottom - top - 2, C.leafDark);
  P.px(x - 1, top + 7, C.leaf);
  P.px(x + 1, top + 10, C.leaf);
  P.disc(x, top + 1, 2, C.gold);
  P.px(x - 2, top - 1, C.goldLight);
  P.px(x, top + 1, '#8a552b');
  P.px(x + 1, top + 1, '#8a552b');
  P.px(x, top + 2, '#8a552b');
}

export function hollyhock(P: Painter, x: number, top: number, bottom: number, bloom: string, bloomLight: string): void {
  P.rect(x, top, 1, bottom - top, C.leafDark);
  for (let y = top; y < bottom - 4; y += 2) {
    P.px(x - 1, y, bloom);
    P.px(x + 1, y + 1, bloom);
    P.px(x, y, bloomLight);
  }
  P.px(x - 1, bottom - 3, C.leaf);
  P.px(x + 1, bottom - 2, C.leaf);
}

const BLOOMS = ['#ff8fb8', C.gold, C.white, '#b99be6', '#ff6f7d'] as const;

function apiary(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 41);
    backFence(P, 9);
    flowers(P, 2, 13, 42, 20, 30, 7, BLOOMS);
    if (view === 'face') {
      sunflower(P, 7, 6, 22);
      hollyhock(P, 15, 5, 22, '#ff8fb8', '#ffc4d9');
      sunflower(P, 23, 3, 18);
      hollyhock(P, 31, 6, 22, '#ff6f7d', '#ffb0b8');
      sunflower(P, 39, 5, 22);
      hiveBox(P, 2, 17, 11, 15, HIVE_WHITE);
      hiveBox(P, 17, 12, 12, 20, HIVE_YELLOW);
      hiveBox(P, 33, 17, 11, 15, HIVE_WHITE);
    } else {
      sunflower(P, 30, 3, 20);
      hollyhock(P, 37, 5, 22, '#ff8fb8', '#ffc4d9');
      sunflower(P, 43, 6, 22);
      hollyhock(P, 22, 6, 20, '#b99be6', '#dccbf5');
      hiveSide(P, 4, 13, 9, 19, HIVE_YELLOW);
      hiveSide(P, 15, 17, 9, 15, HIVE_WHITE);
      hiveSide(P, 32, 19, 9, 13, HIVE_WHITE);
    }
    flowers(P, 3, 35, 40, 18, 46, view === 'face' ? 3 : 9, BLOOMS);
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// GOAT SHED: a small chalet, rocks and a plank ramp to climb
// -----------------------------------------------

const DUST = ['#d8cc98', '#c4b682', '#e6dcb0'] as const;

function goatRocks(P: Painter, x: number): void {
  rock(P, x + 13, 25, 10, 7);
  rock(P, x + 5, 30, 6, 4);
  rock(P, x + 15, 15, 6, 5);
  P.px(x + 9, 20, C.leaf);
  P.px(x + 10, 20, C.leafLight);
  P.px(x + 20, 27, C.leaf);
}

export function plankRamp(P: Painter, x0: number, y0: number, x1: number, y1: number): void {
  for (let i = 0; i < 4; i++) P.line(x0, y0 + i, x1, y1 + i, i === 0 ? C.woodLight : i === 3 ? C.woodDark : C.wood);
  const steps = Math.abs(x1 - x0);
  for (let s = 2; s < steps; s += 3) {
    const t = s / steps;
    P.px(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t) + 1, C.woodDark);
  }
}

function goatShed(view: View): Sprite {
  return sprite(46, 58, (P) => {
    yard(P, 12, DUST[0], DUST[1], DUST[2], 52);
    backFence(P, 9);
    if (view === 'face') {
      goatRocks(P, 22);
      plankRamp(P, 25, 38, 34, 28);
      // The chalet's gable end: deep slate eaves over a plank wall.
      planks(P, 3, 16, 18, 16);
      tiledGable(P, 12, 2, 15, 0.75, ROOF_SLATE, C.woodLight);
      P.rect(0, 17, 25, 2, ROOF_SLATE[3]);
      P.rect(0, 17, 25, 1, ROOF_SLATE[2]);
      P.rect(4, 19, 16, 1, '#a8743f');
      framedWindow(P, 11, 9, 3, 3, { frame: TIMBER });
      plankDoor(P, 8, 22, 8, 10);
      P.rect(7, 26, 10, 1, C.woodDark);
    } else {
      goatRocks(P, 2);
      plankRamp(P, 20, 38, 12, 28);
      // The chalet's long side: a slate roof and a hay hatch.
      planks(P, 22, 17, 22, 15);
      for (let i = 0; i < 10; i++) {
        const inset = Math.max(0, 5 - i);
        P.rect(20 + inset, 6 + i, 26 - inset, 1, i < 2 ? ROOF_SLATE[0] : ROOF_SLATE[1]);
        if (i % 3 === 2) for (let x = 21 + inset + (i % 2) * 2; x < 46; x += 4) P.rect(x, 6 + i, 3, 1, ROOF_SLATE[2]);
        P.rect(43, 6 + i, 3, 1, ROOF_SLATE[2]);
      }
      P.rect(20, 16, 26, 2, ROOF_SLATE[3]);
      P.rect(20, 16, 26, 1, ROOF_SLATE[2]);
      P.rect(23, 18, 20, 1, '#a8743f');
      P.rect(27, 21, 5, 4, DARK_INSIDE);
      hay(P, 27, 23, 5, 2);
      P.rect(26, 20, 7, 1, TIMBER);
      plankDoor(P, 35, 22, 6, 10);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// DUCK POND: a shallow pond, reeds, a tiny duck house
// -----------------------------------------------

function pondWater(P: Painter, cx: number, cy: number, rx: number, ry: number): void {
  P.ellipse(cx, cy, rx + 1, ry + 1, '#c7b47e');
  P.ellipse(cx, cy, rx, ry, C.waterDark);
  P.ellipse(cx + 1, cy + 1, rx - 1, ry - 1, C.water);
  P.rect(cx - rx + 4, cy - 2, 5, 1, C.waterLight);
  P.rect(cx + 3, cy + 2, 4, 1, C.waterLight);
  P.rect(cx - 3, cy + 4, 3, 1, '#7fbbe8');
  // Lily pads, one in bloom.
  P.rect(cx + rx - 8, cy - 3, 3, 2, C.leaf);
  P.px(cx + rx - 8, cy - 3, C.leafLight);
  P.px(cx + rx - 7, cy - 3, '#ff8fb8');
  P.rect(cx - rx + 5, cy + 2, 2, 1, C.leaf);
}

/** A clump of reeds: blades leaning out from the middle, a few brown cattails. */
function reeds(P: Painter, x: number, y: number, count: number): void {
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const h = 7 + ((i * 5) % 4);
    const lean = Math.sign(i - mid);
    const bx = x + i * 2;
    P.line(bx, y, bx + lean * 2, y - h, i % 2 ? C.leaf : C.leafDark);
    if (i % 2 === 0) {
      P.rect(bx + lean * 2, y - h - 2, 2, 3, C.bark);
      P.px(bx + lean * 2, y - h - 2, '#a87a56');
    } else P.px(bx + lean * 2, y - h, C.leafLight);
  }
}

function duckPond(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 63);
    backFence(P, 9);
    const right = view === 'face';
    pondWater(P, right ? 22 : 24, 43, 19, 9);
    if (right) {
      // The duck house: a tiny gabled hut on stilts, a ramp down to the water.
      P.rect(15, 27, 1, 6, TIMBER);
      P.rect(28, 27, 1, 6, TIMBER);
      planks(P, 14, 19, 16, 9);
      tiledGable(P, 21, 10, 10, 0.85, ROOF_BLUE, C.woodLight);
      P.rect(12, 19, 20, 2, ROOF_BLUE[3]);
      P.rect(12, 19, 20, 1, ROOF_BLUE[2]);
      P.disc(21, 24, 2, DARK_INSIDE);
      P.rect(19, 24, 5, 3, DARK_INSIDE);
      P.disc(21, 15, 1, C.white);
      plankRamp(P, 22, 28, 27, 36);
      reeds(P, 2, 36, 5);
      reeds(P, 36, 33, 4);
      P.rect(41, 24, 1, 5, C.bark);
      P.disc(41, 21, 4, C.leafDark);
      P.disc(40, 20, 3, C.leaf);
      P.px(39, 18, C.leafLight);
    } else {
      P.rect(22, 27, 1, 6, TIMBER);
      P.rect(38, 27, 1, 6, TIMBER);
      planks(P, 21, 20, 20, 8);
      for (let i = 0; i < 9; i++) {
        const inset = Math.max(0, 4 - i);
        P.rect(19 + inset, 11 + i, 24 - inset, 1, i < 2 ? ROOF_BLUE[0] : ROOF_BLUE[1]);
        if (i % 3 === 2) for (let x = 20 + inset; x < 43; x += 4) P.rect(x, 11 + i, 3, 1, ROOF_BLUE[2]);
        P.rect(40, 11 + i, 3, 1, ROOF_BLUE[2]);
      }
      P.rect(19, 20, 24, 1, ROOF_BLUE[3]);
      P.rect(21, 21, 20, 1, '#a8743f');
      P.rect(25, 23, 4, 4, DARK_INSIDE);
      framedWindow(P, 34, 23, 3, 2);
      plankRamp(P, 25, 28, 19, 36);
      reeds(P, 39, 39, 3);
      reeds(P, 2, 41, 4);
      P.rect(6, 23, 1, 5, C.bark);
      P.disc(6, 20, 4, C.leafDark);
      P.disc(5, 19, 3, C.leaf);
      P.px(4, 17, C.leafLight);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// HUTCH: rabbit hutches on legs, wire mesh, a carrot patch
// -----------------------------------------------


function mesh(P: Painter, x: number, y: number, w: number, h: number): void {
  P.rect(x, y, w, h, DARK_INSIDE);
  P.rect(x, y + h - 2, w, 2, '#e9c45a');
  for (let mx = x + 1; mx < x + w; mx += 2) P.rect(mx, y, 1, h, '#c9c3bb');
  for (let my = y + 1; my < y + h; my += 2) P.rect(x, my, w, 1, '#c9c3bb');
  P.px(x + 1, y + 1, C.white);
}

function carrots(P: Painter, x: number, y: number, w: number): void {
  P.rect(x, y, w, 4, C.soil);
  P.rect(x, y, w, 1, C.soilLight);
  P.rect(x, y + 3, w, 1, C.soilDark);
  for (let cx = x + 1; cx < x + w - 1; cx += 3) {
    P.px(cx, y + 1, C.orange);
    P.px(cx + 1, y + 1, C.orangeDark);
    P.px(cx, y - 1, C.leaf);
    P.px(cx + 1, y - 2, C.leafLight);
    P.px(cx + 1, y, C.leafDark);
    P.px(cx - 1, y - 1, C.leafDark);
  }
}

function hutch(view: View): Sprite {
  return sprite(46, 58, (P) => {
    grassYard(P, 12, 84);
    backFence(P, 9);
    if (view === 'face') {
      for (const x of [4, 18, 32]) P.rect(x, 26, 2, 8, TIMBER);
      P.px(4, 26, TIMBER_LIGHT);
      planks(P, 3, 8, 34, 19);
      P.rect(3, 17, 34, 1, C.woodDark);
      mesh(P, 5, 10, 13, 6);
      mesh(P, 20, 19, 15, 6);
      // A nest box with a round hole, a door below it.
      P.disc(27, 13, 2, DARK_INSIDE);
      P.px(26, 12, '#3e2b26');
      plankDoor(P, 7, 19, 8, 7, ROOF_SAGE);
      shingles(P, 1, 2, 38, 6, ROOF_SAGE);
      P.rect(1, 7, 38, 1, ROOF_SAGE[3]);
      P.rect(3, 8, 34, 1, '#a8743f');
      plankRamp(P, 36, 24, 42, 34);
      hay(P, 21, 29, 9, 4);
      carrots(P, 4, 39, 12);
    } else {
      for (const x of [22, 39]) P.rect(x, 26, 2, 8, TIMBER);
      P.px(22, 26, TIMBER_LIGHT);
      planks(P, 21, 6, 20, 21);
      P.rect(21, 16, 20, 1, C.woodDark);
      mesh(P, 25, 9, 12, 6);
      mesh(P, 25, 19, 12, 6);
      for (let x = 19; x < 44; x++) {
        const top = 2 + Math.round((x - 19) * 0.17);
        P.rect(x, top, 1, 5, ROOF_SAGE[1]);
        P.px(x, top, ROOF_SAGE[0]);
        P.px(x, top + 3, ROOF_SAGE[2]);
        P.px(x, top + 4, ROOF_SAGE[3]);
        if ((x - 19) % 4 === 0) P.px(x, top + 2, ROOF_SAGE[2]);
      }
      plankRamp(P, 21, 24, 14, 34);
      hay(P, 26, 29, 9, 4);
      carrots(P, 4, 39, 12);
    }
    sideAndFrontFence(P, 16, 58);
  });
}

// -----------------------------------------------
// ANIMALS: round and cute, facing right (the scene mirrors them); style C of docs/ferme.md 25
// -----------------------------------------------
// Each animal is a pixel map, or a body with a head laid over it. Frame 1 is the idle gesture: the head goes down
// and the eyes close. The letters mean the same thing in every map: L light, w base, s shade, k eye, e eye shine,
// p pink cheek. A rare breed is the same maps with another palette (or its own maps when its colours sit elsewhere).

type Palette = Record<string, string>;
type Rows = readonly string[];

const EYE = OUTLINE;
const SHINE = '#ffffff';
const CHEEK = '#f7a3b0';

/** A w x h drawing: `under` paints first (legs, a tail), then each map at its place. */
function layered(w: number, h: number, pal: Palette, maps: readonly (readonly [number, number, Rows])[], under?: (P: Painter) => void): Sprite {
  return sprite(w, h, (P) => {
    under?.(P);
    for (const [x, y, rows] of maps) P.map(x, y, rows, pal);
  });
}

/** Legs of `width` px from `top` to the bottom row, the last row in `foot`; the back pair in `back`. */
function legs(P: Painter, front: readonly number[], back: readonly number[], top: number, bottom: number, width: number, leg: string, backLeg: string, foot: string): void {
  for (const [xs, col] of [[back, backLeg], [front, leg]] as const) {
    for (const x of xs) {
      P.rect(x, top, width, bottom - top, col);
      P.rect(x, bottom, width, 1, foot);
    }
  }
}

/** The head maps of frame 1: the eyes' top row (shine and pupil) becomes plain face, the bottom row stays as a closed eye. */
function sleepy(rows: Rows, eyeRow: number, face: string): Rows {
  return rows.map((row, i) => (i === eyeRow ? row.replace(/[ek]/g, face) : row));
}

// -----------------------------------------------
// HEN (12 x 11): a ball of feathers, a three-bump comb
// -----------------------------------------------

const HEN_ROWS = [
  [
    '......rr....',
    '.t...LrRrL..',
    'tLt.LLLLLLw.',
    'tLLLLLLLekw.',
    '.tLLLwwwkkwo',
    '.twLLLLwwpwO',
    '.twwsssswwws',
    '..swwwwwwws.',
    '...swwwwss..',
    '....ssss....',
    '.....y.y....',
  ],
  [
    '............',
    '.t....rr....',
    'tLt..LrRrL..',
    'tLLLLLLLLLw.',
    '.tLLLLwwLLw.',
    '.twLLLLwwwww',
    '.twwsssswkkw',
    '..swwwwwwwpo',
    '...swwwwwsO.',
    '....ssss....',
    '.....y.y....',
  ],
] as const;

const HEN_BEAK = { r: '#e0475b', R: '#b4353f', o: '#f2a33a', O: '#d9862a', y: '#f2a33a', k: EYE, e: SHINE, p: CHEEK };
const HEN: Palette = { ...HEN_BEAK, L: '#ffffff', w: '#f4ede2', s: '#d9cab4', t: '#e3d6c2' };
const RED_HEN: Palette = { ...HEN_BEAK, L: '#e8955e', w: '#c8693a', s: '#a4532c', t: '#83401f' };
const GOLDEN_HEN: Palette = { ...HEN_BEAK, L: '#fff1a8', w: C.gold, s: C.goldDark, t: '#e0ae3c', x: SPARKLE };

function hen(frame: 0 | 1, pal: Palette): Sprite {
  const rows: string[] = [...HEN_ROWS[frame]];
  // The golden hen twinkles: two sparkles off her body.
  if (pal.x) {
    rows[0] = rows[0].slice(0, 11) + 'x';
    rows[8] = 'x' + rows[8].slice(1);
  }
  return layered(12, 11, pal, [[0, 0, rows]]);
}

/**
 * The hen in a bonnet (docs/ferme.md 31): a red knitted bonnet with a white pompom instead of her comb, a dark red
 * brim, a blue scarf round her neck. Rows changed from HEN_ROWS, the rest of her as she is.
 */
const BONNET_ROWS: readonly (readonly string[])[] = [
  ['......WW....', '.t...BbBbB..', 'tLt.Lcccccw.', HEN_ROWS[0][3], HEN_ROWS[0][4], '.twLLLLSSpwO', '.twwsssSwwws', ...HEN_ROWS[0].slice(7)],
  [HEN_ROWS[1][0], '......WW....', 'tLt..BbBbB..', 'tLLLLcccccw.', HEN_ROWS[1][4], '.twLLLLwSSww', '.twwssssSkkw', ...HEN_ROWS[1].slice(7)],
];
const BONNET_HEN: Palette = { ...HEN, B: '#e0475b', b: '#ff8a96', c: '#b4353f', W: '#ffffff', S: '#5c9fd6' };

function bonnetHen(frame: 0 | 1): Sprite {
  return layered(12, 11, BONNET_HEN, [[0, 0, BONNET_ROWS[frame]]]);
}

// -----------------------------------------------
// COW (19 x 14): a big head, short legs, spots
// -----------------------------------------------

const COW_BODY = [
  '.LLLLLLLLLL.',
  'LLbbLLLLLLLw',
  'LbbbwwwwbBww',
  'wbbwwwwwbbww',
  'wwwwwwwwwwws',
  'swwwwwwwwwss',
  '.ssssssssss.',
];
const COW_HEAD = [
  '..h....h..',
  '.LLLbbLLw.',
  'ELLbbLLLwE',
  'ELLLLLLLwE',
  '.ekLLLekw.',
  '.kkLLLkkw.',
  '.pmmmmmmp.',
  '.wmnmmnmw.',
  '..mmmmmm..',
];

const HIDE = { L: '#ffffff', w: '#f4ede2', s: '#d9cab4', h: '#f3e6c8', E: '#f5b3b8', m: '#f5b3b8', n: '#b85a72', k: EYE, e: SHINE, p: CHEEK };
const COW: Palette = { ...HIDE, b: '#4a3a3a', B: '#6a5656' };
const PINK_COW: Palette = { ...HIDE, b: '#f48fb1', B: '#ffc4d8' };

function cow(frame: 0 | 1, pal: Palette, face: Rows = COW_HEAD, eyeRow = 4): Sprite {
  const head = frame ? sleepy(face, eyeRow, 'L') : face;
  return layered(19, 14, pal, [[1, 5, COW_BODY], [9, frame ? 4 : 0, head]], (P) => {
    legs(P, [4, 10], [2, 8], 11, 13, 2, pal.w, pal.s, '#5b4a48');
    P.rect(0, 6, 1, 2, pal.s);
    P.rect(0, 8, 1, 2, pal.b);
    P.rect(6, 12, 2, 1, pal.m);
  });
}

// -----------------------------------------------
// SHEEP (17 x 11): a woolly cloud, a soft face
// -----------------------------------------------

const SHEEP_BODY = [
  '.LL.LL.LL...',
  'LwwLwwLwwL..',
  'LwwwwwwwwwL.',
  'wwwwwwwwwwww',
  'swwwwwwwwwww',
  'swwwwwwwwwws',
  '.sswwsswwss.',
  '..ss.ss.ss..',
];
const SHEEP_HEAD = [
  '..LwL..',
  '.LwwwL.',
  'aFFFFFa',
  '.ekFek.',
  '.kkFkk.',
  '.pFFFp.',
  '..FnF..',
];

const SHEEP: Palette = { L: '#ffffff', w: '#f3ece0', s: '#d9cdb9', F: '#c4a59b', a: '#9c7e76', n: '#866a64', k: EYE, e: SHINE, p: CHEEK };
const BLACK_SHEEP: Palette = { L: '#8a7f8c', w: '#665c6a', s: '#4c4352', F: '#4a3f46', a: '#2c2428', n: '#2c2428', k: '#1a1216', e: SHINE, p: '#c98a96' };

/** The Christmas sheep: a red hat pulled down on its wool, white brim and pompom, a red scarf (docs/ferme.md 29). */
const CHRISTMAS_HEAD = ['WRRRR..', '.WWWWW.', ...SHEEP_HEAD.slice(2, 5), '.pFFFp.', '.RFnFR.'];
const CHRISTMAS_SHEEP: Palette = { ...SHEEP, R: '#e0475b', W: '#ffffff' };

function sheep(frame: 0 | 1, pal: Palette, face: readonly string[] = SHEEP_HEAD): Sprite {
  const head = frame ? sleepy(face, 3, 'F') : face;
  return layered(17, 11, pal, [[0, 1, SHEEP_BODY], [10, frame ? 3 : 0, head]], (P) => legs(P, [5, 10], [3, 8], 9, 10, 1, pal.n, pal.a, pal.n));
}

// -----------------------------------------------
// PIG (16 x 11): round and pink, a big snout, a curly tail
// -----------------------------------------------

const PIG_BODY = [
  '.LLLLLLLL..',
  'LLLbbLLLLww',
  'LLwbbwwwwww',
  'wwwwwwwbbww',
  'swwwwwwbbws',
  '.sswwwwwss.',
  '..sssssss..',
];
const PIG_HEAD = [
  'E.....E',
  'EL...LE',
  'LLLLLLw',
  'LekLekw',
  'LkkLkkw',
  'pLmmmLp',
  'wmnmnmw',
  '.smmms.',
];

const PINK = { L: '#ffd3dc', w: '#f7b0bf', s: '#e48aa0', E: '#e07a92', m: '#f08aa2', n: '#b85a72', k: EYE, e: SHINE, p: '#f27a8a' };
const PIG: Palette = { ...PINK, b: PINK.w };
const SPOTTED_PIG: Palette = { ...PINK, b: '#a8673f' };

function pig(frame: 0 | 1, pal: Palette, body: Rows = PIG_BODY, face: Rows = PIG_HEAD): Sprite {
  const head = frame ? sleepy(face, 3, 'L') : face;
  return layered(16, 11, pal, [[1, 3, body], [9, frame ? 3 : 0, head]], (P) => {
    legs(P, [5, 10], [3, 8], 10, 10, 1, pal.s, pal.s, '#8f5a5a');
    // The curly tail.
    P.px(0, 4, pal.s);
    P.px(0, 3, pal.s);
    P.px(1, 2, pal.s);
  });
}

// -----------------------------------------------
// BEE (10 x 8): a striped ball with glassy wings
// -----------------------------------------------

const BEE_ROWS = [
  [
    '..WW.WW...',
    '.WwwWwwW..',
    '..WW.WW...',
    '..ykykyyy.',
    '.yykykyeky',
    'kyykykykky',
    '.yykykyypy',
    '..ykykyy..',
  ],
  [
    '..........',
    '..........',
    '.WWW.WWW..',
    '..ykykyyy.',
    '.yykykyeky',
    'kyykykykky',
    '.yykykyypy',
    '..ykykyy..',
  ],
] as const;

const BEE: Palette = { y: '#f7cf3c', k: '#4a3135', W: '#ffffff', w: '#dff1fb', e: SHINE, p: CHEEK };
const QUEEN_BEE: Palette = { ...BEE, y: '#fbe38a', k: '#c98a2a', c: '#e0a020', C: SPARKLE };

/** Frame 1 flutters the wings. The queen is golden and crowned. */
function bee(frame: 0 | 1, queen: boolean): Sprite {
  const rows: string[] = [...BEE_ROWS[frame]];
  if (queen) {
    rows[1] = rows[1].slice(0, 7) + 'c.c';
    rows[2] = rows[2].slice(0, 7) + 'cCc';
  }
  return layered(10, 8, queen ? QUEEN_BEE : BEE, [[0, 0, rows]]);
}

// -----------------------------------------------
// GOAT (16 x 14): long legs, horns, a beard
// -----------------------------------------------

const GOAT_BODY = [
  '.LLLLLLLL.',
  'LLwwwwwwww',
  'wwwwwwwwww',
  'swwwwwwwws',
  '.ssssssss.',
];
const GOAT_HEAD = [
  '.h....h.',
  '..hLwh..',
  'ELLLLLwE',
  '.ekLekw.',
  '.kkLkkw.',
  '.pLmmLp.',
  '..mnnm..',
  '...bb...',
  '...b....',
];

const GOAT: Palette = { L: '#e8cfac', w: '#d2ad82', s: '#b48d64', h: '#9c958d', E: '#b48d64', m: '#f2cfae', n: '#b85a72', b: '#f6e5c8', f: '#5b4a48', k: EYE, e: SHINE, p: CHEEK };
const SNOW_GOAT: Palette = { L: '#ffffff', w: '#f6f4f0', s: '#d3e4f2', h: '#86c3ea', E: '#d3e4f2', m: '#f6dfe4', n: '#c98a96', b: '#ffffff', f: '#7d9ab3', k: EYE, e: SHINE, p: CHEEK };

/** g and G, when given, colour the front and back legs (the chamois goat's black stockings). */
function goat(frame: 0 | 1, pal: Palette, body: Rows = GOAT_BODY, face: Rows = GOAT_HEAD): Sprite {
  const head = frame ? sleepy(face, 3, 'L') : face;
  return layered(16, 14, pal, [[1, 5, body], [8, frame ? 4 : 0, head]], (P) => {
    legs(P, [4, 9], [2, 7], 10, 13, 1, pal.g ?? pal.w, pal.G ?? pal.s, pal.f);
    P.px(0, 4, pal.L);
    P.px(0, 5, pal.w);
  });
}

// -----------------------------------------------
// DUCK (12 x 10): a cream farm duck, or the colourful mandarin
// -----------------------------------------------

const DUCK_ROWS = [
  [
    '......LLL...',
    '.....LLLLw..',
    '.....LLekwoo',
    'L....LLkkwO.',
    'LL...wwpww..',
    'LwLLLLLwww..',
    'wwLLwwwwwww.',
    'swwsssswwws.',
    '.sswwwwwss..',
    '...o..o.....',
  ],
  [
    '............',
    '............',
    '............',
    'L...........',
    'LL...LLLL...',
    'LwLLLLLLLw..',
    'wwLLwwwkkwoo',
    'swwsssswwpO.',
    '.sswwwwwss..',
    '...o..o.....',
  ],
] as const;
const MANDARIN_ROWS = [
  [
    '......ggg...',
    '.....gggWg..',
    '.....WWekgrr',
    's....OOkkOR.',
    'ss...POOO...',
    'sPOOOPPbbb..',
    'PPOOPPbbbbb.',
    'dPPddddbbbd.',
    '.ddbbbbbdd..',
    '...f..f.....',
  ],
  [
    '............',
    '............',
    '............',
    's...........',
    'ss...gggg...',
    'sPOOOggWgg..',
    'PPOOPPgkkgrr',
    'dPPddddOORR.',
    '.ddbbbbbdd..',
    '...f..f.....',
  ],
] as const;

const DUCK: Palette = { L: '#ffffff', w: '#fff8e4', s: '#e6d9bd', o: '#f7a53a', O: '#d9862a', k: EYE, e: SHINE, p: CHEEK };
const MANDARIN: Palette = { g: '#2f7a55', W: '#fff6e8', r: '#e0475b', R: '#b4353f', O: '#f08a2b', P: '#7a4a7a', b: '#d9935a', d: '#b0703f', s: '#5e4a46', f: '#f2a33a', k: EYE, e: SHINE };

function duck(frame: 0 | 1, rows: readonly (readonly string[])[], pal: Palette): Sprite {
  return layered(12, 10, pal, [[0, 0, rows[frame]]]);
}

// -----------------------------------------------
// RABBIT (12 x 12): sitting, ears up (hanging for the lop)
// -----------------------------------------------

const RABBIT_BODY = [
  '..LLLL..',
  '.LLwwwL.',
  'tLwwwwww',
  'wwwwwwww',
  'swwwwwws',
  '.ss..ss.',
];
const RABBIT_HEAD = [
  '..LE.LE.',
  '..LE.LE.',
  '..LE.LE.',
  '.LLLLLLw',
  'LekLLekw',
  'LkkLLkkw',
  'LpLnnLpw',
  '.wwwwws.',
];
const LOP_HEAD = [
  '........',
  '........',
  '..LLLL..',
  'EEwLLwEE',
  'EekLLekE',
  'EkkLLkkE',
  'EpLnnLpE',
  '.Ewwwws.',
];

const RABBIT: Palette = { L: '#dfc4a3', w: '#c4a07c', s: '#a68260', E: '#f5b3b8', t: '#ffffff', n: '#f08aa2', k: EYE, e: SHINE, p: CHEEK };
const LOP_RABBIT: Palette = { L: '#fff6e8', w: '#f2e2c8', s: '#d9c4a2', E: '#b98a62', t: '#ffffff', n: '#f08aa2', k: EYE, e: SHINE, p: CHEEK };

function rabbit(frame: 0 | 1, pal: Palette, face: Rows = RABBIT_HEAD, extra: readonly (readonly [number, number, Rows])[] = []): Sprite {
  const head = frame ? sleepy(face, 4, 'L') : face;
  return layered(12, 12, pal, [[0, 6, RABBIT_BODY], [4, frame ? 2 : 1, head], ...extra]);
}

// -----------------------------------------------
// LOT 4 KIT: soft coats and curls for the new animals and breeds (docs/ferme.md 30)
// -----------------------------------------------

/** A coat's tones: highlight, light, base, shade, deep. */
type Fur = readonly [string, string, string, string, string];
type Coat = 'curls' | 'ringlets' | 'smooth';

/**
 * A coat over a shape (any letter but '.'), lit from the top left: its top edge in the highlight, the next row and the
 * left edge light, the right edge and the row over the bottom in shade, the bottom row deep. `texture` adds little
 * light curls with a shadow under them (wool, fluff), or bright ringlets (a curly pig). `fur` may change from pixel to
 * pixel (the rainbow sheep's bands).
 */
function coat(P: Painter, x0: number, y0: number, shape: Rows, fur: Fur | ((x: number, y: number) => Fur), texture: Coat = 'curls'): void {
  const inside = (x: number, y: number) => (shape[y]?.[x] ?? '.') !== '.';
  const curl = (x: number, y: number) => y % 2 === 1 && (x + (y % 4 === 1 ? 0 : 2)) % 4 === 0;
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (!inside(x, y)) continue;
      let tone = 2;
      if (!inside(x, y + 1)) tone = 4;
      else if (!inside(x, y - 1)) tone = 0;
      else if (!inside(x, y - 2) || !inside(x - 1, y)) tone = 1;
      else if (!inside(x, y + 2) || !inside(x + 1, y)) tone = 3;
      if (tone > 0 && tone < 4) {
        if (texture === 'curls' && curl(x, y)) tone--;
        else if (texture === 'curls' && curl(x - 1, y - 1) && tone < 3) tone++;
        else if (texture === 'ringlets' && curl(x, y)) tone = 0;
        else if (texture === 'ringlets' && (curl(x - 1, y - 1) || curl(x + 1, y - 1))) tone = 3;
      }
      P.px(x0 + x, y0 + y, (typeof fur === 'function' ? fur(x, y) : fur)[tone]);
    }
  }
}

/** The coat's tones as map letters: c highlight, L light, w base, s shade, d deep. */
function furLetters(fur: Fur): Palette {
  return { c: fur[0], L: fur[1], w: fur[2], s: fur[3], d: fur[4] };
}

/** A tuft of grass at the feet of a grazing animal. */
function tuft(P: Painter, x: number, y: number): void {
  P.px(x, y, C.leaf);
  P.px(x + 1, y, C.leafDark);
  P.px(x + 2, y, C.leaf);
  P.px(x, y - 1, C.leafLight);
  P.px(x + 2, y - 1, C.leafLight);
}

// -----------------------------------------------
// ALPACA (16 x 16): a woolly cream cloud on short legs, a fluffy top knot, banana ears (docs/ferme.md 30)
// -----------------------------------------------

/** Body and neck in one fleece; the head is laid over its top. */
const ALPACA_COAT = [
  '..........#####',
  '.........######',
  '.##.##.##.#####',
  '###############',
  '###############',
  '##############.',
  '##############.',
  '.############..',
];
const ALPACA_FACE = [
  '.E...E.',
  'Ei.c.iE',
  'EiccLiE',
  'wccLLLw',
  'sLLLwws',
  'wekwekw',
  'wkkwkks',
  'pwmmmsp',
  '.smnms.',
];
/** The pink alpaca wears a raspberry flower in her top knot. */
const PINK_ALPACA_FACE = ['.E...E.', 'Ei.x.iE', 'EixXxiE', 'wccxLLw', ...ALPACA_FACE.slice(4)];

const ALPACA_FUR: Fur = ['#ffffff', '#fff6e4', '#f3e2c2', '#e0c9a2', '#cdb088'];
const ALPACA: Palette = { ...furLetters(ALPACA_FUR), E: '#e9d3ac', i: '#f5b3b8', m: '#fff8ee', n: '#7a5a50', f: '#7a5e4a', k: EYE, e: SHINE, p: CHEEK };
const PINK_ALPACA_FUR: Fur = ['#fff4f8', '#ffd9e6', '#fbbcd2', '#f0a4c0', '#de8aaa'];
const PINK_ALPACA: Palette = { ...furLetters(PINK_ALPACA_FUR), E: '#f6c0d4', i: '#ff9ab8', m: '#fff2f6', n: '#a8506a', f: '#a86a7a', x: '#e8457f', X: '#fbe38a', k: EYE, e: SHINE, p: '#f27a8a' };

/** Frame 1 grazes: the head goes down to a tuft of grass, the eyes close. */
function alpaca(frame: 0 | 1, fur: Fur, pal: Palette, face: Rows = ALPACA_FACE): Sprite {
  return sprite(16, 16, (P) => {
    legs(P, [3, 10], [1, 8], 13, 15, 1, fur[2], fur[3], pal.f);
    coat(P, 0, frame ? 8 : 6, frame ? ALPACA_COAT.slice(2) : ALPACA_COAT, fur);
    P.map(9, frame ? 6 : 0, frame ? sleepy(face, 5, 'w') : face, pal);
    if (frame) tuft(P, 12, 15);
  });
}

// -----------------------------------------------
// DONKEY (19 x 14): built like the cow, long ears tipped in dark, a forelock and mane, a pale belly and muzzle
// -----------------------------------------------

const DONKEY_BODY = [
  '.DDDDDDDDDD.',
  'LLLLLLLLXLLw',
  'LwLwwwwwXwww',
  'wwwwwwwwwwws',
  'wbbbbbbbbbss',
  'sbbbbbbbbbsd',
  '.dsbbbbbbsd.',
];
const DONKEY_FACE = [
  '.T.....T.',
  '.Ei...iE.',
  '.Ei...iE.',
  '.EEMMMEE.',
  'MLLLMLLLs',
  'MekLLLeks',
  'MkkLLLkks',
  'pmmmmmmmp',
  '.mmnmnmu.',
  '..mmmuu..',
];
/** The Provence donkey wears a straw hat with a lavender band, its ears through the brim. */
const PROVENCE_FACE = ['.T.YYy.T.', '.EiYYyiE.', '.EivVviE.', 'YYYYYYYyy', ...DONKEY_FACE.slice(4)];

const DONKEY: Palette = {
  L: '#c4bbc2', w: '#a69ca4', s: '#877d86', d: '#6c626b', D: '#c4bbc2', X: '#a69ca4', M: '#594d59', T: '#594d59', E: '#a69ca4', i: '#f2c4cc',
  b: '#ebe5e6', m: '#f7f2ec', u: '#ddd5d6', n: '#6a5560', f: '#4e4048', k: EYE, e: SHINE, p: CHEEK,
};
/** Pale silver, the dark cross on its back (a stripe along the spine and over the shoulders). */
const PROVENCE_DONKEY: Palette = {
  ...DONKEY, L: '#efebee', w: '#d8d2d6', s: '#b5adb3', d: '#968d94', D: '#4a4048', X: '#4a4048', M: '#4a4048', T: '#4a4048', E: '#cfc8cd', i: '#f7d0d8',
  b: '#fbf8f6', m: '#fffcf8', u: '#ebe4e2', n: '#7a6470', Y: '#f5d77a', y: '#d9b04c', v: '#9a7ad8', V: '#c9b0f0',
};

/** Frame 1 grazes: the head down by a tuft, the eyes closed. */
function donkey(frame: 0 | 1, pal: Palette, face: Rows = DONKEY_FACE): Sprite {
  return sprite(19, 14, (P) => {
    legs(P, [4, 10], [2, 8], 11, 13, 2, pal.w, pal.s, pal.f);
    // The rope tail and its dark tuft.
    P.rect(0, 6, 1, 3, pal.s);
    P.rect(0, 9, 1, 2, pal.M);
    P.px(1, 10, pal.M);
    if (frame) tuft(P, 16, 13);
    P.map(1, 5, DONKEY_BODY, pal);
    P.map(10, frame ? 4 : 0, frame ? sleepy(face, 5, 'L') : face, pal);
  });
}

// -----------------------------------------------
// PEACOCK (16 x 14): side on, a crest, its train trailing behind; frame 1 turns to us and fans the whole wheel
// -----------------------------------------------

const PEACOCK_ROWS = [
  '.........c.c.c..',
  '..........bbb...',
  '..........LBBB..',
  '..........WekBoo',
  '..........BkkWO.',
  '...........LBs..',
  '...........LSs..',
  '..........LBSs..',
  '.t........LSBSs.',
  'tTGt...LLwwBSBs.',
  'TGgGTGTLwvwvBSs.',
  'TTTTGgGTwvwvBs..',
  '.ttTTTTTTssss...',
  '....ttt.f..f....',
];
const PEACOCK_FRONT = [
  '.....c.cc.c.....',
  '......bbbb......',
  '.....LBBBBs.....',
  '.....ekBBek.....',
  '.....kkBBkk.....',
  '......LooS......',
  '......LSBs......',
  '.....LBSBBs.....',
  '.....LSBBSs.....',
  '.....LBBSBs.....',
  '.....wSBBSw.....',
  '....wvsBBsvw....',
  '.....wssssw.....',
  '......f..f......',
];

interface PeacockLook {
  pal: Palette;
  /** The fanned wheel's feathers, one colour per ray, from the right. */
  rays: readonly string[];
}

const PEACOCK: PeacockLook = {
  pal: {
    L: '#8fd2f4', B: '#3a8fd6', S: '#56aee8', s: '#2a6aaa', c: '#3a8fd6', b: '#2a6aaa', W: '#ffffff', o: '#e6c08a', O: '#c49a62',
    T: '#4fb06a', t: '#2f7a55', R: '#9ad870', G: '#f7cf3c', g: '#2a4fa8', w: '#c9a26a', v: '#8a6a40', f: '#8a7a7a', k: EYE, e: SHINE,
  },
  rays: ['#4fb06a', '#45a262'],
};
/** The green peafowl: a scaly green and gold neck, a golden crest, a yellow cheek, a bronze wing. */
const GREEN_PEACOCK: PeacockLook = {
  pal: {
    L: '#a8e6a0', B: '#3f9a5a', S: '#b8c84a', s: '#2a6a42', c: '#e0ae3c', b: '#3f9a5a', W: '#f7d65c', o: '#e6c08a', O: '#c49a62',
    T: '#8ac24a', t: '#4f7a2a', R: '#d6e870', G: '#f7cf3c', g: '#2f6a8a', w: '#d09a48', v: '#9a6a2a', f: '#8a7a7a', k: EYE, e: SHINE,
  },
  rays: ['#8ac24a', '#7cb440'],
};
/** The white peacock: pearl white, its wheel shimmering in the palest rainbow, its eyes ghosts of gold and lilac. */
const WHITE_PEACOCK: PeacockLook = {
  pal: {
    L: '#ffffff', B: '#f2f2fa', S: '#ffffff', s: '#d0d4ec', c: '#f2c94c', b: '#e6e9f6', W: '#ffffff', o: '#f6cfa8', O: '#e0b088',
    T: '#f8f8fe', t: '#d6d0f0', R: '#ffffff', G: '#f2c94c', g: '#a890e6', w: '#f6f0e4', v: '#e2d8c4', f: '#c9bcbc', k: EYE, e: SHINE,
  },
  rays: ['#ffcade', '#ffdcb6', '#fff0a4', '#caf0d6', '#cae2ff', '#dccbff'],
};

/**
 * The fanned wheel behind a peacock that faces us: a half ellipse of feather rays over the whole width, a light fringe,
 * dark shafts between the rays, and two rings of eyes (gold around a dark centre).
 */
function wheel(P: Painter, look: PeacockLook): void {
  const { pal, rays } = look;
  const cx = 8;
  const cy = 12;
  const n = 9;
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = (x + 0.5 - cx) / 8;
      const dy = (cy - y - 0.5) / 12;
      const r = Math.hypot(dx, dy);
      if (r > 1.02) continue;
      const ray = (Math.atan2(dy, dx) / Math.PI) * n;
      const edge = ray - Math.floor(ray);
      let col = rays[Math.min(n - 1, Math.floor(ray)) % rays.length];
      if (r > 0.88) col = pal.R;
      else if (r < 0.4) col = pal.t;
      else if (edge < 0.14 && r < 0.84) col = pal.t;
      P.px(x, y, col);
    }
  }
  // The eyes: a dark centre under a gold arch, an outer ring and the ends of an inner one.
  const eyes: (readonly [number, number])[] = [];
  for (let i = 0; i < 7; i++) eyes.push([0.72, (i + 0.5) / 7]);
  for (const a of [0.08, 0.27, 0.73, 0.92]) eyes.push([0.48, a]);
  for (const [ring, turn] of eyes) {
    const x = Math.round(cx - 0.5 + Math.cos(Math.PI * turn) * 8 * ring);
    const y = Math.round(cy - 0.5 - Math.sin(Math.PI * turn) * 12 * ring);
    P.px(x - 1, y, pal.G);
    P.px(x + 1, y, pal.G);
    P.px(x, y - 1, pal.G);
    P.px(x, y, pal.g);
  }
}

function peacock(frame: 0 | 1, look: PeacockLook): Sprite {
  return frame ? layered(16, 14, look.pal, [[0, 0, PEACOCK_FRONT]], (P) => wheel(P, look)) : layered(16, 14, look.pal, [[0, 0, PEACOCK_ROWS]]);
}

// -----------------------------------------------
// RARE BREEDS OF THE LOT 4 (docs/ferme.md 30): each reads at a glance against its kind
// -----------------------------------------------

/** The silkie: a fluffy white pompom, a powder-puff crest over its little face, a turquoise earlobe, feathered feet. */
const SILKIE_BODY = [
  [
    '............',
    '............',
    '.#..........',
    '###.#####...',
    '###########.',
    '.##########.',
    '###########.',
    '.##########.',
    '..########..',
    '...######...',
  ],
  [
    '............',
    '............',
    '............',
    '.#..........',
    '###.##......',
    '###########.',
    '###########.',
    '.##########.',
    '..#########.',
    '...######...',
  ],
] as const;
/** The crest, laid over the body so that its own shade parts it from the face. */
const SILKIE_CREST = [
  ['.....###....', '...#######..', '...########.', '....#######.'],
  ['............', '............', '......###...', '....#######.', '....#######.', '.....######.'],
] as const;
const SILKIE_DETAILS = [
  [
    '............',
    '............',
    '............',
    '............',
    '........ekDo',
    '.......qkkDO',
    '...SS.......',
    '....SSS.....',
    '............',
    '............',
    '...gc..gc...',
  ],
  [
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
    '..........D.',
    '...SS..qkkDo',
    '....SSS....O',
    '............',
    '...gc..gc...',
  ],
] as const;
const SILKIE_FUR: Fur = ['#ffffff', '#ffffff', '#f6f1ea', '#e2d8cc', '#cbbfb0'];
const SILKIE_CREST_FUR: Fur = ['#ffffff', '#ffffff', '#fbf8f4', '#ece4da', '#d6cabb'];
const SILKIE: Palette = { S: SILKIE_FUR[3], D: '#8a5a7e', q: '#5ec8e0', o: '#9a9aae', O: '#74748a', g: '#6a6070', c: '#ffffff', k: EYE, e: SHINE };

function silkie(frame: 0 | 1): Sprite {
  return sprite(12, 11, (P) => {
    coat(P, 0, 0, SILKIE_BODY[frame], SILKIE_FUR);
    coat(P, 0, 0, SILKIE_CREST[frame], SILKIE_CREST_FUR);
    P.map(0, 0, SILKIE_DETAILS[frame], SILKIE);
  });
}

/** The Highland cow: russet and shaggy, a long fringe over the eyes, wide pale horns tipped in dark. */
/** Shaggy locks: light strands down the back, dark ones at the belly, a ragged fringe of hair under it. */
const HIGHLAND_BODY = [
  '.LcLLLcLLcL.',
  'cLLwLcLLwLLw',
  'LwLLwLwLLwLw',
  'wLwwLwwLwwLs',
  'wwfwwfwwfwws',
  'sfwsfwsfwsfs',
  '.f.ff.ff.fs.',
];
const HIGHLAND_FACE = [
  'h.........h',
  'HG.......HG',
  '.HHFfFfFHG.',
  'EEFfFfFfFEE',
  '.FFfFfFfFF.',
  '.FFfFfFfFF.',
  '.FekFfFekF.',
  '.wkkwwwkks.',
  '.pmmmmmmmp.',
  '..mnmmmnm..',
];
const HIGHLAND_FUR: Fur = ['#f8c690', '#e89c60', '#cc7840', '#aa5c2e', '#8a4622'];
const HIGHLAND_COW: Palette = {
  ...furLetters(HIGHLAND_FUR), F: '#f4b472', f: '#c06a34', H: '#fff3da', G: '#e6d2ae', h: '#9a7a5a', E: '#b0602c', m: '#ecbca2', n: '#7a3a2a', k: EYE, e: SHINE, p: CHEEK,
};

function highlandCow(frame: 0 | 1): Sprite {
  return sprite(19, 14, (P) => {
    legs(P, [4, 10], [2, 8], 11, 13, 2, HIGHLAND_FUR[2], HIGHLAND_FUR[3], '#5b4a48');
    // The tail and its shaggy tuft.
    P.rect(0, 6, 1, 3, HIGHLAND_FUR[3]);
    P.rect(0, 9, 1, 2, HIGHLAND_FUR[1]);
    P.px(1, 10, HIGHLAND_FUR[2]);
    P.map(1, 5, HIGHLAND_BODY, HIGHLAND_COW);
    P.map(8, frame ? 4 : 0, frame ? sleepy(HIGHLAND_FACE, 6, 'F') : HIGHLAND_FACE, HIGHLAND_COW);
  });
}

/**
 * The rainbow sheep (legendary): its fleece in rainbow arcs, red over the back down to violet at the belly, a rainbow
 * forelock, a snowy face and golden hooves. Frame 1 grazes and its rainbow ripples by one band.
 */
const RAINBOW_FURS: readonly Fur[] = [
  ['#fff0f4', '#ffd0dd', '#ffadc4', '#f08aa8', '#d86e8e'],
  ['#fff4e6', '#ffdcb8', '#ffc290', '#f0a068', '#d88450'],
  ['#fffbe0', '#fff0a6', '#fbe070', '#e8c450', '#cca838'],
  ['#effff4', '#c8f2d4', '#a2e2b6', '#7cc896', '#5eac7a'],
  ['#eef8ff', '#c8e4fd', '#a2ccf6', '#7aaee6', '#5c90cc'],
  ['#f6f0ff', '#e0d0fb', '#c8b0f2', '#a88cde', '#8c6ec6'],
];
const RAINBOW_FACE = [
  '..123..',
  '.12345.',
  'aFFFFFa',
  '.ekFek.',
  '.kkFkk.',
  '.pFFFp.',
  '..FnF..',
];
const RAINBOW_SHEEP: Palette = {
  F: '#fff6f0', a: '#f7c6d4', n: '#e07a92', k: EYE, e: SHINE, p: CHEEK,
  1: RAINBOW_FURS[0][2], 2: RAINBOW_FURS[2][2], 3: RAINBOW_FURS[4][2], 4: RAINBOW_FURS[5][2], 5: RAINBOW_FURS[3][2],
};

function rainbowSheep(frame: 0 | 1): Sprite {
  const band = (x: number, y: number) => {
    const d = Math.hypot((x - 5.5) / 1.4, y - 8.5);
    return RAINBOW_FURS[(Math.max(0, Math.min(5, Math.floor((8.9 - d) / 1.15))) + frame) % 6];
  };
  return sprite(17, 11, (P) => {
    legs(P, [5, 10], [3, 8], 9, 10, 1, '#9a8aa6', '#7a6a88', C.gold);
    coat(P, 0, 1, SHEEP_BODY, band);
    P.map(10, frame ? 3 : 0, frame ? sleepy(RAINBOW_FACE, 3, 'F') : RAINBOW_FACE, RAINBOW_SHEEP);
  });
}

/** The woolly pig (a Mangalica): blond and covered in curls, woolly ears, a dark snout. */
const WOOLLY_COAT = [
  '.#.##.##.#.',
  '##########.',
  '###########',
  '###########',
  '###########',
  '###########',
  '.#########.',
  '..#######..',
];
const WOOLLY_FACE = [
  'E.....E',
  'Ec...cE',
  'cLcLcLw',
  'LekLekw',
  'LkkLkkw',
  'pLmmmLp',
  'wmnmnmw',
  '.smmms.',
];
const WOOLLY_FUR: Fur = ['#fff5dc', '#fbe2b0', '#f0c47e', '#d9a058', '#b98040'];
const WOOLLY_PIG: Palette = { ...furLetters(WOOLLY_FUR), E: '#d9a058', m: '#b88a88', n: '#5e3e42', k: EYE, e: SHINE, p: '#f27a8a' };

function woollyPig(frame: 0 | 1): Sprite {
  return sprite(16, 11, (P) => {
    legs(P, [5, 10], [3, 8], 10, 10, 1, WOOLLY_FUR[3], WOOLLY_FUR[3], '#4a3a3a');
    P.px(0, 4, WOOLLY_FUR[3]);
    P.px(0, 3, WOOLLY_FUR[2]);
    P.px(1, 2, WOOLLY_FUR[1]);
    coat(P, 1, 2, WOOLLY_COAT, WOOLLY_FUR, 'ringlets');
    P.map(9, frame ? 3 : 0, frame ? sleepy(WOOLLY_FACE, 3, 'L') : WOOLLY_FACE, WOOLLY_PIG);
  });
}

/** The chamois goat: chestnut, a black stripe down the spine and the face, black stripes from the eyes, black belly and stockings. */
const CHAMOIS_BODY = [
  '.DDDDDDDD.',
  'LLLLLLLLLw',
  'wLwwwwwwww',
  'swwwwwwwws',
  '.ssssssss.',
];
const CHAMOIS_FACE = [
  '.h....h.',
  '.HhDDhH.',
  'ELLDDLLE',
  '.ekLLek.',
  '.kkLLkk.',
  '.LDmmDL.',
  '..mnnm..',
  '...bb...',
  '...b....',
];
const CHAMOIS_GOAT: Palette = {
  L: '#eab07a', w: '#c98048', s: '#a0602e', D: '#3a2a28', h: '#7a6a5e', H: '#a89888', E: '#a8622e', m: '#f2c8a0', n: '#7a3a2a', b: '#3a2a28',
  k: EYE, e: SHINE, p: CHEEK,
};

function chamoisGoat(frame: 0 | 1): Sprite {
  return sprite(16, 14, (P) => {
    // Chestnut legs in black stockings, grey hooves.
    legs(P, [4, 9], [2, 7], 10, 13, 1, CHAMOIS_GOAT.w, CHAMOIS_GOAT.s, '#8a7a70');
    for (const x of [2, 4, 7, 9]) P.px(x, 12, CHAMOIS_GOAT.D);
    P.px(0, 4, CHAMOIS_GOAT.D);
    P.px(0, 5, CHAMOIS_GOAT.w);
    P.map(1, 5, CHAMOIS_BODY, CHAMOIS_GOAT);
    P.map(8, frame ? 4 : 0, frame ? sleepy(CHAMOIS_FACE, 3, 'L') : CHAMOIS_FACE, CHAMOIS_GOAT);
  });
}

/** The blue duck (a Blue Swedish): slate blue, a white bib, white tips to its wings, scalloped wing feathers. */
const BLUE_DUCK_ROWS = [
  [
    '......HHH...',
    '.....HHhhh..',
    '.....Hhekhoo',
    'L....hhkkhO.',
    'LL...wwpWs..',
    'LwLLLLLwWWs.',
    'wwLvvLvwWWW.',
    'sWWsvsswwws.',
    '.sswwwwwss..',
    '...o..o.....',
  ],
  [
    '............',
    '............',
    '............',
    'L...........',
    'LL...HHHH...',
    'LwLLLHhhhh..',
    'wwLvvhhkkhoo',
    'sWWsvssWWpO.',
    '.sswwWWWss..',
    '...o..o.....',
  ],
] as const;
const BLUE_DUCK: Palette = { L: '#b3c6de', w: '#8096b6', s: '#5f7294', v: '#6a7fa2', H: '#8ea4c8', h: '#6880a8', W: '#ffffff', o: '#f7a53a', O: '#d9862a', k: EYE, e: SHINE, p: CHEEK };

/** The Easter bunny (legendary): snow white, a lilac bow on an ear, a basket of painted eggs in its paws. */
const EASTER_BODY = [
  '..####..',
  '.######.',
  '########',
  '########',
  '########',
  '.##..##.',
];
const EASTER_FACE = [
  '..LE.LE.',
  '..LE.LE.',
  '..LE.LE.',
  '.cLLLLLw',
  'LekLLekw',
  'LkkLLkkw',
  'LpLnnLpw',
  '.wwwwws.',
];
/** Frame 1: one ear flops over, the eyes close. */
const EASTER_FACE_FLOP = ['..LE....', '..LE.LEE', '..LE.LwE', ...EASTER_FACE.slice(3)];
/** A lilac bow tied on the left ear: two loops, a golden knot. */
const EASTER_BOW = ['X.X', 'XyX', 'x.x'];
const EGG_BASKET = [
  'qQuUv',
  'BbBbB',
  '.BbB.',
];
const EASTER_FUR: Fur = ['#ffffff', '#ffffff', '#f6f2fa', '#e0d8ec', '#c8bcdc'];
const EASTER_BUNNY: Palette = {
  ...furLetters(EASTER_FUR), E: '#ffc4d4', n: '#f08aa2', X: '#9a7ad8', x: '#c9b0f0', y: '#f7cf3c', t: '#ffffff',
  q: '#ff9ec0', Q: '#ffffff', u: '#8fe0b8', U: '#fbe38a', v: '#b4d8fb', B: '#d9a860', b: '#b0803f', k: EYE, e: SHINE, p: CHEEK,
};

function easterBunny(frame: 0 | 1): Sprite {
  return sprite(12, 12, (P) => {
    coat(P, 0, 6, EASTER_BODY, EASTER_FUR, 'smooth');
    P.px(0, 8, EASTER_FUR[0]);
    const top = frame ? 2 : 1;
    P.map(4, top, frame ? sleepy(EASTER_FACE_FLOP, 4, 'L') : EASTER_FACE, EASTER_BUNNY);
    P.map(5, top + 1, EASTER_BOW, EASTER_BUNNY);
    P.map(7, 9, EGG_BASKET, EASTER_BUNNY);
  });
}

// -----------------------------------------------
// THE DRAWINGS BY ID
// -----------------------------------------------

/** Frame 1 is the idle gesture (pecking, grazing, rooting, dabbling...), shown while the animal stands still. */
export function animalArt(id: AnimalId, frame: 0 | 1): Sprite {
  switch (id) {
    case 'chicken': return hen(frame, HEN);
    case 'cow': return cow(frame, COW);
    case 'sheep': return sheep(frame, SHEEP);
    case 'pig': return pig(frame, PIG);
    case 'bee': return bee(frame, false);
    case 'goat': return goat(frame, GOAT);
    case 'duck': return duck(frame, DUCK_ROWS, DUCK);
    case 'rabbit': return rabbit(frame, RABBIT);
    case 'alpaca': return alpaca(frame, ALPACA_FUR, ALPACA);
    case 'donkey': return donkey(frame, DONKEY);
    case 'peacock': return peacock(frame, PEACOCK);
  }
}

/** A rare animal: same canvas size, pose and frames as its kind. */
export function breedArt(id: BreedId, frame: 0 | 1): Sprite {
  switch (id) {
    case 'redHen': return hen(frame, RED_HEN);
    case 'goldenHen': return hen(frame, GOLDEN_HEN);
    case 'pinkCow': return cow(frame, PINK_COW);
    case 'blackSheep': return sheep(frame, BLACK_SHEEP);
    case 'christmasSheep': return sheep(frame, CHRISTMAS_SHEEP, CHRISTMAS_HEAD);
    case 'bonnetHen': return bonnetHen(frame);
    case 'spottedPig': return pig(frame, SPOTTED_PIG);
    case 'queenBee': return bee(frame, true);
    case 'snowGoat': return goat(frame, SNOW_GOAT);
    case 'mandarinDuck': return duck(frame, MANDARIN_ROWS, MANDARIN);
    case 'lopRabbit': return rabbit(frame, LOP_RABBIT, LOP_HEAD);
    case 'silkieHen': return silkie(frame);
    case 'highlandCow': return highlandCow(frame);
    case 'rainbowSheep': return rainbowSheep(frame);
    case 'woollyPig': return woollyPig(frame);
    case 'chamoisGoat': return chamoisGoat(frame);
    case 'blueDuck': return duck(frame, BLUE_DUCK_ROWS, BLUE_DUCK);
    case 'pinkAlpaca': return alpaca(frame, PINK_ALPACA_FUR, PINK_ALPACA, PINK_ALPACA_FACE);
    case 'provenceDonkey': return donkey(frame, PROVENCE_DONKEY, PROVENCE_FACE);
    case 'greenPeacock': return peacock(frame, GREEN_PEACOCK);
    case 'whitePeacock': return peacock(frame, WHITE_PEACOCK);
    case 'easterBunny': return easterBunny(frame);
  }
}
