import type { FishId } from './types';

// -----------------------------------------------
// FISHING (docs/ferme.md 29): the pond the lake's project gives
// -----------------------------------------------
// Fish come back on their own, up to a full pond, and wait for ever. A fish missed is not lost: it stays in the water.

export interface Fish {
  id: FishId;
  name: string;
  weight: number;
  xp: number;
  /** The golden fish goes back to the water and leaves this share of an average order, in percent. */
  orderPercent?: number;
  /** Said in the fishing book. */
  note: string;
}

export const FISH: readonly Fish[] = [
  { id: 'perch', name: 'Perche', weight: 52, xp: 4, note: 'Gourmande, elle mord à tout.' },
  { id: 'trout', name: 'Truite', weight: 30, xp: 7, note: 'Elle aime l’eau fraîche de l’ombre.' },
  { id: 'crayfish', name: 'Écrevisse', weight: 14, xp: 10, note: 'Elle pince, mais elle est délicieuse.' },
  { id: 'goldenFish', name: 'Poisson doré', weight: 4, xp: 25, orderPercent: 300, note: 'Il repart toujours à l’eau, et laisse un trésor.' },
];

export const FISH_IDS = FISH.map((f) => f.id);

export function fish(id: FishId): Fish {
  return FISH.find((f) => f.id === id)!;
}

/** The pond holds this many fish, and one comes back every FISH_MINUTES. */
export const POND_SIZE = 8;
export const FISH_MINUTES = 30;
