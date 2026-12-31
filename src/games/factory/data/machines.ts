import type { ItemId } from './items';

/** The simulation's fixed step: every duration below is a whole number of steps. */
export const STEPS_PER_SECOND = 4;
/** Steps an item takes to cross one belt cell: one cell per second, 60 items per minute. */
export const BELT_STEPS = 4;
/** Work a machine does in a step, before its speed upgrades: each one adds SPEED_STEP to it. */
export const BASE_WORK = 10;
export const SPEED_STEP = 1;

// Ids are stored in the save: never renamed nor reused, new ones go at the end.
export type MachineId = 'drill' | 'smelter' | 'press' | 'drawer' | 'assembler' | 'stabilizer';
export type RecipeId =
  | 'drillFerrite' | 'smeltFerrite' | 'drillCuprine' | 'smeltCuprine' | 'pressPlate' | 'drawWire' | 'drawRod' | 'assembleCircuit' | 'assembleMotor'
  | 'drillIce' | 'assembleColdCell' | 'drillVoltite' | 'stabilizeCrystal' | 'assembleBattery' | 'assembleProcessor' | 'assembleThruster'
  | 'pressThin' | 'smeltCold' | 'drawCoil' | 'assembleRodCircuit';

export interface Recipe {
  machine: MachineId;
  inputs: Partial<Record<ItemId, number>>;
  output: ItemId;
  outputCount: number;
  /** Steps it takes at the base speed. */
  steps: number;
  /** The project that unlocks it; none when known from the start. */
  project?: string;
  /** An alternative way to make an item already known: its name. */
  name?: string;
}

export interface Machine {
  name: string;
  /** Its name in a sentence: « la presse », and many of them: « presses ». */
  the: string;
  plural: string;
  /** What it does, in a few words. */
  about: string;
  /** Must stand against the hull. */
  onHull: boolean;
  /** Taken from the reactor while it stands in a room. */
  power: number;
  /** Price of the first one; each next one costs MACHINE_PRICE_GROWTH times more. */
  price: number;
  /** The project that puts it on sale; none when on sale from the start. */
  project?: string;
  /** Given at the start. */
  given: number;
}

export const MACHINE_PRICE_GROWTH = 1.3;

export const MACHINES: Record<MachineId, Machine> = {
  drill: { name: 'Foreuse', the: 'la foreuse', plural: 'foreuses', about: 'Extrait du minerai. Contre un bord.', onHull: true, power: 2, price: 40, given: 1 },
  smelter: { name: 'Fonderie', the: 'la fonderie', plural: 'fonderies', about: 'Fond le minerai en lingots.', onHull: false, power: 3, price: 50, given: 1 },
  press: { name: 'Presse', the: 'la presse', plural: 'presses', about: 'Écrase des lingots en plaques.', onHull: false, power: 3, price: 90, project: 'press', given: 0 },
  drawer: { name: 'Tréfileuse', the: 'la tréfileuse', plural: 'tréfileuses', about: 'Étire des lingots en fils ou en tiges.', onHull: false, power: 3, price: 350, project: 'drawer', given: 0 },
  assembler: { name: 'Assembleuse', the: 'l’assembleuse', plural: 'assembleuses', about: 'Assemble plusieurs pièces en une.', onHull: false, power: 5, price: 1500, project: 'assembler', given: 0 },
  stabilizer: { name: 'Stabilisateur', the: 'le stabilisateur', plural: 'stabilisateurs', about: 'Change la voltite en cristaux.', onHull: false, power: 4, price: 6000, project: 'trip:storm', given: 0 },
};

export const MACHINE_IDS = Object.keys(MACHINES) as MachineId[];

export const RECIPES: Record<RecipeId, Recipe> = {
  drillFerrite: { machine: 'drill', inputs: {}, output: 'ferrite', outputCount: 1, steps: 16 },
  smeltFerrite: { machine: 'smelter', inputs: { ferrite: 1 }, output: 'ferriteIngot', outputCount: 1, steps: 16 },
  drillCuprine: { machine: 'drill', inputs: {}, output: 'cuprine', outputCount: 1, steps: 16, project: 'cuprine' },
  smeltCuprine: { machine: 'smelter', inputs: { cuprine: 1 }, output: 'cuprineIngot', outputCount: 1, steps: 16, project: 'cuprine' },
  pressPlate: { machine: 'press', inputs: { ferriteIngot: 2 }, output: 'plate', outputCount: 1, steps: 32, project: 'press' },
  drawWire: { machine: 'drawer', inputs: { cuprineIngot: 1 }, output: 'wire', outputCount: 2, steps: 32, project: 'drawer' },
  drawRod: { machine: 'drawer', inputs: { ferriteIngot: 1 }, output: 'rod', outputCount: 2, steps: 32, project: 'rods' },
  assembleCircuit: { machine: 'assembler', inputs: { plate: 1, wire: 2 }, output: 'circuit', outputCount: 1, steps: 32, project: 'assembler' },
  assembleMotor: { machine: 'assembler', inputs: { rod: 2, wire: 3 }, output: 'motor', outputCount: 1, steps: 32, project: 'motor' },
  drillIce: { machine: 'drill', inputs: {}, output: 'ice', outputCount: 1, steps: 16, project: 'trip:comet' },
  assembleColdCell: { machine: 'assembler', inputs: { ice: 1, plate: 1 }, output: 'coldCell', outputCount: 1, steps: 32, project: 'trip:comet' },
  drillVoltite: { machine: 'drill', inputs: {}, output: 'voltite', outputCount: 1, steps: 16, project: 'trip:storm' },
  stabilizeCrystal: { machine: 'stabilizer', inputs: { voltite: 2 }, output: 'crystal', outputCount: 1, steps: 32, project: 'trip:storm' },
  assembleBattery: { machine: 'assembler', inputs: { crystal: 1, coldCell: 1 }, output: 'battery', outputCount: 1, steps: 32, project: 'battery' },
  assembleProcessor: { machine: 'assembler', inputs: { circuit: 2, coldCell: 1 }, output: 'processor', outputCount: 1, steps: 32, project: 'processor' },
  assembleThruster: { machine: 'assembler', inputs: { motor: 1, battery: 1, processor: 1 }, output: 'thruster', outputCount: 1, steps: 64, project: 'trip:lighthouse' },
  // Alternatives: each saves something and costs something else.
  pressThin: { machine: 'press', inputs: { ferriteIngot: 3 }, output: 'plate', outputCount: 2, steps: 80, project: 'alt:thin', name: 'Plaque fine' },
  smeltCold: { machine: 'smelter', inputs: { ferrite: 1, ice: 1 }, output: 'ferriteIngot', outputCount: 3, steps: 32, project: 'alt:cold', name: 'Fonte froide' },
  drawCoil: { machine: 'drawer', inputs: { cuprineIngot: 1 }, output: 'wire', outputCount: 3, steps: 64, project: 'alt:coil', name: 'Fil en bobine' },
  assembleRodCircuit: { machine: 'assembler', inputs: { rod: 3, wire: 1 }, output: 'circuit', outputCount: 1, steps: 48, project: 'alt:rods', name: 'Circuit à tiges' },
};

export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];

/** Items made per minute by one machine at this recipe, before speed upgrades. */
export function perMinute(recipe: Recipe): number {
  return (recipe.outputCount * 60 * STEPS_PER_SECOND) / recipe.steps;
}
