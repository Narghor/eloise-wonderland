// Ids are stored in the save: never renamed nor reused, new ones go at the end.
export type ItemId = 'ferrite' | 'ferriteIngot' | 'cuprine' | 'cuprineIngot' | 'plate' | 'wire' | 'rod' | 'circuit' | 'motor';

export interface Item {
  name: string;
  plural: string;
  /** After "il manque". */
  some: string;
  /** Credits one is worth in a contract, before the bonus. */
  value: number;
  /** What one well fed line makes per minute: contracts and the hold are sized from it. */
  perMinute: number;
  /** Level from which contracts may ask for it; none for ores, which are never asked for. */
  askedFrom?: number;
}

export const ITEMS: Record<ItemId, Item> = {
  ferrite: { name: 'Minerai de ferrite', plural: 'minerais de ferrite', some: 'du minerai de ferrite', value: 0.5, perMinute: 15 },
  ferriteIngot: { name: 'Lingot de ferrite', plural: 'lingots de ferrite', some: 'des lingots de ferrite', value: 1, perMinute: 15, askedFrom: 1 },
  cuprine: { name: 'Minerai de cuprine', plural: 'minerais de cuprine', some: 'du minerai de cuprine', value: 0.5, perMinute: 15 },
  cuprineIngot: { name: 'Lingot de cuprine', plural: 'lingots de cuprine', some: 'des lingots de cuprine', value: 1.2, perMinute: 15, askedFrom: 3 },
  plate: { name: 'Plaque', plural: 'plaques', some: 'des plaques', value: 3, perMinute: 7.5, askedFrom: 2 },
  wire: { name: 'Fil', plural: 'fils', some: 'du fil', value: 1.4, perMinute: 15, askedFrom: 3 },
  rod: { name: 'Tige', plural: 'tiges', some: 'des tiges', value: 1.4, perMinute: 15, askedFrom: 5 },
  circuit: { name: 'Circuit', plural: 'circuits', some: 'des circuits', value: 9, perMinute: 7.5, askedFrom: 4 },
  motor: { name: 'Moteur', plural: 'moteurs', some: 'des moteurs', value: 12, perMinute: 7.5, askedFrom: 5 },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
