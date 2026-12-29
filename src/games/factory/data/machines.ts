import type { ItemId } from './items';

/** The simulation's fixed step: every duration below is a whole number of steps. */
export const STEPS_PER_SECOND = 4;
/** Steps an item takes to cross one belt cell: one cell per second, 60 items per minute. */
export const BELT_STEPS = 4;

// Ids are stored in the save: never renamed nor reused, new ones go at the end.
export type MachineId = 'drill' | 'smelter' | 'press' | 'drawer' | 'assembler';
export type RecipeId =
  | 'drillFerrite' | 'smeltFerrite' | 'drillCuprine' | 'smeltCuprine' | 'pressPlate' | 'drawWire' | 'drawRod' | 'assembleCircuit' | 'assembleMotor';

export interface Recipe {
  machine: MachineId;
  inputs: Partial<Record<ItemId, number>>;
  output: ItemId;
  outputCount: number;
  steps: number;
  /** Level that unlocks it. */
  level: number;
}

export interface Machine {
  name: string;
  /** What it does, in the workshop. */
  about: string;
  /** Must stand against the hull. */
  onHull: boolean;
  /** Taken from the reactor while it stands in a room. */
  power: number;
  /** Price of the first one; each next one costs MACHINE_PRICE_GROWTH times more. */
  price: number;
  /** Level that puts it on sale. */
  level: number;
  /** Given at the start. */
  given: number;
}

export const MACHINE_PRICE_GROWTH = 1.3;

export const MACHINES: Record<MachineId, Machine> = {
  drill: { name: 'Foreuse', about: 'Extrait du minerai. Se pose contre le bord de la salle.', onHull: true, power: 2, price: 40, level: 1, given: 1 },
  smelter: { name: 'Fonderie', about: 'Fond un minerai en lingot.', onHull: false, power: 3, price: 50, level: 1, given: 1 },
  press: { name: 'Presse', about: 'Écrase deux lingots de ferrite en une plaque.', onHull: false, power: 3, price: 90, level: 2, given: 0 },
  drawer: { name: 'Tréfileuse', about: 'Un lingot de cuprine donne deux fils. Au niveau 5, un lingot de ferrite donne deux tiges.', onHull: false, power: 3, price: 350, level: 3, given: 0 },
  assembler: { name: 'Assembleuse', about: 'Une plaque et deux fils donnent un circuit. Au niveau 5, deux tiges et trois fils donnent un moteur.', onHull: false, power: 5, price: 1500, level: 4, given: 0 },
};

export const MACHINE_IDS = Object.keys(MACHINES) as MachineId[];

export const RECIPES: Record<RecipeId, Recipe> = {
  drillFerrite: { machine: 'drill', inputs: {}, output: 'ferrite', outputCount: 1, steps: 16, level: 1 },
  smeltFerrite: { machine: 'smelter', inputs: { ferrite: 1 }, output: 'ferriteIngot', outputCount: 1, steps: 16, level: 1 },
  drillCuprine: { machine: 'drill', inputs: {}, output: 'cuprine', outputCount: 1, steps: 16, level: 3 },
  smeltCuprine: { machine: 'smelter', inputs: { cuprine: 1 }, output: 'cuprineIngot', outputCount: 1, steps: 16, level: 3 },
  pressPlate: { machine: 'press', inputs: { ferriteIngot: 2 }, output: 'plate', outputCount: 1, steps: 32, level: 2 },
  drawWire: { machine: 'drawer', inputs: { cuprineIngot: 1 }, output: 'wire', outputCount: 2, steps: 32, level: 3 },
  drawRod: { machine: 'drawer', inputs: { ferriteIngot: 1 }, output: 'rod', outputCount: 2, steps: 32, level: 5 },
  assembleCircuit: { machine: 'assembler', inputs: { plate: 1, wire: 2 }, output: 'circuit', outputCount: 1, steps: 32, level: 4 },
  assembleMotor: { machine: 'assembler', inputs: { rod: 2, wire: 3 }, output: 'motor', outputCount: 1, steps: 32, level: 5 },
};

export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];
