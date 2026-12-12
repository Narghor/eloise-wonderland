import type { BoosterId, ObstacleId, ProjectId } from './types';

// -----------------------------------------------
// THE LAND (docs/ferme.md 4.1 and 7.5)
// -----------------------------------------------
// A grid of MAP_W x MAP_H tiles, cut in parcels of PARCEL tiles. Parcel index = py * PARCELS_W + px.
// Lot 1 was 24 x 24 (rows 0 to 23); two rows of parcels were added south of it on 05/12 (docs/ferme.md 28): the
// indexes of the first sixteen parcels did not change, so old saves read as they are. Two more rows came on 12/12
// (docs/ferme.md 29): those eight are never sold, the great projects give them (Reward.land). Four more rows came
// with levels 31 to 50 (docs/ferme.md 30): ten sold, six given by the new projects.

export const MAP_W = 24;
export const MAP_H = 72;
export const PARCEL = 6;
export const PARCELS_W = MAP_W / PARCEL;
export const PARCELS_H = MAP_H / PARCEL;
export const PARCEL_COUNT = PARCELS_W * PARCELS_H;
/**
 * The rows of lot 1's map, always meadow; south of them the land is forest until a parcel there touches the farm
 * (farmMap.isOpenLand), so a small farm still sits in its clearing.
 */
export const OPEN_ROWS = 24;

/** How many pieces of land the great projects give in all: with the ladder's and the bank's, they fill the map. */
export const GIVEN_PARCELS = 14;

/** The four parcels of the centre, owned from the start (12 x 12 tiles). */
export const STARTING_PARCELS: readonly number[] = [5, 6, 9, 10];

/** The river bank, east of the stream: opened by the old bridge, then bought like the others. */
export const RIVER_PARCELS: readonly number[] = [7, 11];
export const RIVER_PROJECT: ProjectId = 'bridge';
export const RIVER_PARCEL_PRICE = 1000;

/**
 * The n-th parcel bought (river bank excepted): level needed and price.
 * Ten of them in lot 1; the bank's two come with the bridge. Then the eight of the south (docs/ferme.md 28), one every
 * two levels from 16 to 30, very dear: where the Eloisettes of the late game go (about 600 000 in all).
 */
export const PARCEL_STEPS: readonly { level: number; price: number }[] = [
  { level: 3, price: 100 }, { level: 4, price: 200 }, { level: 6, price: 350 }, { level: 7, price: 550 }, { level: 8, price: 800 },
  { level: 9, price: 1100 }, { level: 10, price: 1500 }, { level: 12, price: 2000 }, { level: 13, price: 2600 }, { level: 15, price: 3300 },
  { level: 16, price: 15000 }, { level: 18, price: 25000 }, { level: 20, price: 40000 }, { level: 22, price: 60000 },
  { level: 24, price: 80000 }, { level: 26, price: 100000 }, { level: 28, price: 125000 }, { level: 30, price: 150000 },
  // Levels 31 to 50 (docs/ferme.md 30): one every two levels, the dearest land of the game.
  { level: 31, price: 175000 }, { level: 33, price: 200000 }, { level: 35, price: 225000 }, { level: 37, price: 250000 },
  { level: 39, price: 275000 }, { level: 41, price: 300000 }, { level: 43, price: 325000 }, { level: 45, price: 350000 },
  { level: 47, price: 375000 }, { level: 49, price: 400000 },
];

/**
 * The stream: it comes in from the east edge above the bank, runs down its west side, and leaves by the east
 * edge below it. Water tiles never take anything; the bridge crosses at BRIDGE_TILES.
 */
export function isWater(x: number, y: number): boolean {
  if (x === 18 && y >= 5 && y <= 18) return true;
  return (y === 5 || y === 18) && x >= 18;
}

export const BRIDGE_TILES: readonly [number, number][] = [[18, 11], [18, 12]];

/**
 * The village road comes up out of the forest from the south along this column and stops at the farm's edge,
 * wherever that edge is (farmMap.gateTile). South, because a phone held upright always shows the farm's south edge.
 * Villagers walk it to fetch their orders, Gaston rides it with the parcels.
 */
export const ROAD_COLUMN = 12;

// -----------------------------------------------
// THE WILD
// -----------------------------------------------

export interface Obstacle {
  id: ObstacleId;
  cost: number;
  xp: number;
  /** Share of the draws of a new parcel. */
  weight: number;
  /** Chance of a surprise, and what it may be. */
  surprise: { chance: number; nuts?: [number, number]; boosters?: BoosterId[] };
}

export const OBSTACLES: readonly Obstacle[] = [
  { id: 'bush', cost: 5, xp: 2, weight: 45, surprise: { chance: 0.3, nuts: [2, 6] } },
  { id: 'stump', cost: 15, xp: 4, weight: 30, surprise: { chance: 0.15, boosters: ['fertilizer'] } },
  { id: 'rock', cost: 25, xp: 5, weight: 18, surprise: { chance: 0.2, boosters: ['fertilizer', 'hourglass'] } },
  { id: 'bigRock', cost: 60, xp: 12, weight: 7, surprise: { chance: 1, boosters: ['hourglass', 'wateringCan', 'helpingHand'] } },
];

export function obstacle(id: ObstacleId): Obstacle {
  return OBSTACLES.find((o) => o.id === id)!;
}

export const STARTING_OBSTACLES = 20;
export const OBSTACLES_PER_PARCEL = 10;
