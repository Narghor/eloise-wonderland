// -----------------------------------------------
// FARM SIM: how long the farm takes to play, per player profile
// -----------------------------------------------
// node tools/farm-sim.mjs [days] [seed]
// Options (environment): NO_STYLES=1 (nobody buys building styles), ALL_LEVELS=1, FARM_DETAIL=1 (sources, orders, machines, items asked), XP_TABLE="...",
// PROFILE="Reguliere (,Posee (", ALBUM=1 (plays on until the album is complete, first find of each treasure),
// ALBUM_LOT1 / PRIZE_WEIGHTS / RARITY_WEIGHTS (other parcel draws, see below), DEMAND_ONE_LEVEL=1 (the old demand).
// Model player of docs/ferme.md 8bis on the game's real content tables (src/games/farm/data) and order prices.
// The player is greedy but sensible: collects, serves orders, feeds, queues machines, plants for the next visit,
// buys buildings and fields as soon as they open, then clears land. One action round per game minute of a visit.
// "Coups de coeur" orders, charm (orders pay more, Gaston comes more often) and the treasures placed from the parcels
// count for every profile; the decorating profiles also set aside a share of what they earn for decorations.

import { mulberry32 } from '../src/random';
import { ANIMALS as DATA_ANIMALS, PEN_CAPACITY, PEN_STEPS, animalPrice as dataAnimalPrice } from '../src/games/farm/data/animals';
import { CROPS as DATA_CROPS, STARTING_FIELDS, fieldPrice, maxFields } from '../src/games/farm/data/crops';
import { DAILY_TASKS, dailyChestReward, dailyTaskReward } from '../src/games/farm/data/daily';
import { item } from '../src/games/farm/data/items';
import { OBSTACLES as DATA_OBSTACLES, OBSTACLES_PER_PARCEL, PARCEL_STEPS, STARTING_OBSTACLES } from '../src/games/farm/data/land';
import { HALF_PARCEL_FROM, XP_TABLE as DATA_XP_TABLE, levelReward as dataLevelReward, orderSlots } from '../src/games/farm/data/levels';
import { FEEDS, RECIPES as DATA_RECIPES, queueSlotPrice } from '../src/games/farm/data/machines';
import { DECOR, PLACEABLES, TREE_YIELDS, copyCount, copyLevel, placeable, type Placeable } from '../src/games/farm/data/placeables';
import { CHARM_STEPS, charmOf, charmStep, totalCharm } from '../src/games/farm/data/charm';
import { PROJECTS, inSeason } from '../src/games/farm/data/projects';
import { FISH, FISH_MINUTES, POND_SIZE } from '../src/games/farm/data/fish';
import type { BreedId, BuildingId, CartId, ItemId, PlaceableId, ProjectId, Rarity, Reward, TreeId, Unlock } from '../src/games/farm/data/types';
import {
  CARTS, CART_SENT_AWAY_MINUTES, TRAIN_WAGON_MAX, TRAIN_WAGON_ORDERS, isTrainGood, ORDER_NUTS, averageOrderNuts, ORDER_WEIGHTS, ORDER_XP, SPECIAL_CHANCE, SPECIAL_LEVEL, orderBasket,
} from '../src/games/farm/farmOrders';
import { BREEDS, MAILBOX_SIZE, PITY, PRIZES, RARITIES, TREASURES, TREASURE_LEVEL, breed, treasureOf, type Prize } from '../src/games/farm/data/parcels';
import { DECOR_STYLES, STYLES, decorStyle, isTreasureStyle, stylePrice } from '../src/games/farm/data/styles';
import { MERCHANT_SHARE as DATA_MERCHANT_SHARE, TREE_NUTS_SPREAD, treeNuts } from '../src/games/farm/farmProduction';
import { strollerTip } from '../src/games/farm/farmStrollers';

/**
 * The strollers' tips (docs/ferme.md 22), at their most: she touches every stroller who comes while she plays.
 * MESURE of 16/11 evening (three hours of the real FarmStrollers, stops of 110-140 s): a visit lasts about 5.9 minutes
 * and one comes at most every 30 seconds, so the strollers per minute are the charm step's places / 5.9, at most 2.
 * STROLLER_TIPS=0 turns them off.
 */
const STROLLER_VISIT_MINUTES = 5.9;
const STROLLER_ARRIVALS_PER_MINUTE = 2;
const STROLLER_TIPS = process.env.STROLLER_TIPS !== '0';
/** FARM_DETAIL: the products whose flow is followed (Farm.flow), and the bands of levels it is told by. */
const FLOW_WATCH = (process.env.FLOW ?? 'egg,truffle,wool').split(',');
/** The day told like Eloise's save (Farm.describe), printed with ELOISE=1 or for Accro++. */
const ELOISE_DAY = Number(process.env.ELOISE_DAY ?? 20);
const FLOW_BANDS: [number, number][] = [[1, 9], [10, 19], [20, 30]];

const DAYS = Number(process.argv[2] ?? 90);
const SEED = Number(process.argv[3] ?? 7);
const MIN_PER_DAY = 1440;

// -----------------------------------------------
// CONTENT: read from the game's own data (src/games/farm/data), adapted to the shapes this model uses
// -----------------------------------------------

const levelOf = (u: Unlock) => ('level' in u ? u.level : 99);
/** The game's weighted draw of an order's item (farmOrders.drawItem, ORDER_WEIGHTS), as an index of the pool. NO_ORDER_WEIGHTS=1: uniform. */
/** ORDER_WEIGHTS="egg:2,truffle:3" tries other weights than the game's. */
const SIM_ORDER_WEIGHTS: Record<string, number> = process.env.ORDER_WEIGHTS
  ? Object.fromEntries(process.env.ORDER_WEIGHTS.split(',').map((x) => [x.split(':')[0], Number(x.split(':')[1])]))
  : (ORDER_WEIGHTS as Record<string, number>);
const drawIndex = (pool: { id: string }[], random: () => number): number => {
  const weight = (id: string) => (process.env.NO_ORDER_WEIGHTS || process.env.BEFORE_28 || (BEFORE_WOOL && id === 'wool') ? 1 : SIM_ORDER_WEIGHTS[id] ?? 1);
  let roll = random() * pool.reduce((sum, p) => sum + weight(p.id), 0);
  for (let i = 0; i < pool.length; i++) if ((roll -= weight(pool[i].id)) < 0) return i;
  return pool.length - 1;
};
const valueOf = (id: ItemId) => item(id).value;

interface Crop { id: string; level: number; minutes: number; seed: number; yield: number; value: number; xp: number }

const CROPS: Crop[] = DATA_CROPS.map((c) => ({ id: c.id, level: levelOf(c.unlock), minutes: c.minutes, seed: c.seed, yield: c.yield, value: valueOf(c.id), xp: c.xp }));

/** `capacity` is one pen's; `penLevels`: from which level the 1st, 2nd and 3rd pen may be built (copy n costs n times). */
interface Animal { id: string; level: number; pen: string; penPrice: number; capacity: number; penLevels: number[]; price: number; feed: string; minutes: number; product: string; value: number; xp: number }

/** ANIMAL_TRY="pig:360:8" tries another time (minutes) and XP for an animal without touching the game. */
const ANIMAL_TRY: Record<string, [number, number]> = Object.fromEntries((process.env.ANIMAL_TRY ?? '').split(',').filter(Boolean).map((x) => { const [id, m, xp] = x.split(':'); return [id, [Number(m), Number(xp)]]; }));
const ANIMALS: Animal[] = DATA_ANIMALS.map((a) => ({
  id: a.id, level: levelOf(a.unlock), pen: a.pen, penPrice: placeable(a.pen).price, capacity: PEN_CAPACITY[a.pen],
  penLevels: Array.from({ length: copyCount(placeable(a.pen)) }, (_, i) => copyLevel(placeable(a.pen), i + 1)!),
  price: a.price, feed: a.feed, minutes: ANIMAL_TRY[a.id]?.[0] ?? a.minutes, product: a.product, value: valueOf(a.product), xp: ANIMAL_TRY[a.id]?.[1] ?? a.xp,
}));

/** copyLevels: from which level the 1st, 2nd and 3rd copies may be built (each costs its rank times the price). */
interface Machine { id: string; level: number; price: number; copyLevels: number[] }

/**
 * BEFORE_28=1 plays the farm as it was before docs/ferme.md 28, to compare: no Omeletterie nor its recipes, no meringue
 * nor truffle cheese, orders drawn uniformly, the land of lot 1 only (the ten parcel steps up to level 15).
 */
const BEFORE_28 = !!process.env.BEFORE_28;
const NEW_IN_28: string[] = ['omelettery', 'omelette', 'meringue', 'truffleOmelette', 'truffleCheese'];
/** BEFORE_WOOL=1 (or BEFORE_28=1): without the Feutrerie, its three recipes, and the wool drawn like any item. */
const BEFORE_WOOL = BEFORE_28 || !!process.env.BEFORE_WOOL;
const NEW_FOR_WOOL: string[] = ['feltWorks', 'feltSlippers', 'feltSheep', 'woolRug'];
const keep28 = (id: string) => (!BEFORE_28 || !NEW_IN_28.includes(id)) && (!BEFORE_WOOL || !NEW_FOR_WOOL.includes(id));

const MACHINES: Machine[] = PLACEABLES.filter((p) => p.kind === 'machine' && keep28(p.id)).map((p) => ({
  id: p.id, level: levelOf(p.unlock), price: p.price, copyLevels: Array.from({ length: copyCount(p) }, (_, i) => copyLevel(p, i + 1)!),
}));

interface Recipe { id: string; machine: string; level: number; project?: ProjectId; minutes: number; inputs: Record<string, number>; count: number; value: number; xp: number; feed?: boolean }

const RECIPES: Recipe[] = DATA_RECIPES.filter((r) => keep28(r.item)).map((r) => ({
  id: r.item, machine: r.machine, level: levelOf(r.unlock), project: 'project' in r.unlock ? r.unlock.project : undefined, minutes: r.minutes, inputs: r.inputs as Record<string, number>,
  count: r.count, value: valueOf(r.item), xp: r.xp, feed: FEEDS.includes(r.item),
}));
/** Every shop style on every kind of building (a style is bought per building kind). */
const ALL_SHOP_STYLES = (MACHINES.length + DATA_ANIMALS.length) * STYLES.filter((s) => !isTreasureStyle(s)).length;
const RECIPE_OF = new Map(RECIPES.map((r) => [r.id, r]));
/** DEMAND_ONE_LEVEL=1: the old demand, inputs prepared one level deep only (to compare). */
const DEMAND_ONE_LEVEL = !!process.env.DEMAND_ONE_LEVEL;

const hazel = placeable('hazel');
const DATA_HAZEL = TREE_YIELDS.hazel;
const HAZEL_PERCENT = 'orderPercent' in DATA_HAZEL.gives ? DATA_HAZEL.gives.orderPercent : 0;
const HAZEL = { level: levelOf(hazel.unlock), price: hazel.price, max: hazel.maxCount ?? 1, minutes: DATA_HAZEL.minutes, xp: DATA_HAZEL.xp };

/** Trees that give fruit (the apple and cherry trees of lot 2): bought like the hazel, picked on each visit. */
interface FruitTree { id: string; level: number; price: number; max: number; minutes: number; item: string; count: number; xp: number }
const FRUIT_TREES: FruitTree[] = Object.entries(TREE_YIELDS).flatMap(([id, y]) => {
  if (!('item' in y.gives)) return [];
  const p = placeable(id as TreeId);
  return [{ id, level: levelOf(p.unlock), price: p.price, max: p.maxCount ?? 1, minutes: y.minutes, item: y.gives.item, count: y.gives.count, xp: y.xp }];
});

const SLOT_PRICES = [3, 4, 5, 6].map((slot) => queueSlotPrice(slot - 1) ?? Infinity); // queue slots 3 to 6
const MERCHANT_SHARE = DATA_MERCHANT_SHARE;
const animalPrice = (a: Animal, owned: number) => dataAnimalPrice(DATA_ANIMALS.find((x) => x.id === a.id)!, owned);
const ORDER_COINS = ORDER_NUTS;
const CART_LEVEL = levelOf(placeable('marketCart').unlock);

// Gaston's parcels and the album, with three knobs to try other draws without touching the game:
// ALBUM_LOT1=1 leaves out the rare animals of lot 2 (the album as it was before them);
// PRIZE_WEIGHTS="queenBee:0.5,blackSheep:0.6" weighs prizes within their rarity (1 by default, uniform as in the game);
// RARITY_WEIGHTS="62,28,8.5,1.5" replaces the weights of common, rare, epic, legendary.
const LOT1_ANIMALS = ['chicken', 'cow'];
const keepPrize = (p: Prize) => !process.env.ALBUM_LOT1 || p.kind !== 'breed' || LOT1_ANIMALS.includes(breed(p.breed).animal);
const SIM_PRIZES = Object.fromEntries(Object.entries(PRIZES).map(([r, list]) => [r, list.filter(keepPrize)])) as Record<Rarity, Prize[]>;
// NO_TREASURE_LEVEL=1: the treasures of levels 31-50 come as before Flo's 12/12 spread (data/parcels.ts TREASURE_LEVEL).
// LOT4_FROM_DAY=55: the treasures of levels 31-50 only come in parcels from that day (the update's release, 08/01 = j55).
const LOT4_TREASURES = new Set(['silkieHen', 'highlandCow', 'rainbowSheep', 'woollyPig', 'chamoisGoat', 'blueDuck', 'pinkAlpaca', 'provenceDonkey', 'greenPeacock', 'fairyRing', 'hedgehogs', 'mushroomHouse', 'owlStump', 'rainbowFountain', 'rockingHorse', 'teddyPicnic', 'candy', 'mint', 'peach', 'rainbow', 'starry', 'autumnWillow', 'blackSwans', 'circusRoulotte', 'fairyTreehouse', 'goldenFrogs', 'pumpkinCarriage', 'rainbowBouncy', 'rainbowHammock', 'rainbowUnicorn', 'starTrampoline', 'whiteSakura', 'whiteWisteria']);
const LOT4_FROM = Number(process.env.LOT4_FROM_DAY ?? 0);
const SIM_TREASURES = TREASURES.filter((t) => SIM_PRIZES[t.rarity].some((p) => treasureOf(p) === t.id));
const RARITY_WEIGHTS = process.env.RARITY_WEIGHTS?.split(',').map(Number);
const SIM_RARITIES = RARITIES.map((r, i) => ({ id: r.id, weight: RARITY_WEIGHTS?.[i] ?? r.weight }));
const PRIZE_WEIGHTS: Record<string, number> = Object.fromEntries((process.env.PRIZE_WEIGHTS ?? '').split(',').filter(Boolean).map((x) => [x.split(':')[0], Number(x.split(':')[1])]));
const prizeWeight = (p: Prize) => PRIZE_WEIGHTS[treasureOf(p) ?? ''] ?? 1;
const BREED_LEVEL = Object.fromEntries(BREEDS.map((b) => [b.id, levelOf(DATA_ANIMALS.find((a) => a.id === b.animal)!.unlock)])) as Record<BreedId, number>;

interface Obstacle { cost: number; xp: number; weight: number }
const OBSTACLE_KINDS: Obstacle[] = DATA_OBSTACLES.map((o) => ({ cost: o.cost, xp: o.xp, weight: o.weight }));
/** Buyable parcels of lot 1 (the river bank opens with the bridge, not counted here). */
const PARCELS = BEFORE_28 ? PARCEL_STEPS.slice(0, 10) : PARCEL_STEPS;

/** Day 0 of the simulation is the day Eloise started (15/11/2026), so the Christmas market opens in its season. */
const START_MS = Date.UTC(2026, 10, 15, 12);
const dateOf = (t: number) => START_MS + t * 60_000;
/** The great projects (docs/ferme.md 29), given greedily from the barn like the bridge always was. */
const SIM_PROJECTS = PROJECTS.filter((p) => !(process.env.SKIP_PROJECTS ?? '').split(',').includes(p.id)).map((p) => ({
  id: p.id, data: p, level: levelOf(p.unlock),
  stages: p.stages.map((s) => ({ items: s.items as Record<string, number>, coins: s.nuts, xp: s.xp, reward: s.reward })),
}));
const CART_IDS: CartId[] = ['marketCart', 'hallCart', 'train'];
/** NO_LOT4_EXTRAS=1: without the train, the pen steps and the half-way parcel (to compare). */
const NO_LOT4_EXTRAS = !!process.env.NO_LOT4_EXTRAS;
const FISH_WEIGHT = FISH.reduce((s, f) => s + f.weight, 0);

/**
 * XP to go from level L to L+1 (index L - 1), the game's own table.
 * XP_TABLE="15,30,..." on the command line tries another one.
 */
const XP_TABLE = process.env.XP_TABLE ? process.env.XP_TABLE.split(',').map(Number) : [...DATA_XP_TABLE];
const XP_TO_NEXT = (level: number) => XP_TABLE[level - 1];
const MAX_LEVEL = XP_TABLE.length + 1;
const levelReward = (level: number) => {
  const r = dataLevelReward(level);
  return { coins: r.nuts ?? 0, fertilizer: r.boosters?.fertilizer ?? 0, hourglass: r.boosters?.hourglass ?? 0 };
};
const DAILY = {
  tasks: DAILY_TASKS,
  coins: (l: number) => dailyTaskReward(l).nuts ?? 0,
  xp: (l: number) => dailyTaskReward(l).xp ?? 0,
  chestCoins: (l: number) => dailyChestReward(l).nuts ?? 0,
  chestHourglass: dailyChestReward(1).boosters?.hourglass ?? 0,
};

// -----------------------------------------------
// PLAYER PROFILES
// -----------------------------------------------

interface BoosterRule {
  /** Boosters bought in the shop per day (Infinity = no daily cap). */
  shop: { fertilizer: number; wateringCan: number; hourglass: number };
  /** Boosters won in the site's other games per day. */
  fromGames: number;
}

/**
 * A decorating player: `share` of every Eloisette earned goes to decorations. 'mix' buys every decoration in turn,
 * as one who decorates for the look; 'cheap' buys the most charm per Eloisette (fences, paths), as one who aims at
 * the charm steps.
 */
interface DecorRule { share: number; style: 'mix' | 'cheap' }

/** `keeps`: never sells to the merchant, keeps everything in the barn (Eloise sold 50 items in 20 days). */
interface Profile { name: string; visits: [number, number][]; boosters: BoosterRule | null; decor?: DecorRule; keeps?: boolean; cushion?: number }

const hm = (h: number, m = 0) => h * 60 + m;
const every = (from: number, to: number, step: number, length: number): [number, number][] => {
  const list: [number, number][] = [];
  for (let t = from; t <= to; t += step) list.push([t, length]);
  return list;
};
const CAPPED: BoosterRule = { shop: { fertilizer: 5, wateringCan: 1, hourglass: 3 }, fromGames: 2 };
/** Uses the boosters she earns, buys none. */
const OWN_BOOSTERS: BoosterRule = { shop: { fertilizer: 0, wateringCan: 0, hourglass: 0 }, fromGames: 0 };
const UNLIMITED: BoosterRule = { shop: { fertilizer: Infinity, wateringCan: Infinity, hourglass: Infinity }, fromGames: 0 };

const POSEE: [number, number][] = [[hm(8), 10], [hm(20), 15]];
const REGULIERE: [number, number][] = [[hm(7, 30), 10], [hm(12, 30), 10], [hm(18), 15], [hm(22), 10]];
/**
 * ACCRO++ (docs/ferme.md 28): the profile every farm update is sized for (Flo, 05/12). Calibrated on Eloise's real save
 * of 05/12 (farm opened on 15/11: level 17 on day 20). ACCROPP="step,length,from,to" (minutes) tries other visits.
 */
const ACCRO_PP_VISITS = process.env.ACCROPP?.split(',').map(Number) ?? [90, 15, hm(8), hm(23)];
const ACCRO_PP: [number, number][] = every(ACCRO_PP_VISITS[2], ACCRO_PP_VISITS[3], ACCRO_PP_VISITS[0], ACCRO_PP_VISITS[1]);

const PROFILES: Profile[] = [
  { name: 'Posee (2 x 10-15 min)', visits: POSEE, boosters: null },
  { name: 'Posee decoratrice 30 % (melange)', visits: POSEE, boosters: null, decor: { share: 0.3, style: 'mix' } },
  { name: 'Reguliere (4 x 10-15 min)', visits: REGULIERE, boosters: null },
  { name: 'Reguliere deco 15 % (melange)', visits: REGULIERE, boosters: null, decor: { share: 0.15, style: 'mix' } },
  { name: 'Reguliere deco 30 % (melange)', visits: REGULIERE, boosters: null, decor: { share: 0.3, style: 'mix' } },
  { name: 'Reguliere deco 50 % (melange)', visits: REGULIERE, boosters: null, decor: { share: 0.5, style: 'mix' } },
  { name: 'Reguliere deco 15 % (chemins)', visits: REGULIERE, boosters: null, decor: { share: 0.15, style: 'cheap' } },
  { name: 'Accro (11 x 15 min)', visits: every(hm(8), hm(23), 90, 15), boosters: null },
  { name: 'Accro++ (Eloise)', visits: ACCRO_PP, boosters: OWN_BOOSTERS, keeps: true, cushion: Number(process.env.PP_CUSHION ?? 100_000) },
  { name: 'Accro + boosters plafonnes', visits: every(hm(8), hm(23), 90, 15), boosters: CAPPED },
  { name: 'Accro + boosters SANS plafond', visits: every(hm(8), hm(23), 90, 15), boosters: UNLIMITED },
];

// -----------------------------------------------
// STATE
// -----------------------------------------------

interface Field { crop: Crop | null; readyAt: number }
interface Job { recipe: Recipe; readyAt: number }
interface Order { items: Record<string, number>; value: number; since: number; special: boolean }

class Farm {
  coins = 50;
  xp = 0;
  level = 1;
  stock: Record<string, number> = {};
  fields: Field[] = Array.from({ length: STARTING_FIELDS }, () => ({ crop: null, readyAt: 0 }));
  fieldsBought = 0;
  /** Every machine on the farm, copies included: key 	ype#n. */
  machines = new Map<string, { type: string; slots: number; queue: Job[] }>();
  pens = new Map<string, number[]>(); // animal id -> per animal of all its pens: readyAt, -1 hungry
  /** Pens of each kind on the farm (1 to 3). */
  penCount = new Map<string, number>();

  /** Pen steps bought per animal kind (docs/ferme.md 30): one place more in every pen of the kind. */
  penSteps = new Map<string, number>();
  penStepSpent = 0;
  /** Animals all the pens of this kind hold. */
  room(a: Animal): number {
    return (a.capacity + (this.penSteps.get(a.id) ?? 0)) * (this.penCount.get(a.id) ?? 1);
  }
  /** The level a half-way parcel was last given at. */
  halfParcel = 0;
  trainsFilled = 0;
  hazels: number[] = [];
  fruitTrees: { tree: FruitTree; readyAt: number }[] = [];
  /** Each cart's order, and when it comes back once served or sent away. */
  carts: Record<CartId, { order: { items: Record<string, number>; value: number; since: number; parcel: boolean } | null; nextAt: number }> = {
    marketCart: { order: null, nextAt: 0 },
    hallCart: { order: null, nextAt: 0 },
    train: { order: null, nextAt: 0 },
  };
  /** The wagons of the train already loaded. */
  loaded = new Set<string>();
  orders: Order[] = [];
  nextOrderAt: number[] = [];
  obstacles: Obstacle[] = [];
  parcelsBought = 0;
  projectOpen = new Set<ProjectId>();
  projectStage: Partial<Record<ProjectId, number>> = {};
  projectPaid: Partial<Record<ProjectId, Record<string, number>>> = {};
  projectDoneAt: Partial<Record<ProjectId, number>> = {};
  /** The last item of the current stage to be given in full (STAGE_LOG). */
  lastGiven: Partial<Record<ProjectId, string>> = {};
  /** Parcels given by the projects: claimed at once (they are free). */
  landGifts = 0;
  pond = { fish: POND_SIZE, nextAt: -1 };
  boosters = { fertilizer: 0, wateringCan: 0, hourglass: 0 };
  used = { fertilizer: 0, wateringCan: 0, hourglass: 0 };
  levelAt: number[] = [0, 0];
  get bridgeDoneAt(): number {
    return this.projectDoneAt.bridge ?? -1;
  }
  done(id: ProjectId): boolean {
    return this.projectDoneAt[id] !== undefined;
  }
  /** Gaston's parcels: waiting in the mailbox, next round, plain ones in a row. */
  mail = { waiting: 1, nextAt: charmStep(0).step.parcelMinutes, sinceRare: 0, opened: 0 };
  /** Charm of the decorations on the map (bought ones and placed treasures), and the tiles they take. */
  charm = 0;
  decorTiles = 0;
  /** Eloisettes set aside for decorations, and spent on them. */
  decorBudget = 0;
  decorSpent = 0;
  decorBought = 0;
  decorTurn = 0;
  decor: DecorRule | null = null;

  /** Gaston's round, shorter on a charming farm. */
  parcelEvery(): number {
    return charmStep(this.charm).step.parcelMinutes;
  }

  /** When each charm step was first reached (index of CHARM_STEPS). */
  charmAt: number[] = [0];
  /** Every decoration placed, for the game's own charm rule (a treasure counts once). */
  placed: PlaceableId[] = [];

  placeDecor(p: Placeable, now: number): void {
    this.placed.push(p.id);
    this.charm = totalCharm(this.placed);
    this.decorTiles += p.size[0] * p.size[1];
    CHARM_STEPS.forEach((step, i) => {
      if (this.charmAt[i] === undefined && this.charm >= step.min) this.charmAt[i] = now;
    });
  }

  /** Tiles the farm takes on its land: buildings, pens, fields, trees, decorations, the carts and the pond. */
  footprint(): string {
    const area = (id: string) => { const p = placeable(id as PlaceableId); return p.size[0] * p.size[1]; };
    const machines = [...this.machines.values()].reduce((sum, m) => sum + area(m.type), 0);
    const pens = ANIMALS.reduce((sum, a) => sum + (this.pens.has(a.id) ? (this.penCount.get(a.id) ?? 1) * area(a.pen) : 0), 0);
    const fields = this.fields.length * area('field');
    const trees = this.hazels.length * area('hazel') + this.fruitTrees.reduce((sum, t) => sum + area(t.tree.id), 0);
    const carts = area('marketCart') + (this.done('hall') ? area('hallCart') : 0) + (this.done('station') ? area('train') : 0) + (this.done('lake') ? area('fishingPond') : 0);
    // A treasure found twice goes to the store: one of each on the map.
    const decos = this.placed.filter((id, i) => !placeable(id).treasure || this.placed.indexOf(id) === i).reduce((sum, id) => sum + area(id), 0);
    const used = machines + pens + fields + trees + carts + decos;
    return `machines ${machines}, enclos ${pens}, champs ${fields}, arbres ${trees}, charrettes/train/etang ${carts}, decos ${decos} = ${used} cases sur ${this.ownedTiles()} (${Math.round((100 * used) / this.ownedTiles())} %)`;
  }

  /** Land owned, in tiles (the river bank left out). */
  ownedTiles(): number {
    return 144 + 36 * (this.parcelsBought + this.landGifts);
  }

  /** Tiles taken by decorations may not pass this share of the land: the farm itself needs room. */
  decorRoom(): number {
    return 0.4 * this.ownedTiles() - this.decorTiles;
  }

  /** The decorating player spends her decoration budget: every decoration in turn, or the most charm per Eloisette. */
  buyDecor(now: number): void {
    if (!this.decor) return;
    // The showpieces come out of the purse, not out of this budget (buyShowpieces).
    const open = DECOR.filter((d) => !d.showpiece && levelOf(d.unlock) <= this.level);
    const cheapest = [...open].sort((a, b) => charmOf(b.id) / b.price - charmOf(a.id) / a.price || a.price - b.price)[0];
    for (;;) {
      const pick = this.decor.style === 'cheap' ? cheapest : open[this.decorTurn % open.length];
      const tiles = pick.size[0] * pick.size[1];
      if (this.decorBudget < pick.price || this.decorRoom() < tiles) return;
      this.decorBudget -= pick.price;
      this.decorSpent += pick.price;
      this.decorBought++;
      this.decorTurn++;
      this.placeDecor(pick, now);
    }
  }

  /** When the n-th parcel was bought (1 to PARCEL_STEPS.length). */
  parcelAt: number[] = [];

  /** When each showpiece was bought. */
  showpieceAt: Partial<Record<PlaceableId, number>> = {};

  /**
   * Every player buys the showpieces in the order they open, once the farm has its machines and its land: whatever
   * the purse holds beyond twice the reserve (docs/ferme.md 23).
   */
  buyShowpieces(now: number): void {
    const next = DECOR.filter((d) => d.showpiece && this.showpieceAt[d.id] === undefined).sort((a, b) => levelOf(a.unlock) - levelOf(b.unlock))[0];
    if (!next || levelOf(next.unlock) > this.level || this.coins < next.price + 2 * (20 + 5 * this.level)) return;
    this.coins -= next.price;
    this.showpieceAt[next.id] = now;
    this.placeDecor(next, now);
  }

  /** Shop styles bought, per building kind; what they cost in all; how many were bought by each level. */
  styles = new Set<string>();
  styleSpent = 0;
  stylesAt: number[] = [];

  /**
   * Every player dresses her buildings with what is left once the next open showpiece is paid for and the reserve
   * kept: the cheapest style first, for the buildings on the farm (docs/ferme.md 26).
   */
  buyStyles(): void {
    const nextShowpiece = DECOR.filter((d) => d.showpiece && this.showpieceAt[d.id] === undefined && levelOf(d.unlock) <= this.level)[0];
    const keep = 2 * (20 + 5 * this.level) + (nextShowpiece?.price ?? 0) + this.cushion;
    const buildings = new Set([...[...this.machines.values()].map((m) => m.type), ...DATA_ANIMALS.filter((a) => this.pens.has(a.id)).map((a) => a.pen)]);
    const offers = [...buildings].flatMap((b) =>
      STYLES.filter((s) => !isTreasureStyle(s) && levelOf(s.unlock!) <= this.level && !this.styles.has(`${b}:${s.id}`)).map((s) => ({ key: `${b}:${s.id}`, price: stylePrice(b as BuildingId) })),
    );
    for (const offer of offers.sort((a, b) => a.price - b.price)) {
      if (this.coins < offer.price + keep) return;
      this.coins -= offer.price;
      this.styleSpent += offer.price;
      this.styles.add(offer.key);
      this.stylesAt[this.level] = this.styles.size;
      if (this.styles.size === ALL_SHOP_STYLES) this.stylesDoneAt = this.now;
    }
  }
  /** When the last shop style, the last showpiece, the last parcel were bought (PLAY_ON=1 plays past level 30 to see it). */
  stylesDoneAt?: number;
  now = 0;

  /** Collects Gaston's rounds and opens every parcel, as a player would on each visit. */
  openMail(now: number): void {
    while (now >= this.mail.nextAt) {
      if (this.mail.waiting >= MAILBOX_SIZE) {
        this.mail.nextAt = now + this.parcelEvery();
        break;
      }
      this.mail.waiting++;
      this.mail.nextAt += this.parcelEvery();
    }
    for (; this.mail.waiting > 0; this.mail.waiting--) {
      this.mail.opened++;
      this.count('collect:parcel', 1);
      const pool = this.mail.sinceRare >= PITY - 1 ? SIM_RARITIES.filter((x) => x.id !== 'common') : SIM_RARITIES;
      let roll = this.random() * pool.reduce((sum, x) => sum + x.weight, 0);
      const rarity = (pool.find((x) => (roll -= x.weight) < 0) ?? pool[0]).id;
      this.mail.sinceRare = rarity === 'common' ? this.mail.sinceRare + 1 : 0;
      // As the game's farmParcels.isPrizeOpen: a rare animal only comes once its kind is unlocked, a style once, a
      // decoration style once and only once its decoration is sold.
      const prizes = SIM_PRIZES[rarity].filter((p) => (now / MIN_PER_DAY + 1 >= LOT4_FROM || !LOT4_TREASURES.has(treasureOf(p) ?? ''))
        && (process.env.NO_TREASURE_LEVEL || this.level >= (TREASURE_LEVEL[treasureOf(p) ?? 'gnome'] ?? 0))
        && (p.kind !== 'breed' || this.level >= BREED_LEVEL[p.breed])
        && (p.kind !== 'style' || this.album[p.style] === undefined)
        && (p.kind !== 'decorStyle' || (this.album[p.style] === undefined && this.level >= levelOf(placeable(decorStyle(p.style).decor).unlock))));
      let pick = this.random() * prizes.reduce((sum, p) => sum + prizeWeight(p), 0);
      const prize = prizes.find((p) => (pick -= prizeWeight(p)) < 0) ?? prizes[prizes.length - 1];
      if (prize.kind === 'nuts') this.earn(prize.base + prize.perLevel * this.level, 'colis');
      if (prize.kind === 'boosters') {
        this.boosters.fertilizer += prize.boosters.fertilizer ?? 0;
        this.boosters.wateringCan += prize.boosters.wateringCan ?? 0;
        this.boosters.hourglass += prize.boosters.hourglass ?? 0;
      }
      // A treasure decoration is placed at once (it is free): its charm counts.
      if (prize.kind === 'decor') this.placeDecor(placeable(prize.decor), now);
      // A rare animal joins its pen when there is room, else it waits for the next free place (buy).
      if (prize.kind === 'breed') this.waitingBreeds.push(prize.breed);
      const found = treasureOf(prize);
      if (found && this.album[found] === undefined) this.album[found] = now;
    }
    this.placeBreeds();
  }

  /** Each treasure (decoration or rare animal) of the album: when it was first found. */
  album: Record<string, number> = {};
  waitingBreeds: BreedId[] = [];
  /** Per animal kind, per animal: the chance that a collect gives one product more (0 for a plain animal). */
  penBonus = new Map<string, number[]>();

  /** Puts the waiting rare animals in their pens while there is room, as the game's welcomeBreed. */
  placeBreeds(): void {
    this.waitingBreeds = this.waitingBreeds.filter((id) => {
      const b = breed(id);
      const a = ANIMALS.find((x) => x.id === b.animal)!;
      const pen = this.pens.get(a.id);
      if (!pen || pen.length >= this.room(a)) return true;
      pen.push(-1);
      this.bonusOf(a.id).push(b.bonusChance);
      return false;
    });
  }

  bonusOf(animal: string): number[] {
    if (!this.penBonus.has(animal)) this.penBonus.set(animal, []);
    return this.penBonus.get(animal)!;
  }
  playMinutes = 0;
  /** Eloisettes in hand when each level was reached, and when the measure stops (last level or last day). */
  coinsAt: number[] = [];
  endAt = 0;
  /** FARM_DETAIL: how many times each event happened before the last level, and the minutes it took in all. */
  stats = {
    count: {} as Record<string, number>,
    minutes: {} as Record<string, number>,
    farm: this,
    note(key: string, minutes: number): void {
      if (this.farm.level >= MAX_LEVEL) return;
      this.count[key] = (this.count[key] ?? 0) + 1;
      this.minutes[key] = (this.minutes[key] ?? 0) + minutes;
    },
  };
  readonly random: () => number;

  constructor(seed: number) {
    this.random = mulberry32(seed);
    for (let i = 0; i < STARTING_OBSTACLES; i++) this.obstacles.push(this.rollObstacle());
  }

  rollObstacle(): Obstacle {
    let roll = this.random() * OBSTACLE_KINDS.reduce((s, o) => s + o.weight, 0);
    return OBSTACLE_KINDS.find((o) => (roll -= o.weight) < 0) ?? OBSTACLE_KINDS[0];
  }

  has(item: string): number {
    return this.stock[item] ?? 0;
  }
  add(item: string, count: number): void {
    this.stock[item] = this.has(item) + count;
  }
  canPay(inputs: Record<string, number>): boolean {
    return Object.entries(inputs).every(([id, n]) => this.has(id) >= n);
  }
  pay(inputs: Record<string, number>, why: string): void {
    for (const [id, n] of Object.entries(inputs)) {
      this.stock[id] -= n;
      this.flowNote(id, why, n);
      if (why === 'commandes') this.count('deliver', n);
    }
  }

  keeps = false;
  /** Eloisettes kept aside before buying any building style (Accro++: Eloise had 111 121 in her pocket on day 20). */
  cushion = 0;
  /** ELOISE_DAY: the farm on that day, told like Eloise's save of 05/12 (to calibrate Accro++). */
  snapshot = '';
  describe(day: number): string {
    const t = (k: string) => Math.round(this.tally[k] ?? 0);
    const kinds = (list: string[]) => Object.entries(list.reduce((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {} as Record<string, number>)).map(([k, n]) => `${n} ${k}`).join(', ');
    const pens = ANIMALS.filter((a) => this.pens.has(a.id)).map((a) => `${this.penCount.get(a.id) ?? 1} ${a.pen} (${this.pens.get(a.id)!.length} ${a.id})`).join(', ');
    const stock = ['egg', 'wool', 'truffle', 'apple', 'flour', 'corn'].map((id) => `${id} ${this.has(id)}`).join(', ');
    return [
      `jour ${day} : niv ${this.level} (${Math.round(this.xp)} XP dans le niveau), ${Math.round(this.coins)} en poche ; earn ${t('earn')}, order ${t('order')}, deliver ${t('deliver')}, harvest ${t('harvest')}, produce ${t('produce')}, collect:egg ${t('collect:egg')}, collect:truffle ${t('collect:truffle')}, collect:wool ${t('collect:wool')}, collect:parcel ${t('collect:parcel')}, sell ${t('sell')}`,
      `parcelles ${this.parcelsBought} ; machines : ${kinds([...this.machines.values()].map((m) => m.type))} ; enclos : ${pens}`,
      `stocks : ${stock} ; boosters en reserve ${this.boosters.fertilizer}/${this.boosters.wateringCan}/${this.boosters.hourglass}`,
    ].join(String.fromCharCode(10) + '    ');
  }

  /** The game's own counters (save.counters), kept the same way, to compare with a real save: earn, order, deliver... */
  tally: Record<string, number> = {};
  count(key: string, n: number): void {
    this.tally[key] = (this.tally[key] ?? 0) + n;
  }

  /**
   * FARM_DETAIL: where the watched products go (FLOW="egg,truffle" by default), by band of levels: produced by the
   * animals, used in recipes, asked by the orders and the cart, sold to the merchant because nothing wanted them
   * (docs/ferme.md 28: what a real player keeps in the barn without a use).
   */
  flow: Record<string, number> = {};
  flowNote(id: string, why: string, n: number): void {
    if (!FLOW_WATCH.includes(id)) return;
    const band = FLOW_BANDS.find(([from, to]) => this.level >= from && this.level <= to);
    if (!band) return;
    const key = `${id}|${band[0]}-${band[1]}|${why}`;
    this.flow[key] = (this.flow[key] ?? 0) + n;
  }

  xpFrom: Record<string, number> = {};
  coinsFrom: Record<string, number> = {};
  /** Books what one source gave, until the last level (what comes after does not pace the game). */
  note(book: Record<string, number>, source: string, n: number): void {
    if (this.level < MAX_LEVEL) book[source] = (book[source] ?? 0) + n;
  }

  /** One minute of play: the tips of the strollers met in it (see STROLLER_TIPS). */
  tipStrollers(): void {
    if (!STROLLER_TIPS) return;
    const perMinute = Math.min(charmStep(this.charm).step.strollers / STROLLER_VISIT_MINUTES, STROLLER_ARRIVALS_PER_MINUTE);
    this.earn(strollerTip(this.level) * perMinute, 'promeneurs');
  }

  earn(coins: number, source: string): void {
    const kept = this.decor ? coins * this.decor.share : 0;
    this.decorBudget += kept;
    this.coins += coins - kept;
    this.note(this.coinsFrom, source, coins);
    this.count('earn', coins);
  }

  gainXp(xp: number, now: number, source: string): void {
    this.note(this.xpFrom, source, xp);
    this.xp += xp;
    while (this.level < MAX_LEVEL && this.xp >= XP_TO_NEXT(this.level)) {
      this.xp -= XP_TO_NEXT(this.level);
      this.level++;
      this.levelAt[this.level] = now;
      this.coinsAt[this.level] = this.coins;
      const reward = levelReward(this.level);
      this.earn(reward.coins, 'niveaux');
      this.boosters.fertilizer += reward.fertilizer;
      this.boosters.hourglass += reward.hourglass;
      this.mail.waiting += dataLevelReward(this.level).parcels ?? 0;
    }
    // Past HALF_PARCEL_FROM, half-way through a level, Gaston brings a parcel (the game's halfParcelDue).
    if (!NO_LOT4_EXTRAS && this.level >= HALF_PARCEL_FROM && this.level < MAX_LEVEL && this.halfParcel < this.level && this.xp >= XP_TO_NEXT(this.level) / 2) {
      this.halfParcel = this.level;
      this.mail.waiting++;
    }
  }

  // -----------------------------------------------
  // WHAT IS UNLOCKED, WHAT IS WANTED
  // -----------------------------------------------

  crops(): Crop[] {
    return CROPS.filter((c) => c.level <= this.level);
  }
  recipes(): Recipe[] {
    return RECIPES.filter((r) => (r.project ? this.done(r.project) : r.level <= this.level) && this.machines.has(`${r.machine}#1`));
  }
  animalCount(id: string): number {
    return this.pens.get(id)?.length ?? 0;
  }

  /** Items the player is short of right now: orders, the bridge stage, feed, one batch of each recipe. */
  demand(): Map<string, number> {
    const want = new Map<string, number>();
    const need = (id: string, n: number) => want.set(id, (want.get(id) ?? 0) + n);
    for (const order of this.orders) for (const [id, n] of Object.entries(order.items)) need(id, n);
    for (const id of CART_IDS) for (const [item, n] of Object.entries(this.carts[id].order?.items ?? {})) if (id !== 'train' || !this.loaded.has(item)) need(item, n);
    for (const p of SIM_PROJECTS) {
      const stage = p.stages[this.projectStage[p.id] ?? 0];
      if (!stage || !this.projectOpen.has(p.id) || this.done(p.id)) continue;
      for (const [id, n] of Object.entries(stage.items)) need(id, n - (this.projectPaid[p.id]?.[id] ?? 0));
    }
    for (const a of ANIMALS) {
      const count = this.animalCount(a.id);
      if (count > 0) need(a.feed, count * 2);
    }
    for (const r of this.recipes()) if (!r.feed && this.has(r.id) < 2) for (const [id, n] of Object.entries(r.inputs)) need(id, n);
    if (DEMAND_ONE_LEVEL) {
      for (const [id, n] of [...want]) {
        const r = RECIPES.find((x) => x.id === id && x.level <= this.level && this.machines.has(`${x.machine}#1`));
        if (r && this.has(id) < n) for (const [input, k] of Object.entries(r.inputs)) need(input, Math.ceil((n - this.has(id)) / r.count) * k);
      }
    } else {
      // The whole chain of whatever is short (beet -> sugar -> jam -> layer cake): inputs, then their own inputs, for
      // the part that is neither in the barn nor already on its way. Each item in the barn is promised only once.
      const coming = this.coming();
      const left = new Map<string, number>();
      const free = (id: string) => left.get(id) ?? this.has(id) + (coming.get(id) ?? 0);
      const prepare = (id: string, n: number, chain: Set<string>) => {
        const covered = Math.min(free(id), n);
        left.set(id, free(id) - covered);
        const r = this.recipeOf(id);
        if (!r || covered >= n || chain.has(id)) return;
        const batches = Math.ceil((n - covered) / r.count);
        chain.add(id);
        for (const [input, k] of Object.entries(r.inputs)) {
          need(input, batches * k);
          prepare(input, batches * k, chain);
        }
        chain.delete(id);
      };
      for (const [id, n] of [...want]) prepare(id, n, new Set());
    }
    for (const [id, n] of [...want]) want.set(id, n - this.has(id));
    return want;
  }

  /** The recipe that makes this item, if it is open and its machine is on the farm. */
  recipeOf(id: string): Recipe | undefined {
    const r = RECIPE_OF.get(id);
    return r && r.level <= this.level && this.machines.has(`${r.machine}#1`) ? r : undefined;
  }

  /** What is already on its way: queued in a machine, growing in a field, eaten by a fed animal. */
  coming(): Map<string, number> {
    const list = new Map<string, number>();
    const add = (id: string, n: number) => list.set(id, (list.get(id) ?? 0) + n);
    for (const f of this.fields) if (f.crop) add(f.crop.id, f.crop.yield);
    for (const m of this.machines.values()) for (const j of m.queue) add(j.recipe.id, j.recipe.count);
    for (const a of ANIMALS) for (const readyAt of this.pens.get(a.id) ?? []) if (readyAt >= 0) add(a.product, 1);
    return list;
  }

  // -----------------------------------------------
  // ORDERS
  // -----------------------------------------------

  orderable(): { id: string; value: number }[] {
    const list = this.crops().map((c) => ({ id: c.id, value: c.value }));
    for (const r of this.recipes()) if (!r.feed) list.push({ id: r.id, value: r.value });
    for (const a of ANIMALS) if (this.animalCount(a.id) > 0) list.push({ id: a.product, value: a.value });
    // Fruit from the trees owned, like the game's orderable().
    for (const t of FRUIT_TREES) if (this.fruitTrees.some((f) => f.tree === t)) list.push({ id: t.item, value: valueOf(t.item as ItemId) });
    if (this.done('lake')) for (const f of FISH) if (!f.orderPercent) list.push({ id: f.id, value: valueOf(f.id as ItemId) });
    return list;
  }

  rollOrder(now: number): Order {
    const pool = this.orderable();
    const n = Math.min(pool.length, 1 + (this.random() < 0.5 ? 1 : 0) + (this.level >= 5 && this.random() < 0.25 ? 1 : 0));
    const target = orderBasket(this.level) * (0.7 + 0.6 * this.random());
    const items: Record<string, number> = {};
    let value = 0;
    const picked = new Set<number>();
    while (picked.size < n) picked.add(drawIndex(pool, this.random));
    for (const i of picked) {
      const { id, value: v } = pool[i];
      const qty = Math.max(1, Math.min(12, Math.round(target / n / v)));
      items[id] = qty;
      this.stats.note(`asked ${id}`, 0);
      value += qty * v;
    }
    const special = this.level >= SPECIAL_LEVEL && this.random() < SPECIAL_CHANCE;
    return { items, value, since: now, special };
  }

  refillOrders(now: number): void {
    while (this.orders.length + this.nextOrderAt.length < orderSlots(this.level)) this.nextOrderAt.push(now);
    const due = this.nextOrderAt.filter((t) => t <= now);
    this.nextOrderAt = this.nextOrderAt.filter((t) => t > now);
    for (let i = 0; i < due.length; i++) this.orders.push(this.rollOrder(now));
  }

  /** The carts: rolled like the game's (CARTS), served as soon as the barn holds it, sent away after a day. */
  serveCarts(now: number): void {
    if (this.level >= CART_LEVEL) this.serveCart(now, 'marketCart');
    if (this.done('hall')) this.serveCart(now, 'hallCart');
    if (this.done('station') && !NO_LOT4_EXTRAS && !process.env.NO_TRAIN) this.serveTrain(now);
  }

  /** The little train: three raw goods, each wagon loaded and paid as soon as the barn holds it (the game's loadWagon). */
  serveTrain(now: number): void {
    const rule = CARTS.train;
    const cart = this.carts.train;
    if (!cart.order && now >= cart.nextAt) {
      const pool = this.orderable().filter((p) => isTrainGood(p.id as ItemId));
      const picked = new Set<number>();
      while (picked.size < Math.min(rule.kinds, pool.length)) picked.add(drawIndex(pool, this.random));
      const wagon = orderBasket(this.level) * TRAIN_WAGON_ORDERS;
      const items: Record<string, number> = {};
      let value = 0;
      for (const i of picked) {
        items[pool[i].id] = Math.min(TRAIN_WAGON_MAX, Math.max(5, Math.round(wagon / pool[i].value)));
        this.stats.note(`asked ${pool[i].id}`, 0);
        value += items[pool[i].id] * pool[i].value;
      }
      cart.order = { items, value, since: now, parcel: true };
      this.loaded.clear();
    }
    const order = cart.order;
    if (!order) return;
    const bonus = 1 + charmStep(this.charm).step.orderBonusPercent / 100;
    for (const [id, n] of Object.entries(order.items)) {
      if (this.loaded.has(id) || this.has(id) < n) continue;
      this.pay({ [id]: n }, 'commandes');
      const share = (valueOf(id as ItemId) * n) / order.value;
      this.earn(Math.round(order.value * rule.nuts * bonus * share), 'train');
      this.gainXp(Math.max(1, Math.round(order.value * rule.xp * share)), now, 'train');
      this.loaded.add(id);
    }
    if (this.loaded.size >= Object.keys(order.items).length) {
      this.mail.waiting++;
      this.count('order', 1);
      this.trainsFilled++;
      this.stats.note('train filled', now - order.since);
      cart.order = null;
      cart.nextAt = now + rule.backMinutes;
    }
  }

  serveCart(now: number, id: CartId): void {
    const rule = CARTS[id];
    const cart = this.carts[id];
    if (!cart.order && now >= cart.nextAt) {
      const pool = this.orderable();
      const kinds = Math.min(rule.kinds, pool.length);
      const picked = new Set<number>();
      while (picked.size < kinds) picked.add(drawIndex(pool, this.random));
      const total = rule.goods[0] + Math.floor(this.random() * (rule.goods[1] - rule.goods[0] + 1));
      const items: Record<string, number> = {};
      let value = 0;
      [...picked].forEach((i, k) => {
        const qty = Math.floor(total / kinds) + (k < total % kinds ? 1 : 0);
        items[pool[i].id] = qty;
        this.stats.note(`asked ${pool[i].id}`, 0);
        value += qty * pool[i].value;
      });
      cart.order = { items, value, since: now, parcel: this.random() < rule.parcelChance };
    }
    const order = cart.order;
    if (!order) return;
    const source = id === 'hallCart' ? 'halle' : 'charrette';
    if (this.canPay(order.items)) {
      this.pay(order.items, 'commandes');
      const bonus = 1 + charmStep(this.charm).step.orderBonusPercent / 100;
      this.earn(Math.round(order.value * rule.nuts * bonus), source);
      this.gainXp(Math.max(1, Math.round(order.value * rule.xp)), now, source);
      if (order.parcel) this.mail.waiting++;
      this.stats.note('cart served', now - order.since);
      this.count('order', 1);
      cart.order = null;
      cart.nextAt = now + rule.backMinutes;
    } else if (now - order.since > MIN_PER_DAY) {
      this.stats.note('cart sent away', MIN_PER_DAY);
      cart.order = null;
      cart.nextAt = now + CART_SENT_AWAY_MINUTES;
    }
  }
  // -----------------------------------------------
  // ONE ACTION ROUND (one game minute of a visit)
  // -----------------------------------------------

  act(now: number, visitEnd: number, nextVisit: number, rule: BoosterRule | null): void {
    this.now = now;
    this.collect(now);
    this.refillOrders(now);
    this.serveOrders(now);
    this.serveCarts(now);
    this.feedProjects(now);
    this.buy(now);
    this.feedAnimals(now);
    this.queueMachines(now);
    this.plant(now, visitEnd, nextVisit);
    if (rule) this.useBoosters(now);
    this.sellSurplus();
    this.buyDecor(now);
    this.buyShowpieces(now);
    if (!process.env.NO_STYLES) this.buyStyles();
  }

  collect(now: number): void {
    for (const f of this.fields) {
      if (f.crop && f.readyAt <= now) {
        this.add(f.crop.id, f.crop.yield);
        this.count('harvest', f.crop.yield);
        this.gainXp(f.crop.xp, now, 'champs');
        f.crop = null;
      }
    }
    for (const machine of this.machines.values()) {
      while (machine.queue.length && machine.queue[0].readyAt <= now) {
        const job = machine.queue.shift()!;
        this.add(job.recipe.id, job.recipe.count);
        this.count('produce', job.recipe.count);
        this.gainXp(job.recipe.xp, now, 'machines');
      }
    }
    for (const a of ANIMALS) {
      const pen = this.pens.get(a.id);
      if (!pen) continue;
      const bonus = this.bonusOf(a.id);
      pen.forEach((readyAt, i) => {
        if (readyAt >= 0 && readyAt <= now) {
          const got = bonus[i] > 0 && this.random() < bonus[i] ? 2 : 1;
          this.add(a.product, got);
          this.flowNote(a.product, 'produits', got);
          this.count(`collect:${a.product}`, got);
          this.gainXp(a.xp, now, 'animaux');
          pen[i] = -1;
        }
      });
    }
    this.hazels.forEach((readyAt, i) => {
      if (readyAt <= now) {
        this.earn(Math.round(treeNuts(HAZEL_PERCENT, this.level) * (1 - TREE_NUTS_SPREAD + 2 * TREE_NUTS_SPREAD * this.random())), 'noisetiers');
        this.gainXp(HAZEL.xp, now, 'noisetiers');
        this.hazels[i] = now + HAZEL.minutes;
      }
    });
    for (const t of this.fruitTrees) {
      if (t.readyAt > now) continue;
      this.add(t.tree.item, t.tree.count);
      this.gainXp(t.tree.xp, now, 'arbres fruitiers');
      t.readyAt = now + t.tree.minutes;
    }
  }

  serveOrders(now: number): void {
    const ready = this.orders.filter((o) => this.canPay(o.items)).sort((a, b) => b.value - a.value);
    for (const order of ready) {
      if (!this.canPay(order.items)) continue;
      this.pay(order.items, 'commandes');
      const bonus = 1 + charmStep(this.charm).step.orderBonusPercent / 100;
      this.earn(Math.round(order.value * ORDER_COINS * bonus * (order.special ? 2 : 1)), order.special ? 'coups de coeur' : 'commandes');
      if (order.special) this.mail.waiting++;
      this.gainXp(Math.round(order.value * ORDER_XP), now, 'commandes');
      this.stats.note('order served', now - order.since);
      this.count('order', 1);
      this.orders.splice(this.orders.indexOf(order), 1);
      this.nextOrderAt.push(now + 1);
    }
    // An order waiting for a whole day is refused: a new one comes 15 minutes later.
    for (const order of [...this.orders]) {
      if (now - order.since > MIN_PER_DAY) {
        this.stats.note('order refused', MIN_PER_DAY);
        for (const id of Object.keys(order.items)) this.stats.note(`refused for ${id}`, 0);
        this.orders.splice(this.orders.indexOf(order), 1);
        this.nextOrderAt.push(now + 15);
      }
    }
  }

  /** Every open project takes what the barn holds for its stage; a full stage is paid as soon as the purse allows. */
  feedProjects(now: number): void {
    for (const p of SIM_PROJECTS) {
      if (this.done(p.id)) continue;
      if (!this.projectOpen.has(p.id)) {
        if (this.level < p.level || !inSeason(p.data, dateOf(now))) continue;
        this.projectOpen.add(p.id);
      }
      const n = this.projectStage[p.id] ?? 0;
      const stage = p.stages[n];
      const paid = (this.projectPaid[p.id] ??= {});
      for (const [id, k] of Object.entries(stage.items)) {
        const give = Math.min(this.has(id), k - (paid[id] ?? 0));
        if (give > 0) {
          this.stock[id] -= give;
          this.flowNote(id, 'projets', give);
          paid[id] = (paid[id] ?? 0) + give;
          if ((paid[id] ?? 0) >= k) this.lastGiven[p.id] = id;
        }
      }
      const itemsDone = Object.entries(stage.items).every(([id, k]) => (paid[id] ?? 0) >= k);
      if (itemsDone && this.coins >= stage.coins) {
        this.coins -= stage.coins;
        this.count('projects', stage.coins);
        this.gainXp(stage.xp, now, p.id === 'bridge' ? 'pont' : 'projets');
        this.claim(stage.reward, now);
        // STAGE_LOG=1: when each stage ends, and the item that came last (the one that held it back).
        if (process.env.STAGE_LOG) console.log(`  etape ${p.id} ${n + 1}/${p.stages.length} j${(now / MIN_PER_DAY).toFixed(1)} (dernier : ${this.lastGiven[p.id] ?? '?'})`);
        this.projectStage[p.id] = n + 1;
        this.projectPaid[p.id] = {};
        if (n + 1 === p.stages.length) this.projectDoneAt[p.id] = now;
      }
    }
  }

  /** A stage's reward: parcels to the mailbox, free land cleared like a bought one, decorations placed for their charm. */
  claim(reward: Reward | undefined, now: number): void {
    if (!reward) return;
    this.mail.waiting += reward.parcels ?? 0;
    for (let i = 0; i < (reward.land ?? 0); i++) {
      this.landGifts++;
      for (let k = 0; k < OBSTACLES_PER_PARCEL; k++) this.obstacles.push(this.rollObstacle());
    }
    this.boosters.fertilizer += reward.boosters?.fertilizer ?? 0;
    this.boosters.wateringCan += reward.boosters?.wateringCan ?? 0;
    this.boosters.hourglass += reward.boosters?.hourglass ?? 0;
    for (const [id, k] of Object.entries(reward.decor ?? {})) for (let i = 0; i < (k ?? 0); i++) this.placeDecor(placeable(id as PlaceableId), now);
    for (const id of reward.styles ?? []) this.album[id] ??= now;
    for (const id of reward.breeds ?? []) {
      this.waitingBreeds.push(id);
      this.album[id] ??= now;
    }
  }

  /** At each visit, once the lake is done: every fish in the pond is caught (a missed one stays and is caught next). */
  goFishing(now: number): void {
    if (!this.done('lake')) return;
    const pond = this.pond;
    if (pond.nextAt < 0) pond.nextAt = now;
    while (pond.fish < POND_SIZE && now >= pond.nextAt) {
      pond.fish++;
      pond.nextAt += FISH_MINUTES;
    }
    if (pond.fish >= POND_SIZE) pond.nextAt = now + FISH_MINUTES;
    for (; pond.fish > 0; pond.fish--) {
      let roll = this.random() * FISH_WEIGHT;
      const fish = FISH.find((f) => (roll -= f.weight) < 0) ?? FISH[0];
      if (fish.orderPercent) this.earn(Math.round((averageOrderNuts(this.level) * fish.orderPercent) / 100), 'peche');
      else this.stock[fish.id] = this.has(fish.id) + 1;
      this.gainXp(fish.xp, now, 'peche');
      this.count('fish', 1);
    }
  }

  buy(now: number): void {
    const reserve = 20 + 5 * this.level;
    for (const m of MACHINES) {
      // The first copy as soon as it opens; another one only when every copy's queue is full, with the reserve kept.
      for (let n = 1; n <= m.copyLevels.length; n++) {
        if (this.machines.has(`${m.id}#${n}`)) continue;
        const busy = [...this.machines.values()].filter((x) => x.type === m.id).every((x) => x.queue.length >= x.slots);
        if (m.copyLevels[n - 1] > this.level || (n > 1 && !busy) || this.coins < m.price * n + (n > 1 ? reserve : 0)) break;
        this.coins -= m.price * n;
        this.machines.set(`${m.id}#${n}`, { type: m.id, slots: 2, queue: [] });
        this.stats.note(`built ${m.id}#${n}`, now);
      }
    }
    for (const a of ANIMALS) {
      if (a.level > this.level) continue;
      if (!this.pens.has(a.id)) {
        if (this.coins < a.penPrice) continue;
        this.coins -= a.penPrice;
        this.pens.set(a.id, []);
      }
      const pen = this.pens.get(a.id)!;
      // Another pen of the kind once all are full, when its level has come, with the reserve kept.
      const copies = this.penCount.get(a.id) ?? 1;
      const nextAt = a.penLevels[copies];
      if (pen.length >= this.room(a) && nextAt !== undefined && nextAt <= this.level && this.coins >= a.penPrice * (copies + 1) + reserve) {
        this.coins -= a.penPrice * (copies + 1);
        this.penCount.set(a.id, copies + 1);
      }
      // A pen step (one place more in every pen of the kind) once all are full and no more pen can be built.
      const step = PEN_STEPS[this.penSteps.get(a.id) ?? 0];
      const stepPrice = step ? step.priceFactor * a.penPrice : Infinity;
      if (!NO_LOT4_EXTRAS && !process.env.NO_PEN_STEPS && step && pen.length >= this.room(a) && a.penLevels[copies] === undefined && Math.max(step.level, a.level) <= this.level && this.coins >= stepPrice + reserve * 2 + this.cushion) {
        this.coins -= stepPrice;
        this.penStepSpent += stepPrice;
        this.penSteps.set(a.id, (this.penSteps.get(a.id) ?? 0) + 1);
      }
      // A rare animal waiting for room takes the next place before a bought one.
      if (this.waitingBreeds.length) this.placeBreeds();
      while (pen.length < this.room(a) && this.coins >= animalPrice(a, pen.length) + reserve) {
        this.coins -= animalPrice(a, pen.length);
        pen.push(-1);
        this.bonusOf(a.id).push(0);
      }
    }
    while (this.fields.length < maxFields(this.level) && this.coins >= fieldPrice(this.fieldsBought) + reserve) {
      this.coins -= fieldPrice(this.fieldsBought);
      this.fieldsBought++;
      this.fields.push({ crop: null, readyAt: 0 });
    }
    while (this.level >= HAZEL.level && this.hazels.length < HAZEL.max && this.coins >= HAZEL.price + reserve) {
      this.coins -= HAZEL.price;
      this.hazels.push(now + HAZEL.minutes);
    }
    for (const tree of FRUIT_TREES) {
      const owned = () => this.fruitTrees.filter((t) => t.tree === tree).length;
      while (this.level >= tree.level && owned() < tree.max && this.coins >= tree.price + reserve) {
        this.coins -= tree.price;
        this.fruitTrees.push({ tree, readyAt: now + tree.minutes });
      }
    }
    for (const machine of this.machines.values()) {
      const price = SLOT_PRICES[machine.slots - 2];
      if (price !== undefined && this.coins >= price * 2 + reserve) {
        this.coins -= price;
        machine.slots++;
      }
    }
    // Land last: what is left over clears the wild, then buys the next parcel.
    this.obstacles.sort((a, b) => a.cost - b.cost);
    while (this.obstacles.length && this.coins >= this.obstacles[0].cost + reserve * 2) {
      const o = this.obstacles.shift()!;
      this.coins -= o.cost;
      this.gainXp(o.xp, now, 'friche');
    }
    const parcel = PARCELS[this.parcelsBought];
    if (parcel && !this.obstacles.length && parcel.level <= this.level && this.coins >= parcel.price + reserve * 2) {
      this.coins -= parcel.price;
      this.parcelsBought++;
      this.parcelAt[this.parcelsBought] = now;
      for (let i = 0; i < OBSTACLES_PER_PARCEL; i++) this.obstacles.push(this.rollObstacle());
    }
  }

  feedAnimals(now: number): void {
    for (const a of ANIMALS) {
      const pen = this.pens.get(a.id);
      if (!pen) continue;
      pen.forEach((readyAt, i) => {
        if (readyAt === -1 && this.has(a.feed) > 0) {
          this.stock[a.feed]--;
          pen[i] = now + a.minutes;
        }
      });
      const hungry = pen.filter((t) => t === -1).length;
      if (hungry) this.stats.note(`hungry ${a.id}`, hungry);
    }
  }

  queueMachines(now: number): void {
    const want = this.demand();
    for (const machine of this.machines.values()) {
      while (machine.queue.length < machine.slots) {
        const options = this.recipes().filter((r) => r.machine === machine.type && this.canPay(r.inputs));
        const wanted = options.filter((r) => (want.get(r.id) ?? 0) > 0);
        const extra = options.filter((r) => !r.feed && this.has(r.id) + this.queued(r.id) < 3);
        const pick = (wanted.length ? wanted : extra).sort((a, b) => b.value * b.count - a.value * a.count)[0];
        if (!pick) break;
        this.pay(pick.inputs, 'recettes');
        const start = machine.queue.length ? machine.queue[machine.queue.length - 1].readyAt : now;
        machine.queue.push({ recipe: pick, readyAt: start + pick.minutes });
        this.stats.note(`machine ${machine.type}`, pick.minutes);
        this.stats.note(`made ${pick.id}`, pick.count);
        want.set(pick.id, (want.get(pick.id) ?? 0) - pick.count);
      }
    }
  }

  queued(id: string): number {
    let n = 0;
    for (const m of this.machines.values()) for (const j of m.queue) if (j.recipe.id === id) n += j.recipe.count;
    return n;
  }

  plant(now: number, visitEnd: number, nextVisit: number): void {
    const want = this.demand();
    const empty = this.fields.filter((f) => !f.crop);
    for (const f of empty) {
      const crops = this.crops().filter((c) => this.coins >= c.seed);
      if (!crops.length) return;
      const short = crops.filter((c) => (want.get(c.id) ?? 0) > 0).sort((a, b) => (want.get(b.id) ?? 0) - (want.get(a.id) ?? 0));
      let crop = short[0];
      if (!crop) {
        const score = (c: Crop) => c.yield * c.value - c.seed + 2 * c.xp;
        const inVisit = crops.filter((c) => c.minutes <= visitEnd - now);
        const forNext = crops.filter((c) => c.minutes <= nextVisit - now);
        if (inVisit.length) crop = inVisit.sort((a, b) => score(b) / b.minutes - score(a) / a.minutes)[0];
        else if (forNext.length) crop = forNext.sort((a, b) => score(b) - score(a))[0];
        else crop = crops.sort((a, b) => a.minutes - b.minutes)[0];
      }
      this.coins -= crop.seed;
      f.crop = crop;
      f.readyAt = now + crop.minutes;
      want.set(crop.id, (want.get(crop.id) ?? 0) - crop.yield);
    }
  }

  useBoosters(now: number): void {
    const growing = this.fields.filter((f) => f.crop && f.readyAt > now).sort((a, b) => b.readyAt - a.readyAt);
    if (this.boosters.wateringCan > 0 && growing.reduce((s, f) => s + (f.readyAt - now), 0) > 120 * Math.max(1, growing.length / 2)) {
      this.boosters.wateringCan--;
      this.used.wateringCan++;
      for (const f of growing) f.readyAt = now + (f.readyAt - now) / 2;
    }
    // A hurried player boosts first what an order or the bridge waits for, then the longest waits.
    const want = this.demand();
    const wanted = (id: string) => (want.get(id) ?? 0) > 0;
    const fields = growing.filter((f) => wanted(f.crop!.id) || f.readyAt - now >= 10);
    fields.sort((a, b) => Number(wanted(b.crop!.id)) - Number(wanted(a.crop!.id)) || b.readyAt - a.readyAt);
    for (const f of fields) {
      if (this.boosters.fertilizer <= 0) break;
      this.boosters.fertilizer--;
      this.used.fertilizer++;
      f.readyAt = now;
    }
    for (const m of this.machines.values()) {
      const head = m.queue[0];
      if (!head || this.boosters.hourglass <= 0) continue;
      if (!wanted(head.recipe.id) && head.readyAt - now < 30) continue;
      this.boosters.hourglass--;
      this.used.hourglass++;
      const cut = Math.min(60, head.readyAt - now);
      for (const job of m.queue) job.readyAt -= cut;
    }
    for (const a of ANIMALS) {
      const pen = this.pens.get(a.id) ?? [];
      pen.forEach((readyAt, i) => {
        if (readyAt > now && this.boosters.hourglass > 0 && (wanted(a.product) || readyAt - now >= 30)) {
          this.boosters.hourglass--;
          this.used.hourglass++;
          pen[i] = Math.max(now, readyAt - 60);
        }
      });
    }
  }

  sellSurplus(): void {
    if (this.keeps) return;
    const want = this.demand();
    for (const [id, n] of Object.entries(this.stock)) {
      const keep = 20 + Math.max(0, want.get(id) ?? 0);
      if (n > keep && !RECIPES.find((r) => r.id === id)?.feed) {
        const value = CROPS.find((c) => c.id === id)?.value ?? RECIPES.find((r) => r.id === id)?.value ?? ANIMALS.find((a) => a.product === id)?.value ?? 0;
        this.earn(Math.floor((n - keep) * value * MERCHANT_SHARE), 'vente');
        this.flowNote(id, 'vendus', n - keep);
        this.count('sell', n - keep);
        this.stock[id] = keep;
      }
    }
  }
}

// -----------------------------------------------
// RUN
// -----------------------------------------------

function play(profile: Profile, seed: number): Farm {
  const farm = new Farm(seed);
  farm.decor = profile.decor ?? null;
  farm.keeps = !!profile.keeps;
  farm.cushion = profile.cushion ?? 0;
  const visits = [...profile.visits].sort((a, b) => a[0] - b[0]);
  for (let day = 0; day < DAYS; day++) {
    const rule = profile.boosters;
    if (rule) {
      const unlimited = rule.shop.fertilizer === Infinity;
      farm.boosters.fertilizer = unlimited ? 1e9 : farm.boosters.fertilizer + rule.shop.fertilizer + rule.fromGames;
      farm.boosters.wateringCan = unlimited ? 1e9 : farm.boosters.wateringCan + rule.shop.wateringCan;
      farm.boosters.hourglass = unlimited ? 1e9 : farm.boosters.hourglass + rule.shop.hourglass;
    }
    visits.forEach(([start, length], i) => {
      const begin = day * MIN_PER_DAY + start;
      farm.openMail(begin);
      farm.goFishing(begin);
      const end = begin + length;
      const next = i + 1 < visits.length ? day * MIN_PER_DAY + visits[i + 1][0] : (day + 1) * MIN_PER_DAY + visits[0][0];
      for (let t = begin; t < end; t++) {
        farm.act(t, end, next, rule);
        farm.tipStrollers();
      }
      farm.playMinutes += length;
    });
    // The 3 small daily tasks, done over the day; a 4th once the school is repaired.
    const tasks = DAILY.tasks + (farm.done('school') ? 1 : 0);
    farm.earn(tasks * DAILY.coins(farm.level) + DAILY.chestCoins(farm.level), 'taches');
    farm.gainXp(tasks * DAILY.xp(farm.level), (day + 1) * MIN_PER_DAY - 1, 'taches');
    farm.boosters.hourglass += DAILY.chestHourglass;
    farm.mail.waiting += dailyChestReward(farm.level).parcels ?? 0;
    farm.boosters.fertilizer += tasks;
    if (day + 1 === ELOISE_DAY) farm.snapshot = farm.describe(day + 1);
    const albumDone = !process.env.ALBUM || SIM_TREASURES.every((t) => farm.album[t.id] !== undefined);
    if (farm.level >= MAX_LEVEL && SIM_PROJECTS.every((p) => farm.done(p.id)) && albumDone && !process.env.PLAY_ON) break;
  }
  farm.endAt = Math.min(DAYS * MIN_PER_DAY, farm.levelAt[MAX_LEVEL] ?? Infinity);
  return farm;
}

const when = (t: number | undefined) => (t === undefined ? '   -  ' : `j${(t / MIN_PER_DAY + 1).toFixed(1).padStart(5)}`);

console.log(`La ferme - ${DAYS} jours max, graine ${SEED}`);
console.log(`XP par niveau : ${Array.from({ length: MAX_LEVEL - 1 }, (_, i) => XP_TO_NEXT(i + 1)).join(' ')}`);
const shown = process.env.ALL_LEVELS ? Array.from({ length: MAX_LEVEL - 1 }, (_, i) => i + 2) : [2, 3, 5, 7, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50].filter((l) => l <= MAX_LEVEL);
console.log(`\n${'profil'.padEnd(32)}${shown.map((l) => `niv${l}`.padStart(8)).join('')}    pont   jeu/jour  boosters (engrais/arrosoir/sablier)`);
// PROFILE="Reguliere (,Posee (" plays only the profiles whose name holds one of these.
const PICKED = process.env.PROFILE ? PROFILES.filter((p) => process.env.PROFILE!.split(',').some((k) => p.name.includes(k))) : PROFILES;
for (const profile of PICKED) {
  const farm = play(profile, SEED);
  const minutesPerDay = profile.visits.reduce((s, v) => s + v[1], 0);
  console.log(
    `${profile.name.padEnd(32)}${shown.map((l) => when(farm.levelAt[l]).padStart(8)).join('')}  ${when(farm.bridgeDoneAt >= 0 ? farm.bridgeDoneAt : undefined)}   ${String(minutesPerDay).padStart(4)} min  ${farm.used.fertilizer}/${farm.used.wateringCan}/${farm.used.hourglass}`,
  );
  const steps = CHARM_STEPS.slice(1).map((s, i) => `${s.min} ${when(farm.charmAt[i + 1]).trim()}`).join(' · ');
  const deco = farm.decor ? `, deco : ${farm.decorBought} achats, ${Math.round(farm.decorSpent)} Eloisettes` : '';
  console.log(`    charme ${Math.round(farm.charm)} a la fin ; paliers : ${steps}${deco}`);
  console.log(`    grands projets : ${SIM_PROJECTS.filter((p) => p.id !== 'bridge').map((p) => `${p.id} ${farm.projectStage[p.id] ?? 0}/${p.stages.length} ${when(farm.projectDoneAt[p.id]).trim()}`).join(' · ')} ; terrains offerts ${farm.landGifts} ; poissons ${farm.tally.fish ?? 0} ; Eloisettes donnees aux projets ${Math.round(farm.tally.projects ?? 0)}`);
  if (PARCELS.length > 10) console.log(`    terrains du sud : ${PARCELS.slice(10).map((p, i) => `${p.price / 1000}k ${when(farm.parcelAt[11 + i]).trim()}`).join(' · ')}`);
  console.log(`    grandes pieces : ${DECOR.filter((p) => p.showpiece).map((p) => `${p.id} ${when(farm.showpieceAt[p.id]).trim()}`).join(' · ')}`);
  const stylesBy = (l: number) => Math.max(0, ...farm.stylesAt.slice(0, l + 1).filter((n) => n !== undefined));
  console.log(`    styles : ${farm.styles.size} achetes (${Math.round(farm.styleSpent)} Eloisettes) ; au niv10 ${stylesBy(10)}, niv15 ${stylesBy(15)}, niv20 ${stylesBy(20)}, niv30 ${stylesBy(30)} ; colis : ${['cherry', 'icing', 'winter', 'golden'].map((id) => `${id} ${when(farm.album[id]).trim()}`).join(' · ')}`);
  if (MAX_LEVEL > 31) {
    const date = (t: number | undefined) => (t === undefined ? '-' : new Date(dateOf(t)).toISOString().slice(5, 10).split('-').reverse().join('/'));
    console.log(`    niv 31-50 : ${[31, 35, 40, 45, 50].map((l) => `niv${l} ${date(farm.levelAt[l])}`).join(' · ')} ; enclos agrandis ${[...farm.penSteps.values()].reduce((a, b) => a + b, 0)} (${Math.round(farm.penStepSpent)} Eloisettes) ; trains remplis ${farm.trainsFilled} ; colis de mi-niveau jusqu'au niv ${farm.halfParcel || '-'}`);
    console.log(`    place : ${farm.footprint()}`);
  }
  if (farm.snapshot && (process.env.ELOISE || profile.keeps)) console.log('    ' + farm.snapshot);
  if (process.env.PLAY_ON || profile.keeps) {
    const lastShowpiece = DECOR.filter((p) => p.showpiece).map((p) => farm.showpieceAt[p.id]);
    console.log(`    tout achete : terrains ${when(farm.parcelsBought === PARCELS.length ? farm.parcelAt[PARCELS.length] : undefined).trim()}, grandes pieces ${when(lastShowpiece.every((t) => t !== undefined) ? Math.max(...(lastShowpiece as number[])) : undefined).trim()}, styles ${when(farm.stylesDoneAt).trim()} (${farm.styles.size}/${ALL_SHOP_STYLES}) ; Eloisettes en poche a la fin ${Math.round(farm.coins)}`);
  }
  console.log(`    styles de decos : ${DECOR_STYLES.map((s) => `${s.id} ${when(farm.album[s.id]).trim()}`).join(' · ')}`);
  if (process.env.FARM_DETAIL) {
    console.log(`    XP : ${shares(farm.xpFrom)}\n    Eloisettes : ${shares(farm.coinsFrom)}`);
    console.log(`    ${detail(farm)}`);
  }
  if (process.env.ALBUM) {
    const found = SIM_TREASURES.filter((t) => farm.album[t.id] !== undefined);
    const done = found.length === SIM_TREASURES.length ? Math.max(...found.map((t) => farm.album[t.id])) : undefined;
    console.log(`    album ${found.length}/${SIM_TREASURES.length}, complet ${when(done).trim()} ; colis ouverts ${farm.mail.opened}`);
    console.log(`    tresors : ${SIM_TREASURES.map((t) => `${t.id}=${when(farm.album[t.id]).trim()}`).join(' ')}`);
  }
}

/** FARM_DETAIL: orders, cart, machines, items asked, Eloisettes in hand, before the last level. */
function detail(farm: Farm): string {
  const { count, minutes } = farm.stats;
  const n = (k: string) => count[k] ?? 0;
  const hours = (k: string) => (n(k) ? (minutes[k] / n(k) / 60).toFixed(1) : '-');
  const lines = [
    `commandes servies ${n('order served')} (attente moy. ${hours('order served')} h), refusees ${n('order refused')} ; charrette servie ${n('cart served')} (attente ${hours('cart served')} h), renvoyee ${n('cart sent away')}`,
  ];
  // Share of the time each machine type worked, from the day its first copy was built (copies count as more time).
  const use = MACHINES.map((m) => {
    const built = [1, 2, 3, 4, 5].filter((k) => count[`built ${m.id}#${k}`]).map((k) => minutes[`built ${m.id}#${k}`]);
    if (!built.length) return `${m.id} jamais`;
    const open = built.reduce((s, t) => s + (farm.endAt - t), 0);
    return `${m.id} ${Math.round((100 * (minutes[`machine ${m.id}`] ?? 0)) / open)}% x${built.length}`;
  });
  lines.push(`machines : ${use.join(', ')}`);
  lines.push(`animaux affames (animal x tour) : ${ANIMALS.map((a) => `${a.id} ${minutes[`hungry ${a.id}`] ?? 0}`).join(', ')}`);
  const asked = Object.keys(count).filter((k) => k.startsWith('asked ')).map((k) => [k.slice(6), count[k]] as const).sort((a, b) => a[1] - b[1]);
  const refused = Object.keys(count).filter((k) => k.startsWith('refused for ')).map((k) => [k.slice(12), count[k]] as const).sort((a, b) => b[1] - a[1]);
  const neverAsked = [...new Set([...CROPS.map((c) => c.id), ...RECIPES.filter((r) => !r.feed).map((r) => r.id), ...ANIMALS.map((a) => a.product), ...FRUIT_TREES.map((t) => t.item)])].filter((id) => !count[`asked ${id}`]);
  const neverMade = RECIPES.filter((r) => !r.feed && !count[`made ${r.id}`]).map((r) => r.id);
  lines.push(`moins demandes : ${asked.slice(0, 8).map(([id, k]) => `${id} ${k}`).join(', ')} ; jamais demandes : ${neverAsked.join(', ') || '-'}`);
  lines.push(`commandes refusees a cause de : ${refused.slice(0, 8).map(([id, k]) => `${id} ${k}`).join(', ') || '-'} ; jamais fabriques : ${neverMade.join(', ') || '-'}`);
  for (const id of FLOW_WATCH) {
    const bands = FLOW_BANDS.map(([from, to]) => {
      const k = (why: string) => farm.flow[`${id}|${from}-${to}|${why}`] ?? 0;
      return k('produits') || k('recettes') ? `niv${from}-${to} produits ${k('produits')}, recettes ${k('recettes')}, commandes ${k('commandes')}, vendus ${k('vendus')}` : '';
    }).filter(Boolean);
    if (bands.length) lines.push(`${id} : ${bands.join(' ; ')}`);
  }
  lines.push(`Eloisettes en poche : ${[10, 15, 20, 25, 30].filter((l) => farm.coinsAt[l] !== undefined).map((l) => `niv${l} ${Math.round(farm.coinsAt[l])}`).join(', ')}`);
  return lines.join('\n    ');
}

function shares(book: Record<string, number>): string {
  const total = Object.values(book).reduce((a, b) => a + b, 0);
  return Object.entries(book)
    .sort((a, b) => b[1] - a[1])
    .map(([source, n]) => `${source} ${Math.round((100 * n) / total)}%`)
    .join(', ');
}
