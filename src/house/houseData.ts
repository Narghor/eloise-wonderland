import type { Look } from '../companion/companionSave';
import { STORIES, type Story } from './houseStories';
import { planks } from './houseStyle';

// -----------------------------------------------
// ROOMS
// -----------------------------------------------
// The house is a doll's house seen from the front: two floors, the attic under the roof, the cellar under the ground,
// the garden beside them.

export type RoomId =
  | 'living'
  | 'kitchen'
  | 'cafe'
  | 'garden'
  | 'bedroom'
  | 'library'
  | 'greenhouse'
  | 'atelier'
  | 'bathroom'
  | 'playroom'
  | 'cinema'
  | 'ballroom';

export interface Room {
  id: RoomId;
  name: string;
  /** 0 for the ground floor, 2 for the attic, -1 for the cellar. */
  floor: number;
  /** Coins to open it; 0 for the rooms given at the start. */
  price: number;
  wall: string;
  ground: string;
}

export const ROOMS: Room[] = [
  { id: 'living', name: 'Salon', floor: 0, price: 0, wall: 'repeating-linear-gradient(90deg, #fde8ef 0 22px, #fbdde8 22px 44px)', ground: planks('#e6c393', '#d0a873', '#f0d3a6') },
  { id: 'kitchen', name: 'Cuisine', floor: 0, price: 0, wall: 'repeating-linear-gradient(0deg, #fff6e0 0 18px, #f6ead0 18px 20px)', ground: planks('#d9b48a', '#c09a6e', '#e6c59f') },
  { id: 'cafe', name: 'Café', floor: 0, price: 0, wall: 'repeating-linear-gradient(90deg, #fbe3d0 0 26px, #f6d6bf 26px 28px)', ground: planks('#9a6a48', '#7f5438', '#ad7d5a') },
  { id: 'garden', name: 'Jardin', floor: 0, price: 0, wall: 'linear-gradient(#cdefff, #e8f8ff)', ground: '#9ed98a' },
  { id: 'bedroom', name: 'Chambre', floor: 1, price: 500, wall: 'repeating-linear-gradient(90deg, #e6e0ff 0 30px, #ddd5fb 30px 32px)', ground: planks('#c9a68a', '#b08e72', '#d8b89e') },
  { id: 'library', name: 'Bibliothèque', floor: 1, price: 1000, wall: 'linear-gradient(#e7f3e4, #d6ead1)', ground: planks('#b88f6e', '#9c7656', '#c8a080') },
  { id: 'greenhouse', name: 'Serre', floor: 1, price: 700, wall: 'repeating-linear-gradient(90deg, #e9fbf0 0 26px, #cdeedd 26px 28px)', ground: '#a7cf8f' },
  { id: 'atelier', name: 'Atelier', floor: 2, price: 1200, wall: 'repeating-linear-gradient(90deg, #fbf6ee 0 34px, #efe6d8 34px 36px)', ground: planks('#d2b48e', '#b4946e', '#e0c6a4') },
  { id: 'bathroom', name: 'Salle de bain', floor: 2, price: 900, wall: 'repeating-conic-gradient(#e4f6f6 0 25%, #f4fbfb 0 50%) 0 0 / 28.8px 28.8px', ground: 'repeating-conic-gradient(#ffffff 0 25%, #f7c9d8 0 50%) 0 0 / 21.6px 21.6px' },
  { id: 'playroom', name: 'Salle de jeux', floor: -1, price: 2000, wall: 'repeating-linear-gradient(90deg, #fff3d6 0 20px, #ffe9bf 20px 40px)', ground: 'repeating-conic-gradient(#8fd3b0 0 25%, #bfe8d2 0 50%) 0 0 / 24px 24px' },
  { id: 'cinema', name: 'Petit cinéma', floor: -1, price: 2500, wall: 'linear-gradient(#5b3a5e, #7a4a72)', ground: 'repeating-linear-gradient(0deg, #a8325f 0 6px, #8f2a52 6px 12px)' },
  { id: 'ballroom', name: 'Salle de bal', floor: -1, price: 3000, wall: 'repeating-linear-gradient(90deg, #fbf1ff 0 30px, #f1e2fb 30px 32px)', ground: 'repeating-linear-gradient(45deg, #e0b07a 0 10px, #c98a52 10px 20px)' },
];

/** Furniture spots per room: each holds one piece. */
export const SPOTS_PER_ROOM = 2;

/** Where each spot stands across the room, 0 to 1. */
export const SPOT_X = [0.27, 0.73];

// -----------------------------------------------
// POSES
// -----------------------------------------------

/** How a pose moves the body; the icon floats above it. */
export type PoseMotion = 'hop' | 'squash' | 'lean' | 'wiggle' | 'sway';

export type PoseId =
  | 'nap'
  | 'read'
  | 'dance'
  | 'music'
  | 'eat'
  | 'taste'
  | 'sniff'
  | 'swing'
  | 'splash'
  | 'sleep'
  | 'mirror'
  | 'study'
  | 'stars'
  | 'tend'
  | 'sunbathe'
  | 'sip'
  | 'treat'
  | 'warm'
  | 'knead'
  | 'birds'
  | 'play'
  | 'travel'
  | 'daydream'
  | 'listen'
  | 'paint'
  | 'sew'
  | 'pottery'
  | 'bubbles'
  | 'pamper'
  | 'boardgame'
  | 'foosball'
  | 'arcade'
  | 'movie'
  | 'shadow'
  | 'popcorn'
  | 'waltz'
  | 'harp'
  | 'disco';

export interface Pose {
  name: string;
  motion: PoseMotion;
  icon: string;
}

export const POSES: Record<PoseId, Pose> = {
  nap: { name: 'Petite sieste', motion: 'squash', icon: 'z' },
  read: { name: 'Plongé dans un livre', motion: 'lean', icon: '¶' },
  dance: { name: 'Pas de danse', motion: 'wiggle', icon: '♫' },
  music: { name: 'Au piano', motion: 'wiggle', icon: '♪' },
  eat: { name: 'Bon appétit', motion: 'hop', icon: '♥' },
  taste: { name: 'Une petite cuillère', motion: 'lean', icon: '♥' },
  sniff: { name: 'Le parfum des fleurs', motion: 'lean', icon: '✿' },
  swing: { name: 'Balançoire', motion: 'sway', icon: '★' },
  splash: { name: 'Plouf !', motion: 'hop', icon: '○' },
  sleep: { name: 'Gros dodo', motion: 'squash', icon: 'z' },
  mirror: { name: 'Devant le miroir', motion: 'wiggle', icon: '✦' },
  study: { name: 'Studieux', motion: 'lean', icon: '✎' },
  stars: { name: 'Tête dans les étoiles', motion: 'hop', icon: '★' },
  tend: { name: 'Main verte', motion: 'lean', icon: '✿' },
  sunbathe: { name: 'Bain de soleil', motion: 'sway', icon: '☀' },
  sip: { name: 'Une tasse de thé', motion: 'lean', icon: '♨' },
  treat: { name: 'Petite douceur', motion: 'hop', icon: '♥' },
  warm: { name: 'Au coin du feu', motion: 'sway', icon: '✺' },
  knead: { name: 'Main à la pâte', motion: 'squash', icon: '❖' },
  birds: { name: 'Cui-cui', motion: 'lean', icon: '♪' },
  play: { name: 'On joue !', motion: 'hop', icon: '✪' },
  travel: { name: 'Rêve de voyage', motion: 'sway', icon: '◎' },
  daydream: { name: 'Rêverie', motion: 'sway', icon: '♡' },
  listen: { name: 'Vieille chanson', motion: 'wiggle', icon: '♬' },
  paint: { name: 'Coup de pinceau', motion: 'lean', icon: '✐' },
  sew: { name: 'Petits points', motion: 'lean', icon: '✂' },
  pottery: { name: 'Mains dans l’argile', motion: 'squash', icon: '◉' },
  bubbles: { name: 'Bain moussant', motion: 'hop', icon: '☁' },
  pamper: { name: 'Petit soin', motion: 'wiggle', icon: '✧' },
  boardgame: { name: 'Partie de petits chevaux', motion: 'lean', icon: '◇' },
  foosball: { name: 'But !', motion: 'hop', icon: '●' },
  arcade: { name: 'Record battu', motion: 'wiggle', icon: '▶' },
  movie: { name: 'Séance de cinéma', motion: 'squash', icon: '✶' },
  shadow: { name: 'Ombres chinoises', motion: 'sway', icon: '❦' },
  popcorn: { name: 'Pop-corn !', motion: 'hop', icon: '✱' },
  waltz: { name: 'Petite valse', motion: 'sway', icon: '♩' },
  harp: { name: 'Arpège', motion: 'lean', icon: '♪' },
  disco: { name: 'Disco !', motion: 'wiggle', icon: '✸' },
};

// -----------------------------------------------
// FURNITURE
// -----------------------------------------------

export type FurnitureId =
  | 'cushion'
  | 'armchair'
  | 'rug'
  | 'piano'
  | 'table'
  | 'pot'
  | 'flowerbed'
  | 'swing'
  | 'pond'
  | 'bed'
  | 'mirror'
  | 'desk'
  | 'telescope'
  | 'wateringCan'
  | 'hammock'
  | 'teaTable'
  | 'cakeStand'
  | 'fireplace'
  | 'worktop'
  | 'birdhouse'
  | 'toyChest'
  | 'globe'
  | 'bench'
  | 'gramophone'
  | 'easel'
  | 'sewing'
  | 'potteryWheel'
  | 'bathtub'
  | 'vanity'
  | 'boardGames'
  | 'foosball'
  | 'arcade'
  | 'sofa'
  | 'projector'
  | 'popcornMachine'
  | 'musicBox'
  | 'harp'
  | 'discoBall';

export interface Furniture {
  id: FurnitureId;
  name: string;
  room: RoomId;
  price: number;
  pose: PoseId;
}

export const FURNITURE: Furniture[] = [
  { id: 'cushion', name: 'Coussin', room: 'living', price: 0, pose: 'nap' },
  { id: 'armchair', name: 'Fauteuil', room: 'living', price: 120, pose: 'read' },
  { id: 'rug', name: 'Tapis de danse', room: 'living', price: 180, pose: 'dance' },
  { id: 'piano', name: 'Piano', room: 'living', price: 400, pose: 'music' },
  { id: 'table', name: 'Table', room: 'kitchen', price: 0, pose: 'eat' },
  { id: 'pot', name: 'Marmite', room: 'kitchen', price: 160, pose: 'taste' },
  { id: 'flowerbed', name: 'Parterre de fleurs', room: 'garden', price: 0, pose: 'sniff' },
  { id: 'swing', name: 'Balançoire', room: 'garden', price: 240, pose: 'swing' },
  { id: 'pond', name: 'Petit bassin', room: 'garden', price: 300, pose: 'splash' },
  { id: 'bed', name: 'Lit douillet', room: 'bedroom', price: 0, pose: 'sleep' },
  { id: 'mirror', name: 'Miroir', room: 'bedroom', price: 200, pose: 'mirror' },
  { id: 'desk', name: 'Bureau', room: 'library', price: 0, pose: 'study' },
  { id: 'telescope', name: 'Télescope', room: 'library', price: 500, pose: 'stars' },
  { id: 'wateringCan', name: 'Arrosoir', room: 'greenhouse', price: 0, pose: 'tend' },
  { id: 'hammock', name: 'Hamac', room: 'greenhouse', price: 360, pose: 'sunbathe' },
  { id: 'teaTable', name: 'Table à thé', room: 'cafe', price: 0, pose: 'sip' },
  { id: 'cakeStand', name: 'Présentoir à gâteaux', room: 'cafe', price: 280, pose: 'treat' },
  { id: 'fireplace', name: 'Cheminée', room: 'living', price: 480, pose: 'warm' },
  { id: 'worktop', name: 'Plan de travail', room: 'kitchen', price: 260, pose: 'knead' },
  { id: 'birdhouse', name: 'Nichoir', room: 'garden', price: 220, pose: 'birds' },
  { id: 'toyChest', name: 'Coffre à jouets', room: 'bedroom', price: 260, pose: 'play' },
  { id: 'globe', name: 'Globe terrestre', room: 'library', price: 340, pose: 'travel' },
  { id: 'bench', name: 'Banc fleuri', room: 'greenhouse', price: 300, pose: 'daydream' },
  { id: 'gramophone', name: 'Gramophone', room: 'cafe', price: 380, pose: 'listen' },
  { id: 'easel', name: 'Chevalet', room: 'atelier', price: 0, pose: 'paint' },
  { id: 'sewing', name: 'Machine à coudre', room: 'atelier', price: 420, pose: 'sew' },
  { id: 'potteryWheel', name: 'Tour de potier', room: 'atelier', price: 360, pose: 'pottery' },
  { id: 'bathtub', name: 'Baignoire à pattes', room: 'bathroom', price: 0, pose: 'bubbles' },
  { id: 'vanity', name: 'Coiffeuse', room: 'bathroom', price: 320, pose: 'pamper' },
  { id: 'boardGames', name: 'Coffre de jeux de société', room: 'playroom', price: 0, pose: 'boardgame' },
  { id: 'foosball', name: 'Baby-foot', room: 'playroom', price: 700, pose: 'foosball' },
  { id: 'arcade', name: 'Borne d’arcade', room: 'playroom', price: 900, pose: 'arcade' },
  { id: 'sofa', name: 'Canapé moelleux', room: 'cinema', price: 0, pose: 'movie' },
  { id: 'projector', name: 'Projecteur', room: 'cinema', price: 800, pose: 'shadow' },
  { id: 'popcornMachine', name: 'Machine à pop-corn', room: 'cinema', price: 700, pose: 'popcorn' },
  { id: 'musicBox', name: 'Boîte à musique géante', room: 'ballroom', price: 0, pose: 'waltz' },
  { id: 'harp', name: 'Harpe', room: 'ballroom', price: 900, pose: 'harp' },
  { id: 'discoBall', name: 'Boule à facettes', room: 'ballroom', price: 800, pose: 'disco' },
];

/** Price of a piece's luxury version: twice the piece, or a set price for the pieces given with their room. */
export const LUXE_FREE_PRICE = 400;
export function luxePrice(item: Furniture): number {
  return item.price > 0 ? item.price * 2 : LUXE_FREE_PRICE;
}

export function furniture(id: FurnitureId): Furniture {
  return FURNITURE.find((item) => item.id === id)!;
}

/** The free piece a room comes with, already placed on its first spot. */
export function starterFurniture(room: RoomId): FurnitureId | null {
  return FURNITURE.find((item) => item.room === room && item.price === 0)?.id ?? null;
}

// -----------------------------------------------
// GARDEN
// -----------------------------------------------

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export const SEASON_NAMES: Record<Season, string> = { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' };

/** "au printemps", "en hiver"... */
export const IN_SEASON: Record<Season, string> = { spring: 'au printemps', summer: 'en été', autumn: 'en automne', winter: 'en hiver' };

/** The real season, northern hemisphere. */
export function currentSeason(date = new Date()): Season {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

export type PlantId =
  | 'carrot'
  | 'wheat'
  | 'mint'
  | 'basil'
  | 'thyme'
  | 'tomato'
  | 'strawberry'
  | 'blackberry'
  | 'lemon'
  | 'pumpkin'
  | 'mandarin'
  | 'moonflower'
  | 'goldenApple'
  | 'apple'
  | 'raspberry'
  | 'chestnut'
  | 'pea';

export interface Plant {
  id: PlantId;
  name: string;
  /** Seed price in coins. */
  price: number;
  growMinutes: number;
  harvest: number;
  color: string;
  /** Seasons it grows in outdoors; absent means all year. The greenhouse ignores seasons. */
  seasons?: Season[];
  /** Only grows from a seed a visitor left: never sold. */
  rare?: boolean;
}

export const PLANTS: Plant[] = [
  { id: 'carrot', name: 'Carotte', price: 2, growMinutes: 20, harvest: 3, color: '#f08a4b' },
  { id: 'wheat', name: 'Blé', price: 2, growMinutes: 40, harvest: 4, color: '#e8c56a' },
  { id: 'mint', name: 'Menthe', price: 3, growMinutes: 32, harvest: 3, color: '#5fc58f' },
  { id: 'basil', name: 'Basilic', price: 3, growMinutes: 48, harvest: 3, color: '#3fa34d' },
  { id: 'thyme', name: 'Thym', price: 3, growMinutes: 60, harvest: 3, color: '#8fae6b' },
  { id: 'tomato', name: 'Tomate', price: 4, growMinutes: 80, harvest: 3, color: '#e0475b', seasons: ['spring', 'summer'] },
  { id: 'strawberry', name: 'Fraise', price: 5, growMinutes: 120, harvest: 3, color: '#ff5d8f', seasons: ['spring', 'summer'] },
  { id: 'blackberry', name: 'Mûre', price: 5, growMinutes: 180, harvest: 3, color: '#5b3a78', seasons: ['summer', 'autumn'] },
  { id: 'lemon', name: 'Citron', price: 6, growMinutes: 240, harvest: 2, color: '#ffd23f', seasons: ['winter', 'spring'] },
  { id: 'pumpkin', name: 'Citrouille', price: 8, growMinutes: 480, harvest: 2, color: '#f6923a', seasons: ['autumn', 'winter'] },
  { id: 'mandarin', name: 'Mandarine', price: 6, growMinutes: 240, harvest: 3, color: '#ff9f2e', seasons: ['winter'] },
  { id: 'moonflower', name: 'Fleur de lune', price: 0, growMinutes: 360, harvest: 2, color: '#c9c3ff', rare: true },
  { id: 'goldenApple', name: 'Pomme dorée', price: 0, growMinutes: 360, harvest: 2, color: '#f2c94c', rare: true },
  { id: 'apple', name: 'Pomme', price: 4, growMinutes: 100, harvest: 3, color: '#e04848', seasons: ['autumn', 'winter'] },
  { id: 'raspberry', name: 'Framboise', price: 5, growMinutes: 150, harvest: 3, color: '#e8436e', seasons: ['summer', 'autumn'] },
  { id: 'chestnut', name: 'Châtaigne', price: 6, growMinutes: 300, harvest: 3, color: '#8a5232', seasons: ['autumn', 'winter'] },
  { id: 'pea', name: 'Petits pois', price: 3, growMinutes: 45, harvest: 4, color: '#7cc75a', seasons: ['spring', 'summer'] },
];

export function plant(id: PlantId): Plant {
  return PLANTS.find((item) => item.id === id)!;
}

export const STARTING_PLOTS = 3;
export const MAX_PLOTS = 6;
/** Price of the 4th, 5th and 6th plots. */
export const PLOT_PRICES = [120, 240, 400];

/** Watering takes this share off the time left, once per sowing. */
export const WATERING_SHARE = 0.5;

// -----------------------------------------------
// GROCERY AND RARE INGREDIENTS
// -----------------------------------------------
// The garden grows the fresh food; the grocery sells the rest; rare ones only come as visitors' gifts.

export type StapleId = 'sugar' | 'eggs' | 'milk' | 'butter' | 'pasta' | 'rice' | 'cheese' | 'chocolate' | 'vanilla' | 'spice';

export interface Staple {
  id: StapleId;
  name: string;
  /** Coins for a pack of STAPLE_PACK. */
  price: number;
  /** Kitchen level index that opens this shelf. */
  level: number;
  color: string;
}

export const STAPLE_PACK = 3;

export const STAPLES: Staple[] = [
  { id: 'sugar', name: 'Sucre', price: 3, level: 0, color: '#f4eee6' },
  { id: 'eggs', name: 'Œufs', price: 3, level: 0, color: '#f6dfae' },
  { id: 'milk', name: 'Lait', price: 3, level: 0, color: '#eaf2f8' },
  { id: 'butter', name: 'Beurre', price: 5, level: 0, color: '#f7e27a' },
  { id: 'pasta', name: 'Pâtes', price: 5, level: 0, color: '#eccb7c' },
  { id: 'rice', name: 'Riz', price: 5, level: 0, color: '#f2efe4' },
  { id: 'cheese', name: 'Fromage', price: 8, level: 1, color: '#f5c542' },
  { id: 'chocolate', name: 'Chocolat', price: 8, level: 1, color: '#6b3e26' },
  { id: 'vanilla', name: 'Vanille', price: 12, level: 2, color: '#e9d8a6' },
  { id: 'spice', name: 'Épices', price: 12, level: 2, color: '#c8642d' },
];

export type RareId = 'honey' | 'mushroom' | 'hazelnut' | 'frostflower';

export const RARES: { id: RareId; name: string; color: string }[] = [
  { id: 'honey', name: 'Miel', color: '#f2a516' },
  { id: 'mushroom', name: 'Champignon des bois', color: '#a1774f' },
  { id: 'hazelnut', name: 'Noisettes', color: '#9c6b3c' },
  { id: 'frostflower', name: 'Fleur de givre', color: '#a8dcf0' },
];

/** Chance that a departing visitor leaves a rare seed instead of coins. */
export const RARE_SEED_CHANCE = 0.12;

/** A rare gift is that many pieces, and replaces the coins of a departing visitor this often. */
export const RARE_GIFT_AMOUNT = 2;
export const RARE_GIFT_CHANCE = 0.35;

export type IngredientId = PlantId | StapleId | RareId;
export type IngredientKind = 'garden' | 'grocery' | 'rare';

export interface Ingredient {
  id: IngredientId;
  name: string;
  color: string;
  kind: IngredientKind;
}

export const INGREDIENTS: Ingredient[] = [
  ...PLANTS.map((p) => ({ id: p.id, name: p.name, color: p.color, kind: p.rare ? ('rare' as const) : ('garden' as const) })),
  ...STAPLES.map((s) => ({ id: s.id, name: s.name, color: s.color, kind: 'grocery' as const })),
  ...RARES.map((r) => ({ id: r.id, name: r.name, color: r.color, kind: 'rare' as const })),
];

export function ingredient(id: IngredientId): Ingredient {
  return INGREDIENTS.find((item) => item.id === id)!;
}

// -----------------------------------------------
// KITCHEN
// -----------------------------------------------

export type DishId =
  | 'carrotSoup'
  | 'carrotSalad'
  | 'mintLemonade'
  | 'pumpkinSoup'
  | 'gazpacho'
  | 'jam'
  | 'bread'
  | 'strawberryTart'
  | 'blackberryTart'
  | 'lemonTart'
  | 'pumpkinCake'
  | 'pizza'
  | 'strawberryCake'
  | 'gardenFeast'
  | 'fruitCharlotte'
  | 'basilPasta'
  | 'herbOmelette'
  | 'ricePudding'
  | 'sugaredStrawberries'
  | 'crepes'
  | 'pumpkinGratin'
  | 'margherita'
  | 'brioche'
  | 'cookies'
  | 'lasagna'
  | 'thymeRisotto'
  | 'honeyTart'
  | 'mushroomRisotto'
  | 'hazelnutSpread'
  | 'cremeBrulee'
  | 'spicedCarrotCake'
  | 'frostSorbet'
  | 'mandarinChocolate'
  | 'moonInfusion'
  | 'goldenTurnover'
  | 'tomatoBasilSalad'
  | 'strawberryMilkshake'
  | 'lemonSquash'
  | 'mandarinJuice'
  | 'tomatoSoup'
  | 'pumpkinPuree'
  | 'honeyToast'
  | 'thymeHoneyTea'
  | 'waffles'
  | 'tomatoQuiche'
  | 'pestoPasta'
  | 'cheeseOmelette'
  | 'chocolateMousse'
  | 'mushroomPan'
  | 'blackberryCrumble'
  | 'mandarinCake'
  | 'hazelnutRocks'
  | 'gingerbread'
  | 'vanillaIceCream'
  | 'spicedPumpkinPie'
  | 'moonflowerFondant'
  | 'goldenTatin'
  | 'gardenCurry'
  | 'frostIceCream'
  | 'appleCompote'
  | 'appleMintJuice'
  | 'raspberrySmoothie'
  | 'peasCarrots'
  | 'peaSoup'
  | 'roastChestnuts'
  | 'applePie'
  | 'raspberryFinancier'
  | 'chestnutCream'
  | 'peaRisotto'
  | 'bakedApples'
  | 'forestPan'
  | 'moonCloud'
  | 'raspberryCake'
  | 'appleSpiceCake'
  | 'montBlanc'
  | 'yuleLog';

export interface Dish {
  id: DishId;
  name: string;
  /** The same ingredient may appear twice. */
  ingredients: IngredientId[];
  /** Kitchen level needed: 1 the pan, 2 the oven, 3 the big stove. */
  level: number;
  cookMinutes: number;
  color: string;
}

export const DISHES: Dish[] = [
  { id: 'carrotSoup', name: 'Soupe de carottes', ingredients: ['carrot', 'carrot'], level: 1, cookMinutes: 2, color: '#f6a35a' },
  { id: 'carrotSalad', name: 'Salade de carottes', ingredients: ['carrot', 'mint'], level: 1, cookMinutes: 2, color: '#f08a4b' },
  { id: 'mintLemonade', name: 'Limonade à la menthe', ingredients: ['lemon', 'mint'], level: 1, cookMinutes: 2, color: '#d8f0a8' },
  { id: 'pumpkinSoup', name: 'Soupe à la citrouille', ingredients: ['carrot', 'pumpkin'], level: 1, cookMinutes: 3, color: '#f6923a' },
  { id: 'gazpacho', name: 'Gaspacho', ingredients: ['mint', 'tomato'], level: 1, cookMinutes: 2, color: '#e0475b' },
  { id: 'jam', name: 'Confiture de mûres', ingredients: ['blackberry', 'blackberry'], level: 1, cookMinutes: 3, color: '#5b3a78' },
  { id: 'bread', name: 'Pain doré', ingredients: ['wheat', 'wheat'], level: 2, cookMinutes: 8, color: '#d9a066' },
  { id: 'strawberryTart', name: 'Tarte aux fraises', ingredients: ['strawberry', 'wheat'], level: 2, cookMinutes: 10, color: '#ff5d8f' },
  { id: 'blackberryTart', name: 'Tarte aux mûres', ingredients: ['blackberry', 'wheat'], level: 2, cookMinutes: 10, color: '#7a4f9e' },
  { id: 'lemonTart', name: 'Tarte au citron', ingredients: ['lemon', 'wheat'], level: 2, cookMinutes: 10, color: '#ffe36e' },
  { id: 'pumpkinCake', name: 'Gâteau à la citrouille', ingredients: ['pumpkin', 'wheat'], level: 2, cookMinutes: 12, color: '#e8873a' },
  { id: 'pizza', name: 'Pizza du jardin', ingredients: ['tomato', 'wheat'], level: 2, cookMinutes: 10, color: '#e0605e' },
  { id: 'strawberryCake', name: 'Fraisier', ingredients: ['strawberry', 'strawberry', 'wheat'], level: 3, cookMinutes: 25, color: '#ff9ec7' },
  { id: 'gardenFeast', name: 'Festin du potager', ingredients: ['carrot', 'pumpkin', 'tomato'], level: 3, cookMinutes: 25, color: '#9ed98a' },
  { id: 'fruitCharlotte', name: 'Charlotte aux fruits', ingredients: ['blackberry', 'lemon', 'strawberry'], level: 3, cookMinutes: 30, color: '#c3a6f0' },
  { id: 'basilPasta', name: 'Pâtes au basilic', ingredients: ['pasta', 'basil'], level: 1, cookMinutes: 3, color: '#9bc46a' },
  { id: 'herbOmelette', name: 'Omelette aux herbes', ingredients: ['eggs', 'thyme'], level: 1, cookMinutes: 3, color: '#f2d36b' },
  { id: 'ricePudding', name: 'Riz au lait', ingredients: ['rice', 'milk'], level: 1, cookMinutes: 4, color: '#f6efdc' },
  { id: 'sugaredStrawberries', name: 'Fraises au sucre', ingredients: ['strawberry', 'sugar'], level: 1, cookMinutes: 2, color: '#ff7aa2' },
  { id: 'crepes', name: 'Crêpes aux fraises', ingredients: ['eggs', 'milk', 'strawberry'], level: 2, cookMinutes: 10, color: '#f3c27a' },
  { id: 'pumpkinGratin', name: 'Gratin de citrouille', ingredients: ['pumpkin', 'cheese', 'milk'], level: 2, cookMinutes: 14, color: '#f0a14a' },
  { id: 'margherita', name: 'Pizza margherita', ingredients: ['tomato', 'wheat', 'cheese'], level: 2, cookMinutes: 12, color: '#ef6b57' },
  { id: 'brioche', name: 'Brioche dorée', ingredients: ['wheat', 'butter', 'eggs'], level: 2, cookMinutes: 12, color: '#e3a857' },
  { id: 'cookies', name: 'Cookies au chocolat', ingredients: ['wheat', 'chocolate', 'butter'], level: 2, cookMinutes: 10, color: '#8a5a3b' },
  { id: 'lasagna', name: 'Lasagnes', ingredients: ['pasta', 'tomato', 'cheese'], level: 2, cookMinutes: 15, color: '#d9583f' },
  { id: 'thymeRisotto', name: 'Risotto au thym', ingredients: ['rice', 'thyme', 'cheese'], level: 2, cookMinutes: 14, color: '#e6d9a6' },
  { id: 'honeyTart', name: 'Tarte au miel', ingredients: ['honey', 'wheat', 'butter'], level: 2, cookMinutes: 14, color: '#f2a516' },
  { id: 'mushroomRisotto', name: 'Risotto aux champignons', ingredients: ['rice', 'mushroom', 'cheese'], level: 2, cookMinutes: 16, color: '#b08a62' },
  { id: 'hazelnutSpread', name: 'Pâte à tartiner maison', ingredients: ['hazelnut', 'chocolate', 'sugar'], level: 2, cookMinutes: 12, color: '#7a4a2a' },
  { id: 'cremeBrulee', name: 'Crème brûlée', ingredients: ['eggs', 'milk', 'vanilla', 'sugar'], level: 3, cookMinutes: 30, color: '#e9c46a' },
  { id: 'spicedCarrotCake', name: 'Gâteau aux carottes épicé', ingredients: ['carrot', 'wheat', 'spice', 'sugar'], level: 3, cookMinutes: 30, color: '#d9853b' },
  { id: 'frostSorbet', name: 'Sorbet de givre', ingredients: ['frostflower', 'lemon', 'sugar'], level: 3, cookMinutes: 25, color: '#bfe8f7' },
  { id: 'mandarinChocolate', name: 'Chocolat chaud à la mandarine', ingredients: ['mandarin', 'chocolate', 'milk'], level: 2, cookMinutes: 8, color: '#8a4b2a' },
  { id: 'moonInfusion', name: 'Infusion de fleur de lune', ingredients: ['moonflower', 'mint'], level: 1, cookMinutes: 4, color: '#c9c3ff' },
  { id: 'goldenTurnover', name: 'Chausson aux pommes dorées', ingredients: ['goldenApple', 'wheat', 'butter'], level: 2, cookMinutes: 14, color: '#f2c94c' },
  { id: 'tomatoBasilSalad', name: 'Salade tomate-basilic', ingredients: ['tomato', 'basil'], level: 1, cookMinutes: 2, color: '#e8574f' },
  { id: 'strawberryMilkshake', name: 'Milk-shake à la fraise', ingredients: ['strawberry', 'milk'], level: 1, cookMinutes: 2, color: '#ffb3cc' },
  { id: 'lemonSquash', name: 'Citron pressé', ingredients: ['lemon', 'sugar'], level: 1, cookMinutes: 2, color: '#fff08a' },
  { id: 'mandarinJuice', name: 'Jus de mandarine', ingredients: ['mandarin', 'mandarin'], level: 1, cookMinutes: 2, color: '#ffa53d' },
  { id: 'tomatoSoup', name: 'Soupe de tomates', ingredients: ['tomato', 'tomato'], level: 1, cookMinutes: 3, color: '#d9473f' },
  { id: 'pumpkinPuree', name: 'Purée de citrouille', ingredients: ['pumpkin', 'butter'], level: 1, cookMinutes: 4, color: '#f7a64a' },
  { id: 'honeyToast', name: 'Tartine au miel', ingredients: ['wheat', 'honey'], level: 1, cookMinutes: 3, color: '#efb02e' },
  { id: 'thymeHoneyTea', name: 'Tisane thym et miel', ingredients: ['thyme', 'honey'], level: 1, cookMinutes: 4, color: '#d9c070' },
  { id: 'waffles', name: 'Gaufres', ingredients: ['wheat', 'eggs', 'milk'], level: 2, cookMinutes: 10, color: '#e6b45c' },
  { id: 'tomatoQuiche', name: 'Quiche à la tomate', ingredients: ['eggs', 'cheese', 'tomato'], level: 2, cookMinutes: 14, color: '#eb8a5a' },
  { id: 'pestoPasta', name: 'Pâtes au pesto', ingredients: ['pasta', 'basil', 'cheese'], level: 2, cookMinutes: 10, color: '#7fb04f' },
  { id: 'cheeseOmelette', name: 'Omelette au fromage', ingredients: ['eggs', 'cheese'], level: 2, cookMinutes: 8, color: '#f5cf4f' },
  { id: 'chocolateMousse', name: 'Mousse au chocolat', ingredients: ['chocolate', 'eggs', 'sugar'], level: 2, cookMinutes: 12, color: '#7b4a2e' },
  { id: 'mushroomPan', name: 'Poêlée de champignons', ingredients: ['mushroom', 'butter', 'thyme'], level: 2, cookMinutes: 12, color: '#9a7350' },
  { id: 'blackberryCrumble', name: 'Crumble aux mûres', ingredients: ['blackberry', 'wheat', 'butter'], level: 2, cookMinutes: 14, color: '#86579e' },
  { id: 'mandarinCake', name: 'Gâteau à la mandarine', ingredients: ['mandarin', 'wheat', 'eggs'], level: 2, cookMinutes: 12, color: '#f7a23f' },
  { id: 'hazelnutRocks', name: 'Rochers aux noisettes', ingredients: ['hazelnut', 'chocolate'], level: 2, cookMinutes: 8, color: '#6e432a' },
  { id: 'gingerbread', name: 'Pain d’épices', ingredients: ['wheat', 'honey', 'spice'], level: 3, cookMinutes: 25, color: '#b8642d' },
  { id: 'vanillaIceCream', name: 'Glace à la vanille', ingredients: ['milk', 'sugar', 'vanilla'], level: 3, cookMinutes: 25, color: '#f7ecc8' },
  { id: 'spicedPumpkinPie', name: 'Tarte à la citrouille épicée', ingredients: ['pumpkin', 'wheat', 'butter', 'spice'], level: 3, cookMinutes: 30, color: '#d97a33' },
  { id: 'moonflowerFondant', name: 'Fondant à la fleur de lune', ingredients: ['moonflower', 'chocolate', 'vanilla'], level: 3, cookMinutes: 25, color: '#8a6fb8' },
  { id: 'goldenTatin', name: 'Tarte Tatin dorée', ingredients: ['goldenApple', 'wheat', 'butter', 'sugar'], level: 3, cookMinutes: 30, color: '#e8b33c' },
  { id: 'gardenCurry', name: 'Curry du potager', ingredients: ['carrot', 'rice', 'spice'], level: 3, cookMinutes: 25, color: '#e09a2f' },
  { id: 'frostIceCream', name: 'Glace à la fleur de givre', ingredients: ['frostflower', 'milk', 'vanilla'], level: 3, cookMinutes: 25, color: '#cdeefa' },
  { id: 'appleCompote', name: 'Compote de pommes', ingredients: ['apple', 'apple'], level: 1, cookMinutes: 3, color: '#f2d27a' },
  { id: 'appleMintJuice', name: 'Jus pomme-menthe', ingredients: ['apple', 'mint'], level: 1, cookMinutes: 2, color: '#c8e88a' },
  { id: 'raspberrySmoothie', name: 'Smoothie à la framboise', ingredients: ['raspberry', 'milk'], level: 1, cookMinutes: 2, color: '#ff9ab8' },
  { id: 'peasCarrots', name: 'Petits pois carottes', ingredients: ['pea', 'carrot'], level: 1, cookMinutes: 3, color: '#a8c860' },
  { id: 'peaSoup', name: 'Velouté petits pois-menthe', ingredients: ['pea', 'mint'], level: 1, cookMinutes: 3, color: '#8fd46a' },
  { id: 'roastChestnuts', name: 'Châtaignes grillées', ingredients: ['chestnut', 'chestnut'], level: 1, cookMinutes: 4, color: '#8a5232' },
  { id: 'applePie', name: 'Tarte aux pommes', ingredients: ['apple', 'wheat', 'sugar'], level: 2, cookMinutes: 12, color: '#e8b45a' },
  { id: 'raspberryFinancier', name: 'Financiers à la framboise', ingredients: ['raspberry', 'butter', 'eggs'], level: 2, cookMinutes: 12, color: '#e8a070' },
  { id: 'chestnutCream', name: 'Crème de marrons', ingredients: ['chestnut', 'sugar', 'milk'], level: 2, cookMinutes: 10, color: '#9a6a48' },
  { id: 'peaRisotto', name: 'Risotto aux petits pois', ingredients: ['rice', 'pea', 'cheese'], level: 2, cookMinutes: 14, color: '#c8dc8a' },
  { id: 'bakedApples', name: 'Pommes au four et au miel', ingredients: ['apple', 'honey', 'butter'], level: 2, cookMinutes: 12, color: '#e0703a' },
  { id: 'forestPan', name: 'Poêlée forestière', ingredients: ['mushroom', 'chestnut', 'butter'], level: 2, cookMinutes: 12, color: '#8a6440' },
  { id: 'moonCloud', name: 'Nuage de lune aux framboises', ingredients: ['moonflower', 'raspberry', 'milk'], level: 2, cookMinutes: 12, color: '#e0c8f0' },
  { id: 'raspberryCake', name: 'Framboisier', ingredients: ['raspberry', 'raspberry', 'wheat'], level: 3, cookMinutes: 25, color: '#f27aa0' },
  { id: 'appleSpiceCake', name: 'Gâteau pomme-cannelle', ingredients: ['apple', 'wheat', 'eggs', 'spice'], level: 3, cookMinutes: 30, color: '#c8803a' },
  { id: 'montBlanc', name: 'Mont-Blanc', ingredients: ['chestnut', 'eggs', 'sugar', 'vanilla'], level: 3, cookMinutes: 30, color: '#b88a68' },
  { id: 'yuleLog', name: 'Bûche de Noël aux marrons', ingredients: ['chocolate', 'chestnut', 'eggs', 'sugar'], level: 3, cookMinutes: 30, color: '#6e4430' },
];

export function dish(id: DishId): Dish {
  return DISHES.find((item) => item.id === id)!;
}

export interface KitchenLevel {
  name: string;
  /** Dishes cooking at the same time. */
  burners: number;
  /** Ingredients per recipe at most. */
  ingredients: number;
  /** Coins to reach this level; 0 for the first. */
  price: number;
}

export const KITCHEN_LEVELS: KitchenLevel[] = [
  { name: 'Petite casserole', burners: 1, ingredients: 2, price: 0 },
  { name: 'Four', burners: 2, ingredients: 3, price: 300 },
  { name: 'Grand fourneau', burners: 3, ingredients: 4, price: 800 },
];

/** Plates the kitchen table holds. */
export const TABLE_PLATES = 2;

// -----------------------------------------------
// CHARACTERS
// -----------------------------------------------

/** Total friendship stars that open chapters 1, 2 and 3; the last one also gives the gift. */
export const CHAPTER_STARS = [8, 24, 50];

/** Friendship stars for eating a dish, and for eating one's favourite. */
export const MEAL_STARS = 2;
export const FAVOURITE_STARS = 5;

/** Chance that a visit brings an order, and the friendship added when it is served. */
export const ORDER_CHANCE = 0.6;
export const ORDER_STARS = 3;

/** Share of café customers who are house characters, and the friendship one served gives. */
export const CAFE_GUEST_SHARE = 0.4;
export const CAFE_STARS = 1;

/** Reputation levels of the café, one per tea service difficulty. */
export const CAFE_LEVELS = 5;

export interface Character {
  id: string;
  name: string;
  look: Look;
  /** One line, shown in the album. */
  tagline: string;
  poses: PoseId[];
  favourite: DishId;
  /** Milliseconds for the ring to close: the shorter, the harder the 3-star photo. */
  rhythm: number;
  /** Rooms that must be open before this character can visit. */
  needs: RoomId[];
  /** Catalog item given at the last chapter. */
  gift: string;
  /** Rare ingredient this character sometimes leaves instead of coins. */
  rare?: RareId;
  /** Only visits during this real season. */
  season?: Season;
  chapters: Story['chapters'];
  chatter: string[];
}

const look = (species: string, worn: Partial<Look> = {}): Look => ({
  species,
  color: null,
  hat: null,
  glasses: null,
  neck: null,
  background: null,
  ...worn,
});

const VISITORS: Omit<Character, keyof Story>[] = [
  {
    id: 'noisette',
    name: 'Noisette',
    look: look('fox', { color: 'coat-caramel', hat: 'hat-cap', neck: 'neck-scarf' }),
    tagline: 'Une voyageuse qui ne reste jamais longtemps',
    poses: ['sniff', 'swing', 'stars', 'read', 'sunbathe', 'travel', 'birds', 'foosball'],
    favourite: 'pumpkinSoup',
    rhythm: 700,
    needs: [],
    gift: 'coat-autumn',
    rare: 'hazelnut',
  },
  {
    id: 'biscotte',
    name: 'Biscotte',
    look: look('bear', { color: 'coat-chocolate', hat: 'hat-chef', neck: 'neck-heart' }),
    tagline: 'Un pâtissier qui a perdu sa boutique',
    poses: ['nap', 'eat', 'taste', 'treat', 'knead', 'pottery', 'popcorn', 'boardgame'],
    favourite: 'blackberryTart',
    rhythm: 1000,
    needs: [],
    gift: 'hat-star-chef',
  },
  {
    id: 'plume',
    name: 'Plume',
    look: look('chick', { color: 'coat-lemon', hat: 'hat-bow', neck: 'neck-tie' }),
    tagline: 'Une poétesse trop timide pour lire ses poèmes',
    poses: ['read', 'study', 'sniff', 'nap', 'sip', 'daydream', 'birds', 'paint', 'shadow', 'boardgame'],
    favourite: 'bread',
    rhythm: 850,
    needs: [],
    gift: 'bg-library',
  },
  {
    id: 'mirabelle',
    name: 'Mirabelle',
    look: look('rabbit', { color: 'coat-peach', hat: 'hat-flowers', neck: 'neck-lei' }),
    tagline: 'Une jardinière qui parle à ses plantes',
    poses: ['sniff', 'splash', 'dance', 'eat', 'tend', 'knead', 'birds', 'sew', 'waltz'],
    favourite: 'carrotSalad',
    rhythm: 800,
    needs: [],
    gift: 'neck-plums',
  },
  {
    id: 'brindille',
    name: 'Brindille',
    look: look('frog', { color: 'coat-pistachio', hat: 'hat-straw', neck: 'neck-bell' }),
    tagline: 'Une musicienne qui cherche la mélodie parfaite',
    poses: ['music', 'dance', 'splash', 'swing', 'listen', 'bubbles', 'harp', 'disco'],
    favourite: 'mintLemonade',
    rhythm: 650,
    needs: [],
    gift: 'hat-lily',
    rare: 'mushroom',
  },
  {
    id: 'flocon',
    name: 'Flocon',
    look: look('penguin', { hat: 'hat-top', glasses: 'glasses-monocle', neck: 'neck-bowtie' }),
    tagline: 'Un majordome très poli, ancien de grand hôtel',
    poses: ['eat', 'mirror', 'read', 'taste', 'warm', 'listen', 'travel', 'movie', 'waltz'],
    favourite: 'lemonTart',
    rhythm: 750,
    needs: ['bedroom'],
    gift: 'hat-bowler',
    rare: 'frostflower',
  },
  {
    id: 'comete',
    name: 'Comète',
    look: look('dragon', { color: 'coat-dusk', hat: 'hat-star', neck: 'neck-bell' }),
    tagline: 'Un petit dragon qui a peur du noir',
    poses: ['stars', 'sleep', 'swing', 'dance', 'play', 'warm', 'arcade', 'disco'],
    favourite: 'pumpkinCake',
    rhythm: 550,
    needs: ['library'],
    gift: 'coat-nebula',
  },
  {
    id: 'brume',
    name: 'Brume',
    look: look('ghost', { color: 'coat-ice', hat: 'hat-halo', neck: 'neck-pearls' }),
    tagline: 'Un fantôme qui a oublié qui il était',
    poses: ['sleep', 'mirror', 'stars', 'music', 'daydream', 'listen', 'movie', 'harp'],
    favourite: 'fruitCharlotte',
    rhythm: 600,
    needs: ['bedroom', 'library'],
    gift: 'bg-mist',
  },
  {
    id: 'butine',
    name: 'Butine',
    look: look('cat', { color: 'coat-sorbet', hat: 'hat-flower', glasses: 'glasses-hearts' }),
    tagline: 'Une apicultrice qui parle à ses abeilles',
    poses: ['sniff', 'tend', 'swing', 'taste', 'sip', 'pamper', 'daydream', 'popcorn'],
    favourite: 'honeyTart',
    rhythm: 800,
    needs: [],
    gift: 'coat-honey',
    rare: 'honey',
  },
  {
    id: 'bambou',
    name: 'Bambou',
    look: look('panda', { hat: 'hat-leaf', neck: 'neck-bandana' }),
    tagline: 'Un maître de thé qui ne se presse jamais',
    poses: ['nap', 'sunbathe', 'tend', 'read', 'sip', 'warm', 'pottery', 'boardgame'],
    favourite: 'thymeRisotto',
    rhythm: 950,
    needs: ['greenhouse'],
    gift: 'coat-jade',
  },
  {
    id: 'opaline',
    name: 'Opaline',
    look: look('unicorn', { color: 'coat-lilac', hat: 'hat-tiara', glasses: 'glasses-stars' }),
    tagline: 'Une magicienne qui n’a jamais osé monter sur scène',
    poses: ['mirror', 'dance', 'music', 'stars', 'play', 'pamper', 'paint', 'shadow', 'waltz'],
    favourite: 'cremeBrulee',
    rhythm: 650,
    needs: ['bedroom'],
    gift: 'coat-opal',
  },
  {
    id: 'givrette',
    name: 'Givrette',
    look: look('fox', { color: 'coat-snow', hat: 'hat-beanie', neck: 'neck-medal' }),
    tagline: 'Une renarde des neiges qui ne vient qu’en hiver',
    poses: ['nap', 'read', 'stars', 'sniff', 'warm', 'sew', 'bubbles', 'movie'],
    favourite: 'mandarinChocolate',
    rhythm: 750,
    needs: [],
    season: 'winter',
    gift: 'coat-frost',
  },
  {
    id: 'pastel',
    name: 'Pastel',
    look: look('cat', { color: 'coat-snow', hat: 'hat-flower', glasses: 'glasses-round', neck: 'neck-scarf' }),
    tagline: 'Une peintre qui n’a jamais fini un tableau',
    poses: ['paint', 'sew', 'pottery', 'daydream', 'sniff', 'read', 'shadow'],
    favourite: 'applePie',
    rhythm: 800,
    needs: ['atelier'],
    gift: 'coat-watercolor',
  },
  {
    id: 'bulle',
    name: 'Bulle',
    look: look('penguin', { color: 'coat-sky', hat: 'hat-bow', neck: 'neck-bell' }),
    tagline: 'Un petit pingouin qui n’a jamais su nager',
    poses: ['bubbles', 'splash', 'pamper', 'play', 'eat', 'nap', 'arcade', 'foosball'],
    favourite: 'raspberrySmoothie',
    rhythm: 700,
    needs: ['bathroom'],
    gift: 'coat-bubbles',
  },
  {
    id: 'paillette',
    name: 'Paillette',
    look: look('axolotl', { hat: 'hat-tiara', neck: 'neck-pearls' }),
    tagline: 'Une danseuse qui ne danse plus devant personne',
    poses: ['waltz', 'harp', 'disco', 'dance', 'mirror', 'pamper', 'listen'],
    favourite: 'sugaredStrawberries',
    rhythm: 650,
    needs: ['ballroom'],
    gift: 'glasses-masquerade',
  },
];

export const CHARACTERS: Character[] = VISITORS.map((visitor) => ({ ...visitor, ...STORIES[visitor.id] }));

export function character(id: string): Character | undefined {
  return CHARACTERS.find((item) => item.id === id);
}

// -----------------------------------------------
// VISITS
// -----------------------------------------------

/** Visitors stay this long, then leave a gift and others come. */
export const VISIT_MINUTES = 60;
/** Visitors at once: this many, plus one per room opened beyond the starting ones. */
export const BASE_VISITORS = 2;
