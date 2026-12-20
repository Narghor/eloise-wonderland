import type { AnimalId, BoosterId, BreedId, DecorId, DecorStyleId, Rarity, StyleId } from './types';

// -----------------------------------------------
// GASTON'S PARCELS: the surprise of the farm (docs/ferme.md 13)
// -----------------------------------------------
// A parcel arrives in the mailbox every few hours, and comes with levels and the daily chest. Opening one draws a
// rarity, then a prize of that rarity. Treasures (decorations and rare animals) are found nowhere else and fill
// the album. Parcels are only earned by playing, never bought: the farm must not be bought.

export const PARCEL_EVERY_MINUTES = 240;
/** The mailbox holds this many parcels from Gaston's rounds; gifts (levels, chest) always fit. */
export const MAILBOX_SIZE = 3;
/** At most this many parcels in a row without a rare or better: the next one is at least rare. */
export const PITY = 10;

export const RARITIES: readonly { id: Rarity; name: string; weight: number }[] = [
  { id: 'common', name: 'Commun', weight: 62 },
  { id: 'rare', name: 'Rare', weight: 28 },
  { id: 'epic', name: 'Épique', weight: 8.5 },
  { id: 'legendary', name: 'Légendaire', weight: 1.5 },
];

export function rarityName(id: Rarity): string {
  return RARITIES.find((r) => r.id === id)!.name;
}

/** One prize. `nuts` scale with the level: a parcel stays worth opening all game long. */
export type Prize =
  | { kind: 'nuts'; perLevel: number; base: number }
  | { kind: 'boosters'; boosters: Partial<Record<BoosterId, number>> }
  | { kind: 'decor'; decor: DecorId }
  | { kind: 'breed'; breed: BreedId }
  /** A building style: once found, every building may wear it, and it never comes again. */
  | { kind: 'style'; style: StyleId }
  /** A decoration style: once found, every copy of its decoration may wear it; it only comes once that decoration is sold. */
  | { kind: 'decorStyle'; style: DecorStyleId };

export const PRIZES: Record<Rarity, readonly Prize[]> = {
  common: [
    { kind: 'nuts', base: 20, perLevel: 10 },
    { kind: 'boosters', boosters: { fertilizer: 2 } },
    { kind: 'boosters', boosters: { helpingHand: 1 } },
    { kind: 'boosters', boosters: { hourglass: 1 } },
  ],
  rare: [
    { kind: 'boosters', boosters: { wateringCan: 1 } },
    { kind: 'boosters', boosters: { hourglass: 2, fertilizer: 2 } },
    { kind: 'decor', decor: 'gnome' },
    { kind: 'decor', decor: 'hayBales' },
    { kind: 'decor', decor: 'teaTable' },
    { kind: 'style', style: 'cherry' },
    // Lot 3 (docs/ferme.md 27): each comes once its decoration is sold at the player's level (farmParcels.isPrizeOpen).
    { kind: 'decorStyle', style: 'blueRoses' },
    { kind: 'decorStyle', style: 'faiencePot' },
    { kind: 'decorStyle', style: 'parrotTulips' },
    { kind: 'decorStyle', style: 'gingerbreadBirdhouse' },
    { kind: 'decorStyle', style: 'moonHydrangeas' },
    { kind: 'decorStyle', style: 'rainbowParasol' },
    // Levels 31 to 50 (docs/ferme.md 30): Flo asked for many more treasures to find, looks above all.
    { kind: 'decor', decor: 'mushroomHouse' },
    { kind: 'decor', decor: 'hedgehogs' },
    { kind: 'decor', decor: 'owlStump' },
    { kind: 'style', style: 'peach' },
    { kind: 'style', style: 'mint' },
    { kind: 'decorStyle', style: 'starTrampoline' },
    { kind: 'decorStyle', style: 'whiteWisteria' },
    { kind: 'decorStyle', style: 'whiteSakura' },
    { kind: 'decorStyle', style: 'autumnWillow' },
    { kind: 'decorStyle', style: 'rainbowBouncy' },
    { kind: 'decorStyle', style: 'rainbowHammock' },
  ],
  epic: [
    { kind: 'decor', decor: 'flowerArch' },
    { kind: 'decor', decor: 'swing' },
    { kind: 'breed', breed: 'redHen' },
    { kind: 'breed', breed: 'pinkCow' },
    // Lot 2: each comes once its kind is unlocked (farmParcels.isPrizeOpen).
    { kind: 'breed', breed: 'blackSheep' },
    { kind: 'breed', breed: 'spottedPig' },
    { kind: 'breed', breed: 'snowGoat' },
    { kind: 'breed', breed: 'mandarinDuck' },
    { kind: 'breed', breed: 'lopRabbit' },
    { kind: 'style', style: 'icing' },
    { kind: 'style', style: 'winter' },
    { kind: 'decorStyle', style: 'lovebirdBench' },
    { kind: 'decorStyle', style: 'fairyLantern' },
    { kind: 'decorStyle', style: 'pinkMarbleBirdBath' },
    { kind: 'decorStyle', style: 'flowerSwing' },
    // Levels 31 to 50 (docs/ferme.md 30).
    { kind: 'decor', decor: 'rockingHorse' },
    { kind: 'decor', decor: 'teddyPicnic' },
    { kind: 'decor', decor: 'fairyRing' },
    { kind: 'breed', breed: 'silkieHen' },
    { kind: 'breed', breed: 'highlandCow' },
    { kind: 'breed', breed: 'woollyPig' },
    { kind: 'breed', breed: 'chamoisGoat' },
    { kind: 'breed', breed: 'blueDuck' },
    { kind: 'breed', breed: 'pinkAlpaca' },
    { kind: 'breed', breed: 'provenceDonkey' },
    { kind: 'breed', breed: 'greenPeacock' },
    { kind: 'style', style: 'candy' },
    { kind: 'style', style: 'starry' },
    { kind: 'decorStyle', style: 'goldenFrogs' },
    { kind: 'decorStyle', style: 'blackSwans' },
    { kind: 'decorStyle', style: 'pumpkinCarriage' },
    { kind: 'decorStyle', style: 'circusRoulotte' },
  ],
  legendary: [
    { kind: 'decor', decor: 'fountain' },
    { kind: 'breed', breed: 'goldenHen' },
    { kind: 'breed', breed: 'queenBee' },
    { kind: 'style', style: 'golden' },
    { kind: 'decorStyle', style: 'wishingWell' },
    { kind: 'decorStyle', style: 'lotusPond' },
    // Levels 31 to 50 (docs/ferme.md 30).
    { kind: 'decor', decor: 'rainbowFountain' },
    { kind: 'breed', breed: 'rainbowSheep' },
    { kind: 'style', style: 'rainbow' },
    { kind: 'decorStyle', style: 'rainbowUnicorn' },
    { kind: 'decorStyle', style: 'fairyTreehouse' },
  ],
};

// -----------------------------------------------
// RARE ANIMALS
// -----------------------------------------------

export interface Breed {
  id: BreedId;
  name: string;
  animal: AnimalId;
  rarity: Rarity;
  /** Chance that a collect gives one product more for this animal. */
  bonusChance: number;
}

export const BREEDS: readonly Breed[] = [
  { id: 'redHen', name: 'Poule rousse', animal: 'chicken', rarity: 'epic', bonusChance: 0.3 },
  { id: 'pinkCow', name: 'Vache à taches roses', animal: 'cow', rarity: 'epic', bonusChance: 0.3 },
  { id: 'goldenHen', name: 'Poule dorée', animal: 'chicken', rarity: 'legendary', bonusChance: 0.5 },
  { id: 'blackSheep', name: 'Mouton noir', animal: 'sheep', rarity: 'epic', bonusChance: 0.3 },
  { id: 'spottedPig', name: 'Cochon tacheté', animal: 'pig', rarity: 'epic', bonusChance: 0.3 },
  { id: 'queenBee', name: 'Reine des abeilles', animal: 'bee', rarity: 'legendary', bonusChance: 0.5 },
  { id: 'snowGoat', name: 'Chèvre des neiges', animal: 'goat', rarity: 'epic', bonusChance: 0.3 },
  { id: 'mandarinDuck', name: 'Canard mandarin', animal: 'duck', rarity: 'epic', bonusChance: 0.3 },
  { id: 'lopRabbit', name: 'Lapin bélier', animal: 'rabbit', rarity: 'epic', bonusChance: 0.3 },
  // Never in a parcel: the Christmas market gives it (data/projects.ts).
  { id: 'christmasSheep', name: 'Mouton de Noël', animal: 'sheep', rarity: 'legendary', bonusChance: 0.5 },
  // Never in a parcel: the skating rink gives it (docs/ferme.md 31).
  { id: 'bonnetHen', name: 'Poule à bonnet', animal: 'chicken', rarity: 'legendary', bonusChance: 0.5 },
  // Levels 31 to 50 (docs/ferme.md 30): nine in the parcels, then the castle's and Easter's (never in a parcel).
  { id: 'silkieHen', name: 'Poule soie', animal: 'chicken', rarity: 'epic', bonusChance: 0.3 },
  { id: 'highlandCow', name: 'Vache des Highlands', animal: 'cow', rarity: 'epic', bonusChance: 0.3 },
  { id: 'rainbowSheep', name: 'Mouton arc-en-ciel', animal: 'sheep', rarity: 'legendary', bonusChance: 0.5 },
  { id: 'woollyPig', name: 'Cochon laineux', animal: 'pig', rarity: 'epic', bonusChance: 0.3 },
  { id: 'chamoisGoat', name: 'Chèvre chamoisée', animal: 'goat', rarity: 'epic', bonusChance: 0.3 },
  { id: 'blueDuck', name: 'Canard bleu', animal: 'duck', rarity: 'epic', bonusChance: 0.3 },
  { id: 'pinkAlpaca', name: 'Alpaga rose', animal: 'alpaca', rarity: 'epic', bonusChance: 0.3 },
  { id: 'provenceDonkey', name: 'Ânesse de Provence', animal: 'donkey', rarity: 'epic', bonusChance: 0.3 },
  { id: 'greenPeacock', name: 'Paon vert', animal: 'peacock', rarity: 'epic', bonusChance: 0.3 },
  { id: 'whitePeacock', name: 'Paon blanc', animal: 'peacock', rarity: 'legendary', bonusChance: 0.5 },
  { id: 'easterBunny', name: 'Lapin de Pâques', animal: 'rabbit', rarity: 'legendary', bonusChance: 0.5 },
];

export const BREED_IDS = BREEDS.map((b) => b.id);

export function breed(id: BreedId): Breed {
  return BREEDS.find((b) => b.id === id)!;
}

// -----------------------------------------------
// THE ALBUM: every treasure, in the order shown
// -----------------------------------------------

export type TreasureId = DecorId | BreedId | StyleId | DecorStyleId;

/** The treasure a prize holds, or null for Eloisettes and boosters. */
export function treasureOf(p: Prize): TreasureId | null {
  return p.kind === 'decor' ? p.decor : p.kind === 'breed' ? p.breed : p.kind === 'style' || p.kind === 'decorStyle' ? p.style : null;
}

/**
 * The level from which a treasure of levels 31 to 50 may come in a parcel (docs/ferme.md 30, Flo's 12/12: Eloise loves
 * to unlock, so the hunt lasts until level 50, the legendaries last). Without it, two thirds of them came in the two
 * weeks after the update. A rare animal also waits for its kind, a decoration style for its decoration
 * (farmParcels.treasureLevel); the ones those already spread out are not listed.
 */
export const TREASURE_LEVEL: Partial<Record<TreasureId, number>> = {
  mushroomHouse: 31,
  peach: 31,
  highlandCow: 32,
  rainbowHammock: 32,
  hedgehogs: 33,
  silkieHen: 34,
  mint: 34,
  rockingHorse: 35,
  owlStump: 36,
  woollyPig: 36,
  circusRoulotte: 37,
  chamoisGoat: 38,
  teddyPicnic: 39,
  candy: 40,
  blueDuck: 41,
  pumpkinCarriage: 41,
  // The legendaries come last, with two epics among them so that the long levels 45 to 50 still hold a find.
  fairyTreehouse: 43,
  rainbowFountain: 44,
  fairyRing: 45,
  rainbowSheep: 46,
  rainbow: 47,
  starry: 48,
};

export const TREASURES: readonly { id: TreasureId; rarity: Rarity }[] = (['rare', 'epic', 'legendary'] as const).flatMap((rarity) =>
  PRIZES[rarity].flatMap((p): { id: TreasureId; rarity: Rarity }[] => {
    const id = treasureOf(p);
    return id ? [{ id, rarity }] : [];
  }),
);
