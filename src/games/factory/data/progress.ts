import type { ItemId } from './items';

// The pace of the game: levels, reactor, hold, contracts, tiers. First values, set with the simulator at step 3.

/** Experience to reach each level, from level 1. A contract gives as much as its items are worth. */
export const LEVEL_XP = [0, 60, 900, 4500, 80_000];
/** Told when the level is reached. */
export const LEVEL_NEWS: Record<number, string> = {
  2: 'La presse est en vente à l’Atelier. Le répartiteur et le croisement de tapis sont offerts : ils t’attendent dans « Aménager ».',
  3: 'Nouveau minerai : la cuprine. Touche une foreuse, puis l’image du minerai bleu-vert. Sur la fonderie qui le reçoit, touche l’image du lingot orange. La tréfileuse est en vente à l’Atelier.',
  4: 'L’assembleuse est en vente à l’Atelier : elle fabrique des circuits avec des plaques et des fils.',
  5: 'Nouvelles fabrications : touche une tréfileuse puis l’image des tiges, ou une assembleuse puis l’image du moteur.',
};
export const JUNCTION_LEVEL = 2;

export interface ReactorStage {
  power: number;
  /** What the works to reach this stage ask for. */
  credits: number;
  items: Partial<Record<ItemId, number>>;
}

export const REACTOR: ReactorStage[] = [
  { power: 10, credits: 0, items: {} },
  { power: 22, credits: 500, items: { plate: 250 } },
  { power: 40, credits: 30_000, items: { circuit: 5000, plate: 4000 } },
];

/** Minutes of one line's production the hold keeps of each item, by level: nine hours from level 4 on. */
export const HOLD_MINUTES = [120, 240, 420, 540, 660];

/** Minutes of one line's production a contract asks for, by level. */
export const CONTRACT_MINUTES: [number, number][] = [[2, 4], [8, 20], [15, 40], [30, 90], [40, 120]];
/** Contracts pay this much over the value of their items. */
export const CONTRACT_BONUS = 1.2;
/** Share of contracts that ask for two items, from level 3. */
export const DOUBLE_SHARE = 0.35;
/** The very first contracts, so the first minutes are the same for everyone. */
export const FIRST_CONTRACTS = [15, 30, 45];

/** Coins of the site: per contract, and at most per day (as the leaves game). */
export const COINS_PER_CONTRACT = 3;
export const DAILY_COINS = 40;

/** A tier is done once its item comes in by itself at this pace, without drawing anything from the hold. */
export interface Tier {
  id: string;
  name: string;
  item: ItemId;
  perMinute: number;
  level: number;
  credits: number;
}

export const TIERS: Tier[] = [
  { id: 'ingot', name: 'Premiers lingots', item: 'ferriteIngot', perMinute: 14, level: 1, credits: 40 },
  { id: 'plate', name: 'Ferrite automatisée', item: 'plate', perMinute: 7, level: 2, credits: 150 },
  { id: 'wire', name: 'Cuprine automatisée', item: 'wire', perMinute: 14, level: 3, credits: 500 },
  { id: 'circuit', name: 'Circuits automatisés', item: 'circuit', perMinute: 7, level: 4, credits: 4000 },
  { id: 'motor', name: 'Moteurs automatisés', item: 'motor', perMinute: 7, level: 5, credits: 12_000 },
];

export const OFFLINE_HOURS = 10;
