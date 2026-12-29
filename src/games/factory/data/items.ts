// Ids are meant to be stored in the save of the next step: never renamed nor reused.
export type ItemId = 'ferrite' | 'ferriteIngot';

export interface Item {
  name: string;
  /** After "il manque": "du minerai de ferrite". */
  some: string;
}

export const ITEMS: Record<ItemId, Item> = {
  ferrite: { name: 'Minerai de ferrite', some: 'du minerai de ferrite' },
  ferriteIngot: { name: 'Lingot de ferrite', some: 'des lingots de ferrite' },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
