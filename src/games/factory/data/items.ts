// Ids are stored in the save: never renamed nor reused, new ones go at the end.
export type ItemId =
  | 'ferrite' | 'ferriteIngot' | 'cuprine' | 'cuprineIngot' | 'plate' | 'wire' | 'rod' | 'circuit' | 'motor'
  | 'ice' | 'voltite' | 'crystal' | 'coldCell' | 'battery' | 'processor' | 'thruster';

export interface Item {
  name: string;
  plural: string;
  /** After "il manque". */
  some: string;
  /** Credits one is worth in a contract, before the bonus. Each step of making pays more for the power it takes. */
  value: number;
  /** What one well fed line makes per minute: contracts and the hold are sized from it. */
  perMinute: number;
  /** Ores are never asked for by contracts. */
  ore?: boolean;
  /** Melts once it has gone over this many cells of belt, splitters and crossings included. */
  melts?: number;
  /** Stops on a belt while a belt beside it carries another item. */
  unstable?: boolean;
  /** Refused by the shipping dock: used in the room where it is mined, or not at all. */
  unstored?: boolean;
}

export const ITEMS: Record<ItemId, Item> = {
  ferrite: { name: 'Minerai de ferrite', plural: 'minerais de ferrite', some: 'du minerai de ferrite', value: 0.5, perMinute: 15, ore: true },
  ferriteIngot: { name: 'Lingot de ferrite', plural: 'lingots de ferrite', some: 'des lingots de ferrite', value: 1, perMinute: 15 },
  cuprine: { name: 'Minerai de cuprine', plural: 'minerais de cuprine', some: 'du minerai de cuprine', value: 0.5, perMinute: 15, ore: true },
  cuprineIngot: { name: 'Lingot de cuprine', plural: 'lingots de cuprine', some: 'des lingots de cuprine', value: 1.2, perMinute: 15 },
  plate: { name: 'Plaque', plural: 'plaques', some: 'des plaques', value: 6, perMinute: 7.5 },
  wire: { name: 'Fil', plural: 'fils', some: 'du fil', value: 2, perMinute: 15 },
  rod: { name: 'Tige', plural: 'tiges', some: 'des tiges', value: 2, perMinute: 15 },
  circuit: { name: 'Circuit', plural: 'circuits', some: 'des circuits', value: 15, perMinute: 7.5 },
  motor: { name: 'Moteur', plural: 'moteurs', some: 'des moteurs', value: 18, perMinute: 7.5 },
  ice: { name: 'Glace', plural: 'blocs de glace', some: 'de la glace', value: 0.5, perMinute: 15, ore: true, melts: 8, unstored: true },
  voltite: { name: 'Voltite', plural: 'voltites', some: 'de la voltite', value: 0.5, perMinute: 15, ore: true, unstable: true },
  crystal: { name: 'Cristal', plural: 'cristaux', some: 'des cristaux', value: 5, perMinute: 7.5 },
  coldCell: { name: 'Cartouche froide', plural: 'cartouches froides', some: 'des cartouches froides', value: 12, perMinute: 7.5 },
  battery: { name: 'Batterie', plural: 'batteries', some: 'des batteries', value: 25, perMinute: 7.5 },
  processor: { name: 'Processeur', plural: 'processeurs', some: 'des processeurs', value: 60, perMinute: 7.5 },
  thruster: { name: 'Propulseur', plural: 'propulseurs', some: 'des propulseurs', value: 125, perMinute: 3.75 },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** The distance after which an item melts, by item: read at every step, so kept apart. */
export const MELTS: Partial<Record<ItemId, number>> = Object.fromEntries(ITEM_IDS.filter((id) => ITEMS[id].melts).map((id) => [id, ITEMS[id].melts]));
export const UNSTORED: Partial<Record<ItemId, true>> = Object.fromEntries(ITEM_IDS.filter((id) => ITEMS[id].unstored).map((id) => [id, true]));
export const UNSTABLE: Partial<Record<ItemId, true>> = Object.fromEntries(ITEM_IDS.filter((id) => ITEMS[id].unstable).map((id) => [id, true]));
