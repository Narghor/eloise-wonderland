import type { ItemId } from './items';

// The pace of the game outside the projects: contracts, coins, automation goals. Set with tools/factory-sim.mjs.

/**
 * Minutes of one line's production a contract asks for, by stage: the number of projects done that brought a new
 * machine, recipe or room. The last entry holds for every stage beyond.
 */
export const CONTRACT_MINUTES: [number, number][] = [[1, 2], [2, 5], [6, 15], [10, 25], [20, 60], [30, 90], [40, 120], [50, 150]];
/** Contracts pay this much over the value of their items. */
export const CONTRACT_BONUS = 1.2;
/** Share of contracts that ask for two items, once three kinds can be asked. */
export const DOUBLE_SHARE = 0.35;
/** The very first contracts, so the first minutes are the same for everyone. */
export const FIRST_CONTRACTS = [10, 20, 30];
/** Once the guide unlocks the press, the last contract asks for these plates: the credits of the next steps. */
export const GUIDE_PLATES = 10;

/** Coins of the site: per contract, and at most per day (as the leaves game). */
export const COINS_PER_CONTRACT = 3;
export const DAILY_COINS = 40;

/** A goal is reached once its item comes in by itself at this pace, without drawing anything from the hold. */
export interface Tier {
  id: string;
  name: string;
  item: ItemId;
  perMinute: number;
  credits: number;
}

export const TIERS: Tier[] = [
  { id: 'ingot', name: 'Premiers lingots', item: 'ferriteIngot', perMinute: 14, credits: 40 },
  { id: 'plate', name: 'Plaques en continu', item: 'plate', perMinute: 7, credits: 150 },
  { id: 'wire', name: 'Fils en continu', item: 'wire', perMinute: 14, credits: 500 },
  { id: 'circuit', name: 'Circuits en continu', item: 'circuit', perMinute: 7, credits: 4000 },
  { id: 'motor', name: 'Moteurs en continu', item: 'motor', perMinute: 7, credits: 12_000 },
  { id: 'coldCell', name: 'Cartouches en continu', item: 'coldCell', perMinute: 7, credits: 15_000 },
  { id: 'plate30', name: 'Pluie de plaques', item: 'plate', perMinute: 30, credits: 20_000 },
  { id: 'crystal', name: 'Cristaux en continu', item: 'crystal', perMinute: 7, credits: 20_000 },
  { id: 'circuit20', name: 'Circuits à la chaîne', item: 'circuit', perMinute: 20, credits: 50_000 },
  { id: 'battery', name: 'Batteries en continu', item: 'battery', perMinute: 7, credits: 50_000 },
  { id: 'motor15', name: 'Moteurs à la chaîne', item: 'motor', perMinute: 15, credits: 80_000 },
  { id: 'processor', name: 'Processeurs en continu', item: 'processor', perMinute: 5, credits: 100_000 },
  { id: 'battery15', name: 'Batteries à la chaîne', item: 'battery', perMinute: 15, credits: 200_000 },
  { id: 'thruster', name: 'Propulseurs en continu', item: 'thruster', perMinute: 3, credits: 300_000 },
  { id: 'thruster8', name: 'Propulseurs à la chaîne', item: 'thruster', perMinute: 8, credits: 1_000_000 },
];

export const OFFLINE_HOURS = 10;
