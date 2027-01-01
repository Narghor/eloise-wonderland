import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { MACHINES, MACHINE_IDS, MACHINE_PRICE_GROWTH, RECIPES, RECIPE_IDS, type MachineId, type RecipeId } from '../data/machines';
import { COINS_PER_CONTRACT, CONTRACT_BONUS, CONTRACT_MINUTES, DAILY_COINS, DOUBLE_SHARE, FIRST_CONTRACTS, GUIDE_PLATES, TIERS, type Tier } from '../data/progress';
import { PROJECTS, PROJECT_BY_ID, START_HOLD_MINUTES, START_POWER, roomProject, type Project } from '../data/projects';
import { roomAt, roomName as plannedName, type Room, type RoomId } from '../data/rooms';
import { grownLayout, powerUsed, type Piece } from './layout';
import { noItems, type Contents, type ItemCounts } from './simulation';

// Credits, projects, contracts and purchases. No clock and no display: times and chance come as arguments.

export const FACTORY_VERSION = 2;
const CONTRACT_COUNT = 3;

export interface Contract {
  id: number;
  items: Partial<ItemCounts>;
}

/** A room of the ship that is open, and what stands in it. */
export interface OwnedRoom {
  id: RoomId;
  /** The name the player gave it, if any. */
  name?: string;
  /** How many times it grew. */
  size: number;
  pieces: Piece[];
  contents: Contents[];
}

export interface FactoryState {
  version: number;
  credits: number;
  hold: ItemCounts;
  owned: Record<MachineId, number>;
  /** Projects finished, in the order they were. */
  done: string[];
  /** What was already given to each project under way. */
  given: Record<string, Partial<ItemCounts>>;
  contracts: Contract[];
  nextContract: number;
  /** In the order they were opened: the simulation plays them in this order. */
  rooms: OwnedRoom[];
  /** Everything is played up to this time. */
  playedUntil: number;
  coins: { day: string; given: number };
  /** When each project, goal and first contract was reached, to compare a real game with the pace aimed at. */
  milestones: Record<string, number>;
  /** A setting: belts are traced a little above the finger, so that it does not hide them. */
  liftBelts?: boolean;
}

export function newFactory(now: number): FactoryState {
  const state: FactoryState = {
    version: FACTORY_VERSION, credits: 0, hold: noItems(),
    owned: Object.fromEntries(MACHINE_IDS.map((id) => [id, MACHINES[id].given])) as Record<MachineId, number>,
    done: [], given: {}, contracts: [], nextContract: 1, rooms: [{ id: 'square', size: 0, pieces: [], contents: [] }], playedUntil: now,
    // A new game is guided through its first minutes (logic/guide.ts).
    coins: { day: '', given: 0 }, milestones: { start: now, guide: now },
  };
  state.contracts = FIRST_CONTRACTS.map((count) => ({ id: state.nextContract++, items: { ferriteIngot: count } }));
  return state;
}

// What the projects done bring.

export function isDone(state: FactoryState, id: string): boolean {
  return state.done.includes(id);
}

function doneUnlocks(state: FactoryState): Project['unlock'][] {
  return state.done.flatMap((id) => PROJECT_BY_ID.get(id)?.unlock ?? []);
}

/** Power for the machines of the whole ship: that of the last step of the reactor. */
export function reactorPower(state: FactoryState): number {
  return doneUnlocks(state).reduce((power, unlock) => (unlock.kind === 'reactor' ? Math.max(power, unlock.power) : power), START_POWER);
}

export function holdMinutes(state: FactoryState): number {
  return doneUnlocks(state).reduce((minutes, unlock) => (unlock.kind === 'hold' ? Math.max(minutes, unlock.minutes) : minutes), START_HOLD_MINUTES);
}

/** How much of each item the hold keeps. */
export function capacityOf(state: FactoryState): ItemCounts {
  const minutes = holdMinutes(state);
  const capacity = noItems();
  for (const item of ITEM_IDS) capacity[item] = Math.round(ITEMS[item].perMinute * minutes);
  return capacity;
}

/** Speed levels of each kind of machine. */
export function speedLevels(state: FactoryState): Record<MachineId, number> {
  const levels = Object.fromEntries(MACHINE_IDS.map((id) => [id, 0])) as Record<MachineId, number>;
  for (const unlock of doneUnlocks(state)) if (unlock.kind === 'speed') levels[unlock.machine] = Math.max(levels[unlock.machine], unlock.level);
  return levels;
}

export function isMachineUnlocked(state: FactoryState, id: MachineId): boolean {
  const { project } = MACHINES[id];
  return project === undefined || isDone(state, project);
}

export function isRecipeUnlocked(state: FactoryState, id: RecipeId): boolean {
  const { project } = RECIPES[id];
  return project === undefined || isDone(state, project);
}

export function recipesFor(state: FactoryState, machine: MachineId): RecipeId[] {
  return RECIPE_IDS.filter((id) => RECIPES[id].machine === machine && isRecipeUnlocked(state, id));
}

export function splitterUnlocked(state: FactoryState): boolean {
  return doneUnlocks(state).some((unlock) => unlock.kind === 'splitter');
}

export function crossingUnlocked(state: FactoryState): boolean {
  return doneUnlocks(state).some((unlock) => unlock.kind === 'junctions');
}

/** Whether some unlocked recipe makes this item. */
export function isItemKnown(state: FactoryState, item: ItemId): boolean {
  return RECIPE_IDS.some((id) => RECIPES[id].output === item && isRecipeUnlocked(state, id));
}

/** Projects done that brought something new to make: contracts grow with it. */
export function stageOf(state: FactoryState): number {
  return doneUnlocks(state).filter((unlock) => unlock.kind === 'machine' || unlock.kind === 'recipes' || unlock.kind === 'room').length;
}

// Projects: items given from the hold in as many times as needed, then credits paid at once.

export type ProjectState = 'done' | 'open' | 'later';

export function projectState(state: FactoryState, project: Project): ProjectState {
  if (isDone(state, project.id)) return 'done';
  return project.needs.every((id) => isDone(state, id)) ? 'open' : 'later';
}

export function openProjects(state: FactoryState): Project[] {
  return PROJECTS.filter((project) => projectState(state, project) === 'open');
}

export function givenTo(state: FactoryState, id: string): Partial<ItemCounts> {
  return state.given[id] ?? {};
}

/** Whether the hold has something this open project still needs. */
export function canGive(state: FactoryState, project: Project): boolean {
  if (projectState(state, project) !== 'open') return false;
  return entries(project.items).some(([item, needed]) => state.hold[item] > 0 && (givenTo(state, project.id)[item] ?? 0) < needed);
}

/** Gives the project all the hold has of what it still needs. Returns how many items were given. */
export function giveTo(state: FactoryState, project: Project): number {
  if (projectState(state, project) !== 'open') return 0;
  const given = { ...givenTo(state, project.id) };
  let count = 0;
  for (const [item, needed] of entries(project.items)) {
    const taken = Math.min(state.hold[item], needed - (given[item] ?? 0));
    if (taken <= 0) continue;
    state.hold[item] -= taken;
    given[item] = (given[item] ?? 0) + taken;
    count += taken;
  }
  if (count > 0) state.given[project.id] = given;
  return count;
}

/** Whether every item is given: only the credits are left to pay. */
export function isFullyGiven(state: FactoryState, project: Project): boolean {
  return entries(project.items).every(([item, needed]) => (givenTo(state, project.id)[item] ?? 0) >= needed);
}

export function canFinish(state: FactoryState, project: Project): boolean {
  return projectState(state, project) === 'open' && state.credits >= project.credits && isFullyGiven(state, project);
}

/** What a growth did to the room: pieces that followed the edge, and machines sent back to the stock. */
export interface Granted {
  moved: number;
  removed: number;
}

export function finishProject(state: FactoryState, project: Project, now: number): Granted | null {
  if (!canFinish(state, project)) return null;
  state.credits -= project.credits;
  return grantProject(state, project, now);
}

/** What a finished project brings, once paid. */
export function grantProject(state: FactoryState, project: Project, now: number): Granted {
  delete state.given[project.id];
  state.done.push(project.id);
  state.milestones[project.id] = now;
  const { unlock } = project;
  if (unlock.kind === 'room' && !ownsRoom(state, unlock.room)) state.rooms.push({ id: unlock.room, size: 0, pieces: [], contents: [] });
  // A machine unlocked comes with one, to be set at once.
  for (const id of MACHINE_IDS) if (MACHINES[id].project === project.id) state.owned[id]++;
  // In the guide, plates pay for the next steps: a contract asks for a few.
  if (project.id === 'press' && state.milestones.guide !== undefined && state.milestones.guideDone === undefined && state.contracts.length > 0) {
    state.contracts[state.contracts.length - 1] = { id: state.nextContract++, items: { plate: GUIDE_PLATES } };
  }
  const room = unlock.kind === 'grow' ? state.rooms.find((candidate) => candidate.id === unlock.room) : undefined;
  if (!room || unlock.kind !== 'grow' || room.size >= unlock.size) return { moved: 0, removed: 0 };
  room.size = unlock.size;
  const grown = grownLayout(roomOf(room), room.pieces);
  room.pieces = grown.pieces;
  return { moved: grown.moved, removed: grown.removed.length };
}

/** For a closed room on the plan of the ship: whether its project can be seen, and a word about it. */
export function roomWorksState(state: FactoryState, room: RoomId): { open: boolean; text: string } {
  const project = roomProject(room);
  if (!project) return { open: false, text: 'Bientôt' };
  return projectState(state, project) === 'open' ? { open: true, text: 'Voir le projet' } : { open: true, text: 'Plus tard' };
}

function entries(counts: Partial<ItemCounts>): [ItemId, number][] {
  return Object.entries(counts) as [ItemId, number][];
}

// Machines: bought once, then set in any room.

/** Machines of a kind that were not bought: given at the start, or with the project that unlocked them. */
export function freeMachines(state: FactoryState, id: MachineId): number {
  const { given, project } = MACHINES[id];
  return given + (project !== undefined && isDone(state, project) ? 1 : 0);
}

export function machinePrice(state: FactoryState, id: MachineId): number {
  const bought = Math.max(0, state.owned[id] - freeMachines(state, id));
  const price = MACHINES[id].price * MACHINE_PRICE_GROWTH ** bought;
  const rounding = price < 100 ? 5 : price < 1000 ? 10 : 100;
  return Math.round(price / rounding) * rounding;
}

export function buyMachine(state: FactoryState, id: MachineId): boolean {
  const price = machinePrice(state, id);
  if (!isMachineUnlocked(state, id) || state.credits < price) return false;
  state.credits -= price;
  state.owned[id]++;
  return true;
}

/** Machines of this kind standing in any room. */
export function machinesPlaced(state: FactoryState, id: MachineId): number {
  return state.rooms.reduce((sum, room) => sum + room.pieces.filter((piece) => piece.type === id).length, 0);
}

// Rooms and power.

/** What the machines of every room take from the reactor. */
export function shipPowerUsed(state: FactoryState): number {
  return state.rooms.reduce((sum, room) => sum + powerUsed(room.pieces), 0);
}

export function roomName(room: OwnedRoom): string {
  return room.name ?? plannedName(room.id);
}

/** The floor of a room, at the size it grew to. */
export function roomOf(room: OwnedRoom): Room {
  return roomAt(room.id, room.size);
}

export function ownsRoom(state: FactoryState, id: RoomId): boolean {
  return state.rooms.some((room) => room.id === id);
}

// Contracts.

export function contractValue(contract: Contract): number {
  return entries(contract.items).reduce((sum, [item, count]) => sum + ITEMS[item].value * count, 0);
}

export function contractCredits(contract: Contract): number {
  return Math.round(contractValue(contract) * CONTRACT_BONUS);
}

export function canDeliver(state: FactoryState, contract: Contract): boolean {
  return entries(contract.items).every(([item, count]) => state.hold[item] >= count);
}

export interface Delivery {
  credits: number;
  /** Coins of the site. */
  coins: number;
}

export function deliver(state: FactoryState, id: number, now: number, day: string, random: () => number): Delivery | null {
  const contract = state.contracts.find((candidate) => candidate.id === id);
  if (!contract || !canDeliver(state, contract)) return null;
  for (const [item, count] of entries(contract.items)) state.hold[item] -= count;
  const credits = contractCredits(contract);
  state.credits += credits;
  state.milestones.contract1 ??= now;
  if (state.coins.day !== day) state.coins = { day, given: 0 };
  const coins = Math.min(COINS_PER_CONTRACT, DAILY_COINS - state.coins.given);
  state.coins.given += coins;
  replaceContract(state, id, random);
  return { credits, coins };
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

/** Items contracts may ask for: whatever the player knows how to make, ores apart. */
export function askable(state: FactoryState): ItemId[] {
  return ITEM_IDS.filter((item) => !ITEMS[item].ore && isItemKnown(state, item));
}

/** The first contract only asks for what the machines owned can make: there is always a way to earn credits. */
function drawContract(state: FactoryState, place: number, random: () => number): Contract {
  const others = state.contracts.filter((_, i) => i !== place).flatMap((contract) => Object.keys(contract.items));
  const asked = askable(state).filter((item) => place > 0 || canMake(state, item));
  const fresh = asked.filter((item) => !others.includes(item));
  const pool = fresh.length > 0 ? fresh : asked;
  // The most valuable items come up more often: they are what the player has just learnt to make.
  const draw = (from: ItemId[]): ItemId => {
    const weights = from.map((item) => Math.sqrt(ITEMS[item].value));
    let left = random() * weights.reduce((sum, weight) => sum + weight, 0);
    return from.find((_, i) => (left -= weights[i]) < 0) ?? from[from.length - 1];
  };
  const [least, most] = CONTRACT_MINUTES[Math.min(stageOf(state), CONTRACT_MINUTES.length - 1)];
  const capacity = capacityOf(state);
  const first = draw(pool);
  const second = askable(state).length >= 3 && pool.length > 1 && random() < DOUBLE_SHARE ? draw(pool.filter((item) => item !== first)) : null;
  const items: Partial<ItemCounts> = {};
  for (const item of second ? [first, second] : [first]) {
    const minutes = (least + random() * (most - least)) / (second ? 2 : 1);
    items[item] = Math.min(capacity[item], Math.max(10, Math.round((minutes * ITEMS[item].perMinute) / 10) * 10));
  }
  return { id: state.nextContract++, items };
}

/** Whether the machines owned can make an item from ore. */
export function canMake(state: FactoryState, item: ItemId): boolean {
  return RECIPE_IDS.some((id) => {
    const recipe = RECIPES[id];
    return recipe.output === item && isRecipeUnlocked(state, id) && state.owned[recipe.machine] > 0 && (Object.keys(recipe.inputs) as ItemId[]).every((input) => canMake(state, input));
  });
}

// Automation goals.

export function isTierDone(state: FactoryState, tier: Tier): boolean {
  return state.milestones[`tier:${tier.id}`] !== undefined;
}

/** Goals shown: those whose item the player knows how to make. */
export function knownTiers(state: FactoryState): Tier[] {
  return TIERS.filter((tier) => isItemKnown(state, tier.item));
}

/** The goals these measured rates reach: their item comes in fast enough and nothing is drawn from the hold. */
export function completeTiers(state: FactoryState, rates: ItemCounts, now: number): Tier[] {
  if (ITEM_IDS.some((item) => rates[item] < 0)) return [];
  const done = knownTiers(state).filter((tier) => !isTierDone(state, tier) && rates[tier.item] >= tier.perMinute);
  for (const tier of done) {
    state.milestones[`tier:${tier.id}`] = now;
    state.credits += tier.credits;
  }
  return done;
}
