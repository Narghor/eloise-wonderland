import { atLevel, type AnimalId, type ItemId, type PenId, type Unlock } from './types';

// -----------------------------------------------
// ANIMALS AND THEIR PENS (docs/ferme.md 7.2)
// -----------------------------------------------
// An animal eats one feed, produces after its time, then waits until collected: it never gets sick nor leaves.

export interface Animal {
  id: AnimalId;
  name: string;
  plural: string;
  /** For the sentences that agree with it: « ta nouvelle poule », « ton nouveau mouton ». */
  feminine: boolean;
  pen: PenId;
  unlock: Unlock;
  /** Price of the first one; each one more costs a quarter more. */
  price: number;
  feed: ItemId;
  minutes: number;
  product: ItemId;
  xp: number;
}

/**
 * The pigs dig for 4 h 30 since 05/12 (3 h before): their truffles piled up unused, two thirds of them past level 20
 * for Accro++. Still one truffle per pig at each collect, with a little more XP (docs/ferme.md 28).
 */
export const ANIMALS: readonly Animal[] = [
  { id: 'chicken', feminine: true, name: 'Poule', plural: 'Poules', pen: 'coop', unlock: atLevel(2), price: 20, feed: 'chickenFeed', minutes: 20, product: 'egg', xp: 1 },
  { id: 'cow', feminine: true, name: 'Vache', plural: 'Vaches', pen: 'cowshed', unlock: atLevel(6), price: 60, feed: 'cowFeed', minutes: 60, product: 'milk', xp: 3 },
  { id: 'sheep', feminine: false, name: 'Mouton', plural: 'Moutons', pen: 'sheepfold', unlock: atLevel(8), price: 80, feed: 'sheepFeed', minutes: 120, product: 'wool', xp: 4 },
  { id: 'pig', feminine: false, name: 'Cochon', plural: 'Cochons', pen: 'pigsty', unlock: atLevel(10), price: 100, feed: 'pigFeed', minutes: 270, product: 'truffle', xp: 7 },
  { id: 'bee', feminine: true, name: 'Colonie d’abeilles', plural: 'Colonies d’abeilles', pen: 'hive', unlock: atLevel(12), price: 120, feed: 'beeFeed', minutes: 180, product: 'honey', xp: 5 },
  { id: 'goat', feminine: true, name: 'Chèvre', plural: 'Chèvres', pen: 'goatShed', unlock: atLevel(16), price: 150, feed: 'goatFeed', minutes: 90, product: 'goatMilk', xp: 3 },
  { id: 'duck', feminine: false, name: 'Canard', plural: 'Canards', pen: 'duckPond', unlock: atLevel(19), price: 170, feed: 'duckFeed', minutes: 150, product: 'feather', xp: 4 },
  { id: 'rabbit', feminine: false, name: 'Lapin', plural: 'Lapins', pen: 'hutch', unlock: atLevel(23), price: 220, feed: 'rabbitFeed', minutes: 240, product: 'angora', xp: 6 },
  // Levels 31 to 50 (docs/ferme.md 30).
  { id: 'alpaca', feminine: false, name: 'Alpaga', plural: 'Alpagas', pen: 'alpacaPen', unlock: atLevel(33), price: 260, feed: 'alpacaFeed', minutes: 180, product: 'alpacaWool', xp: 6 },
  { id: 'donkey', feminine: true, name: 'Ânesse', plural: 'Ânesses', pen: 'donkeyStable', unlock: atLevel(39), price: 300, feed: 'donkeyFeed', minutes: 150, product: 'donkeyMilk', xp: 5 },
  { id: 'peacock', feminine: false, name: 'Paon', plural: 'Paons', pen: 'peacockAviary', unlock: atLevel(46), price: 380, feed: 'peacockFeed', minutes: 300, product: 'peacockFeather', xp: 8 },
];

export const ANIMAL_IDS = ANIMALS.map((a) => a.id);

export function animal(id: AnimalId): Animal {
  return ANIMALS.find((a) => a.id === id)!;
}

export function animalOfPen(pen: PenId): Animal {
  return ANIMALS.find((a) => a.pen === pen)!;
}

export function animalPrice(a: Animal, owned: number): number {
  return Math.round(a.price * (1 + 0.25 * owned));
}

/** Animals one pen holds. */
export const PEN_CAPACITY: Record<PenId, number> = { coop: 6, cowshed: 5, sheepfold: 5, pigsty: 5, hive: 4, goatShed: 5, duckPond: 6, hutch: 6, alpacaPen: 5, donkeyStable: 5, peacockAviary: 4 };

/**
 * Bigger pens (docs/ferme.md 30): per kind of animal, each step adds a place to every pen of that kind, so the farm
 * grows without taking more ground. A step costs `priceFactor` times the pen's price, from its level (and never before
 * the animal itself).
 */
export const PEN_STEPS: readonly { level: number; priceFactor: number }[] = [
  { level: 33, priceFactor: 50 },
  { level: 41, priceFactor: 130 },
];

/** Animals a pen holds once its kind has taken `steps` steps. */
export function penCapacity(pen: PenId, steps: number): number {
  return PEN_CAPACITY[pen] + steps;
}
