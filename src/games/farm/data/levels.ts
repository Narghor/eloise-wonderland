import type { Reward } from './types';

// -----------------------------------------------
// LEVELS (docs/ferme.md 4.6)
// -----------------------------------------------
// Written by hand: the first five levels fall on the first day, then each one takes longer without dragging on.

/**
 * XP to go from level L to L + 1, at index L - 1. Levels 1 to 4 are the first minutes; 5 to 10 doubled on 16/11 (Flo
 * and Eloise, real players, went two to three times faster than the keen profile of the simulator); 10 to 15 are lot 1's
 * x 1.68. Then 16 300 + 550 per level up to 30: Flo wants lot 2 to last about four months for a regular player
 * (docs/ferme.md 19). On 05/12 the uses for eggs, truffles and wool sped the levels from 11 up by 4 to 6 %: levels 11
 * to 14 got 5 % more, levels 16 to 30 are 17 800 + 600 per level (docs/ferme.md 28). Sized for Accro++ (Eloise's real
 * pace), measured with tools/farm-sim (seeds 1 to 4): level 20 on day 27.6, level 30 on day 48; the regular player
 * reaches level 30 on day 115.
 */
export const XP_TABLE: readonly number[] = [
  15, 30, 50, 80, 400, 1100, 1620, 2280, 3200, 2690, 5110, 6540, 7950, 9380,
  ...Array.from({ length: 5 }, (_, i) => 17800 + 600 * i),
  // Levels 20 to 29 half as long again (docs/ferme.md 29): Eloise reached level 20 on day 28; a level every 3 days
  // instead of 2, level 30 around day 57 instead of 47.
  ...Array.from({ length: 10 }, (_, i) => 31200 + 900 * i),
  // Levels 30 to 49 (docs/ferme.md 30): from 40 200 on, each one longer than the one before, so Accro++ reaches
  // level 50 in early May (Flo: "a game that lasts months", and 10 to 15 % more on the last levels).
  ...Array.from({ length: 20 }, (_, i) => Math.round((40200 * 1.105 ** i) / 100) * 100),
];

/** From this level on, Gaston brings a parcel half-way through each level (docs/ferme.md 30): the levels last days. */
export const HALF_PARCEL_FROM = 31;

export const MAX_LEVEL = XP_TABLE.length + 1;

export function xpToNext(level: number): number | null {
  return XP_TABLE[level - 1] ?? null;
}

/** What reaching a level gives, on top of what it opens. */
export function levelReward(level: number): Reward {
  return { nuts: 15 * level, parcels: 1, boosters: { fertilizer: 1, ...(level % 2 === 0 ? { hourglass: 1 } : {}) } };
}

/** Order board places at a level. */
export function orderSlots(level: number): number {
  return level >= 8 ? 6 : level >= 5 ? 5 : level >= 3 ? 4 : 3;
}

/** Eloisettes at the very start. */
export const STARTING_NUTS = 50;
