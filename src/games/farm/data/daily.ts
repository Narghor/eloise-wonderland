import type { PlaceableId, Reward } from './types';

// -----------------------------------------------
// THE SMALL TASKS OF THE DAY (docs/ferme.md 7.10)
// -----------------------------------------------
// Three drawn each day among the templates the farm can do; missing a day costs nothing.

export interface DailyTemplate {
  id: string;
  /** Counter key, as quests write it. */
  key: string;
  count: (level: number) => number;
  text: (count: number) => string;
  /** Level needed, and what must stand on the map for the task to be doable. */
  level: number;
  needs?: PlaceableId;
  /** Only while obstacles are left to clear. */
  needsObstacles?: number;
}

export const DAILY_TEMPLATES: readonly DailyTemplate[] = [
  { id: 'harvest', key: 'harvest', level: 1, count: (l) => 10 + 2 * l, text: (n) => `Récolter ${n} cultures` },
  { id: 'sow', key: 'sow', level: 1, count: (l) => 8 + 2 * l, text: (n) => `Semer ${n} champs` },
  { id: 'orders', key: 'order', level: 2, count: (l) => 2 + Math.floor(l / 5), text: (n) => `Servir ${n} commandes` },
  { id: 'produce', key: 'produce', level: 2, needs: 'cookiery', count: (l) => 3 + Math.floor(l / 3), text: (n) => `Fabriquer ${n} produits` },
  { id: 'eggs', key: 'collect:egg', level: 2, needs: 'coop', count: () => 6, text: (n) => `Ramasser ${n} œufs` },
  { id: 'feed', key: 'feed', level: 2, needs: 'coop', count: () => 6, text: (n) => `Nourrir ${n} animaux` },
  { id: 'clear', key: 'clear', level: 2, needsObstacles: 2, count: () => 2, text: (n) => `Dégager ${n} obstacles` },
  { id: 'bread', key: 'produce:bread', level: 4, needs: 'bakery', count: () => 2, text: (n) => `Cuire ${n} pains` },
  { id: 'milk', key: 'collect:milk', level: 6, needs: 'cowshed', count: () => 4, text: (n) => `Ramasser ${n} laits` },
  { id: 'wool', key: 'collect:wool', level: 8, needs: 'sheepfold', count: () => 3, text: (n) => `Ramasser ${n} laines` },
  { id: 'truffles', key: 'collect:truffle', level: 10, needs: 'pigsty', count: () => 2, text: (n) => `Trouver ${n} truffes` },
  { id: 'honey', key: 'collect:honey', level: 12, needs: 'hive', count: () => 2, text: (n) => `Récolter ${n} pots de miel` },
  { id: 'alpacaWool', key: 'collect:alpacaWool', level: 33, needs: 'alpacaPen', count: () => 3, text: (n) => `Tondre ${n} laines d’alpaga` },
  { id: 'donkeyMilk', key: 'collect:donkeyMilk', level: 39, needs: 'donkeyStable', count: () => 3, text: (n) => `Traire ${n} laits d’ânesse` },
  { id: 'peacockFeather', key: 'collect:peacockFeather', level: 46, needs: 'peacockAviary', count: () => 2, text: (n) => `Ramasser ${n} plumes de paon` },
  { id: 'trees', key: 'collect:tree', level: 5, needs: 'hazel', count: () => 2, text: (n) => `Cueillir ${n} arbres` },
];

export const DAILY_TASKS = 3;

/** Each task done, then the chest once the three are. */
export function dailyTaskReward(level: number): Reward {
  return { nuts: 8 * level, xp: 4 * level, boosters: { fertilizer: 1 } };
}

export function dailyChestReward(level: number): Reward {
  return { nuts: 10 * level, parcels: 1, boosters: { hourglass: 1 } };
}
