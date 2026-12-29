import type { ItemId } from './items';

/** The simulation's fixed step: every duration below is a whole number of steps. */
export const STEPS_PER_SECOND = 4;
/** Steps an item takes to cross one belt cell: one cell per second, 60 items per minute. */
export const BELT_STEPS = 4;

export type MachineId = 'drill' | 'smelter';

export interface Recipe {
  inputs: Partial<Record<ItemId, number>>;
  output: ItemId;
  outputCount: number;
  steps: number;
}

export interface Machine {
  name: string;
  recipe: Recipe;
  /** Must stand against the hull. */
  onHull: boolean;
  /** How many the player owns (bought with credits from step 2 on). */
  owned: number;
}

export const MACHINES: Record<MachineId, Machine> = {
  drill: { name: 'Foreuse', recipe: { inputs: {}, output: 'ferrite', outputCount: 1, steps: 16 }, onHull: true, owned: 2 },
  smelter: { name: 'Fonderie', recipe: { inputs: { ferrite: 1 }, output: 'ferriteIngot', outputCount: 1, steps: 16 }, onHull: false, owned: 3 },
};
