import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { MACHINES, MACHINE_IDS, MACHINE_PRICE_GROWTH, RECIPES, RECIPE_IDS, type MachineId, type RecipeId } from '../data/machines';
import {
  COINS_PER_CONTRACT, CONTRACT_BONUS, CONTRACT_MINUTES, DAILY_COINS, DOUBLE_SHARE, FIRST_CONTRACTS, HOLD_MINUTES, LEVEL_XP, REACTOR, TIERS,
  type ReactorStage, type Tier,
} from '../data/progress';
import type { Piece } from './layout';
import { noItems, type Contents, type ItemCounts } from './simulation';

// Credits, levels, contracts, purchases and works. No clock and no display: times and chance come as arguments.

export const FACTORY_VERSION = 1;
const CONTRACT_COUNT = 3;

export interface Contract {
  id: number;
  items: Partial<ItemCounts>;
}

export interface FactoryState {
  version: number;
  credits: number;
  xp: number;
  hold: ItemCounts;
  owned: Record<MachineId, number>;
  /** Index of the reactor's stage, and what was already given for the next one. */
  reactor: number;
  reactorGiven: Partial<ItemCounts>;
  contracts: Contract[];
  nextContract: number;
  pieces: Piece[];
  contents: Contents[];
  /** Everything is played up to this time. */
  playedUntil: number;
  coins: { day: string; given: number };
  /** When each level, reactor stage and tier was reached, to compare a real game with the pace aimed at. */
  milestones: Record<string, number>;
}

export function newFactory(now: number): FactoryState {
  const state: FactoryState = {
    version: FACTORY_VERSION, credits: 0, xp: 0, hold: noItems(),
    owned: Object.fromEntries(MACHINE_IDS.map((id) => [id, MACHINES[id].given])) as Record<MachineId, number>,
    reactor: 0, reactorGiven: {}, contracts: [], nextContract: 1, pieces: [], contents: [], playedUntil: now, coins: { day: '', given: 0 },
    milestones: { start: now },
  };
  state.contracts = FIRST_CONTRACTS.map((count) => ({ id: state.nextContract++, items: { ferriteIngot: count } }));
  return state;
}

export function levelOf(state: FactoryState): number {
  return LEVEL_XP.filter((xp) => state.xp >= xp).length;
}

/** Share of the way to the next level, 1 at the last one. */
export function levelProgress(state: FactoryState): number {
  const level = levelOf(state);
  if (level >= LEVEL_XP.length) return 1;
  return (state.xp - LEVEL_XP[level - 1]) / (LEVEL_XP[level] - LEVEL_XP[level - 1]);
}

export function capacityAt(level: number): ItemCounts {
  const capacity = noItems();
  for (const item of ITEM_IDS) capacity[item] = Math.round(ITEMS[item].perMinute * HOLD_MINUTES[level - 1]);
  return capacity;
}

export function recipesFor(state: FactoryState, machine: MachineId): RecipeId[] {
  const level = levelOf(state);
  return RECIPE_IDS.filter((id) => RECIPES[id].machine === machine && RECIPES[id].level <= level);
}

// Machines.

export function machinePrice(state: FactoryState, id: MachineId): number {
  const bought = state.owned[id] - MACHINES[id].given;
  const price = MACHINES[id].price * MACHINE_PRICE_GROWTH ** bought;
  const rounding = price < 100 ? 5 : price < 1000 ? 10 : 100;
  return Math.round(price / rounding) * rounding;
}

export function buyMachine(state: FactoryState, id: MachineId): boolean {
  const price = machinePrice(state, id);
  if (levelOf(state) < MACHINES[id].level || state.credits < price) return false;
  state.credits -= price;
  state.owned[id]++;
  return true;
}

// Reactor.

export function reactorPower(state: FactoryState): number {
  return REACTOR[state.reactor].power;
}

export function nextReactor(state: FactoryState): ReactorStage | null {
  return REACTOR[state.reactor + 1] ?? null;
}

/** Gives the works all the hold has of what they still need. Returns how many items were given. */
export function giveToReactor(state: FactoryState): number {
  const next = nextReactor(state);
  if (!next) return 0;
  let given = 0;
  for (const [item, needed] of Object.entries(next.items) as [ItemId, number][]) {
    const count = Math.min(state.hold[item], needed - (state.reactorGiven[item] ?? 0));
    state.hold[item] -= count;
    state.reactorGiven[item] = (state.reactorGiven[item] ?? 0) + count;
    given += count;
  }
  return given;
}

export function canUpgradeReactor(state: FactoryState): boolean {
  const next = nextReactor(state);
  return next !== null && state.credits >= next.credits && (Object.entries(next.items) as [ItemId, number][]).every(([item, needed]) => (state.reactorGiven[item] ?? 0) >= needed);
}

export function upgradeReactor(state: FactoryState, now: number): boolean {
  if (!canUpgradeReactor(state)) return false;
  state.credits -= nextReactor(state)!.credits;
  state.reactor++;
  state.reactorGiven = {};
  state.milestones[`reactor${state.reactor}`] = now;
  return true;
}

// Contracts.

export function contractValue(contract: Contract): number {
  return (Object.entries(contract.items) as [ItemId, number][]).reduce((sum, [item, count]) => sum + ITEMS[item].value * count, 0);
}

export function contractCredits(contract: Contract): number {
  return Math.round(contractValue(contract) * CONTRACT_BONUS);
}

export function canDeliver(state: FactoryState, contract: Contract): boolean {
  return (Object.entries(contract.items) as [ItemId, number][]).every(([item, count]) => state.hold[item] >= count);
}

export interface Delivery {
  credits: number;
  /** Coins of the site. */
  coins: number;
  /** The level just reached, if any. */
  newLevel: number | null;
}

export function deliver(state: FactoryState, id: number, now: number, day: string, random: () => number): Delivery | null {
  const contract = state.contracts.find((candidate) => candidate.id === id);
  if (!contract || !canDeliver(state, contract)) return null;
  for (const [item, count] of Object.entries(contract.items) as [ItemId, number][]) state.hold[item] -= count;
  const before = levelOf(state);
  const credits = contractCredits(contract);
  state.credits += credits;
  state.xp += Math.round(contractValue(contract));
  const level = levelOf(state);
  for (let reached = before + 1; reached <= level; reached++) state.milestones[`level${reached}`] = now;
  if (state.coins.day !== day) state.coins = { day, given: 0 };
  const coins = Math.min(COINS_PER_CONTRACT, DAILY_COINS - state.coins.given);
  state.coins.given += coins;
  replaceContract(state, id, random);
  return { credits, coins, newLevel: level > before ? level : null };
}

/** Another contract in the place of this one: free, as often as wanted. */
export function replaceContract(state: FactoryState, id: number, random: () => number): void {
  const index = state.contracts.findIndex((contract) => contract.id === id);
  if (index >= 0) state.contracts[index] = drawContract(state, index, random);
}

/** Missing contracts are drawn again (a save read with some it could not understand). */
export function fillContracts(state: FactoryState, random: () => number): void {
  while (state.contracts.length < CONTRACT_COUNT) state.contracts.push(drawContract(state, state.contracts.length, random));
}

/** The first contract only asks for what the machines owned can make: there is always a way to earn credits. */
function drawContract(state: FactoryState, place: number, random: () => number): Contract {
  const level = levelOf(state);
  const others = state.contracts.filter((_, i) => i !== place).flatMap((contract) => Object.keys(contract.items));
  const asked = ITEM_IDS.filter((item) => (ITEMS[item].askedFrom ?? Infinity) <= level && (place > 0 || canMake(state, item)));
  const fresh = asked.filter((item) => !others.includes(item));
  const pool = fresh.length > 0 ? fresh : asked;
  // The latest items come up more often.
  const draw = (from: ItemId[]): ItemId => {
    const weights = from.map((item) => (ITEMS[item].askedFrom ?? 1) >= level - 1 ? 3 : 1);
    let left = random() * weights.reduce((sum, weight) => sum + weight, 0);
    return from.find((_, i) => (left -= weights[i]) < 0) ?? from[from.length - 1];
  };
  const [least, most] = CONTRACT_MINUTES[level - 1];
  const first = draw(pool);
  const second = level >= 3 && pool.length > 1 && random() < DOUBLE_SHARE ? draw(pool.filter((item) => item !== first)) : null;
  const items: Partial<ItemCounts> = {};
  for (const item of second ? [first, second] : [first]) {
    const minutes = (least + random() * (most - least)) / (second ? 2 : 1);
    items[item] = Math.max(10, Math.round((minutes * ITEMS[item].perMinute) / 10) * 10);
  }
  return { id: state.nextContract++, items };
}

/** Whether the machines owned can make an item from ore. */
export function canMake(state: FactoryState, item: ItemId): boolean {
  const level = levelOf(state);
  return RECIPE_IDS.some((id) => {
    const recipe = RECIPES[id];
    return recipe.output === item && recipe.level <= level && state.owned[recipe.machine] > 0 && (Object.keys(recipe.inputs) as ItemId[]).every((input) => canMake(state, input));
  });
}

// Tiers.

export function isTierDone(state: FactoryState, tier: Tier): boolean {
  return state.milestones[`tier:${tier.id}`] !== undefined;
}

/** The tiers these measured rates complete: their item comes in fast enough and nothing is drawn from the hold. */
export function completeTiers(state: FactoryState, rates: ItemCounts, now: number): Tier[] {
  if (ITEM_IDS.some((item) => rates[item] < 0)) return [];
  const level = levelOf(state);
  const done = TIERS.filter((tier) => tier.level <= level && !isTierDone(state, tier) && rates[tier.item] >= tier.perMinute);
  for (const tier of done) {
    state.milestones[`tier:${tier.id}`] = now;
    state.credits += tier.credits;
  }
  return done;
}
