// The pace of L'Usine Filante: plays a whole game with the real rules of the projects, the hold, the reactor and the
// speeds, and tells on which day each project is done. Rooms are not drawn: the player is assumed to lay out the
// machines it owns as well as its profile allows, and the rates are those of the recipes, which the engine meets
// (tools/factory-check.mjs measures them on real layouts).
//
// node tools/factory-sim.mjs [days]

import { ITEMS, ITEM_IDS, type ItemId } from '../src/games/factory/data/items';
import { BASE_WORK, MACHINES, MACHINE_IDS, RECIPES, RECIPE_IDS, SPEED_STEP, perMinute, type MachineId } from '../src/games/factory/data/machines';
import { CONTRACT_BONUS } from '../src/games/factory/data/progress';
import { PROJECTS, type Project } from '../src/games/factory/data/projects';
import { floorCells } from '../src/games/factory/data/rooms';
import {
  askable, buyMachine, canFinish, capacityOf, finishProject, giveTo, givenTo, isRecipeUnlocked, machinePrice, newFactory, openProjects, reactorPower,
  roomOf, speedLevels, type FactoryState,
} from '../src/games/factory/logic/progress';

const DAYS = Number(process.argv[2] ?? 30);
const MINUTE = 60_000;
/** Floor cells a machine takes with its belts, measured on the layouts of the checks (8 in the square room). */
const CELLS_PER_MACHINE = 8;

/** What held the last plan back most: space in the rooms or power. */
let limit: 'place' | 'énergie' = 'énergie';

function machineRoom(state: FactoryState): number {
  return state.rooms.reduce((sum, room) => sum + Math.floor(floorCells(roomOf(room)) / CELLS_PER_MACHINE), 0);
}

interface Profile {
  name: string;
  /** Hours of the day the player comes by. */
  visits: number[];
  /** Share of the ideal rates its layouts reach. */
  skill: number;
}

const PROFILES: Profile[] = [
  { name: '10 visites par jour', visits: [8, 9.6, 11.2, 12.8, 14.4, 16, 17.6, 19.2, 20.8, 22.4], skill: 0.85 },
  { name: '3 visites par jour', visits: [8, 13, 21], skill: 0.85 },
  { name: '10 visites, agencements moyens', visits: [8, 9.6, 11.2, 12.8, 14.4, 16, 17.6, 19.2, 20.8, 22.4], skill: 0.65 },
];

/** What making one item a minute asks for: machines of each kind, and power. */
interface Cost {
  machines: Record<MachineId, number>;
  power: number;
}

function costOf(state: FactoryState, item: ItemId): Cost | null {
  const speeds = speedLevels(state);
  const recipe = RECIPE_IDS.map((id) => RECIPES[id]).find((candidate, i) => candidate.output === item && isRecipeUnlocked(state, RECIPE_IDS[i]));
  if (!recipe) return null;
  const machines = Object.fromEntries(MACHINE_IDS.map((id) => [id, 0])) as Record<MachineId, number>;
  const speed = 1 + (SPEED_STEP * speeds[recipe.machine]) / BASE_WORK;
  machines[recipe.machine] += 1 / (perMinute(recipe) * speed);
  let power = MACHINES[recipe.machine].power * machines[recipe.machine];
  for (const [input, count] of Object.entries(recipe.inputs) as [ItemId, number][]) {
    const inner = costOf(state, input);
    if (!inner) return null;
    const perOutput = count / recipe.outputCount;
    for (const id of MACHINE_IDS) machines[id] += inner.machines[id] * perOutput;
    power += inner.power * perOutput;
  }
  return { machines, power };
}

/** Items a minute the ship makes of each item asked for, sharing what it has so that all the asks end together. */
function plan(state: FactoryState, asks: Partial<Record<ItemId, number>>, skill: number): Partial<Record<ItemId, number>> {
  const items = (Object.keys(asks) as ItemId[]).filter((item) => asks[item]! > 0);
  const costs = new Map(items.map((item) => [item, costOf(state, item)!]));
  let power = 0;
  let count = 0;
  const kinds = Object.fromEntries(MACHINE_IDS.map((id) => [id, 0])) as Record<MachineId, number>;
  for (const item of items) {
    const cost = costs.get(item)!;
    power += cost.power * asks[item]!;
    for (const id of MACHINE_IDS) {
      kinds[id] += cost.machines[id] * asks[item]!;
      count += cost.machines[id] * asks[item]!;
    }
  }
  // The share of every ask made in a minute: the tightest of power, room and machines owned decides.
  let share = Math.min(reactorPower(state) / power, machineRoom(state) / count);
  limit = machineRoom(state) / count < reactorPower(state) / power ? 'place' : 'énergie';
  for (const id of MACHINE_IDS) if (kinds[id] > 0) share = Math.min(share, state.owned[id] / kinds[id]);
  return Object.fromEntries(items.map((item) => [item, asks[item]! * share * skill]));
}

/** The kind of machine that holds the plan back most, if machines are what is missing. */
function scarceMachine(state: FactoryState, asks: Partial<Record<ItemId, number>>): MachineId | null {
  const need = Object.fromEntries(MACHINE_IDS.map((id) => [id, 0])) as Record<MachineId, number>;
  let power = 0;
  for (const [item, count] of Object.entries(asks) as [ItemId, number][]) {
    const cost = costOf(state, item)!;
    power += cost.power * count;
    for (const id of MACHINE_IDS) need[id] += cost.machines[id] * count;
  }
  const byPower = reactorPower(state) / power;
  let worst: MachineId | null = null;
  let worstShare = byPower;
  for (const id of MACHINE_IDS) if (need[id] > 0 && state.owned[id] / need[id] < worstShare) [worst, worstShare] = [id, state.owned[id] / need[id]];
  return worst;
}

/** Credits an item brings once sold through contracts. */
function sellValue(item: ItemId): number {
  return ITEMS[item].value * CONTRACT_BONUS;
}

/** The item that brings most credits for the power it takes. */
function bestSale(state: FactoryState): ItemId {
  const known = askable(state);
  return known.reduce((best, item) => (sellValue(item) / costOf(state, item)!.power > sellValue(best) / costOf(state, best)!.power ? item : best), known[0]);
}

/** The open project that costs least for what the ship makes now: the one a player would aim at. */
function target(state: FactoryState): Project | null {
  // Plans of recipes are a choice of layout, not a step: left out of the race.
  const open = openProjects(state).filter((project) => project.unlock.kind !== 'plan');
  if (open.length === 0) return null;
  const weight = (project: Project): number => {
    const items = (Object.entries(project.items) as [ItemId, number][]).reduce((sum, [item, count]) => sum + Math.max(0, count - (givenTo(state, project.id)[item] ?? 0)) * costOf(state, item)!.power, 0);
    return items + (project.credits / sellValue(bestSale(state))) * costOf(state, bestSale(state))!.power;
  };
  return open.reduce((best, project) => (weight(project) < weight(best) ? project : best));
}

function play(profile: Profile): { done: Map<string, number>; state: FactoryState } {
  const state = newFactory(0);
  const done = new Map<string, number>();
  let rates: Partial<Record<ItemId, number>> = {};
  let last = 0;
  const times = Array.from({ length: DAYS }, (_, day) => profile.visits.map((hour) => (day * 24 + hour) * 60 * MINUTE)).flat();
  // The first visit lasts: the first chain is built and the first projects follow within minutes.
  for (const now of [8 * 60 * MINUTE, ...Array.from({ length: 12 }, (_, i) => (8 * 60 + 5 * (i + 1)) * MINUTE), ...times.slice(1)]) {
    const capacity = capacityOf(state);
    for (const item of ITEM_IDS) state.hold[item] = Math.min(capacity[item], state.hold[item] + (rates[item] ?? 0) * ((now - last) / MINUTE));
    last = now;
    const goal = target(state);
    // Sell what the goal does not need: contracts can be exchanged until one fits.
    for (const item of askable(state)) {
      const kept = goal ? Math.max(0, (goal.items[item] ?? 0) - (givenTo(state, goal.id)[item] ?? 0)) : 0;
      const sold = Math.max(0, Math.floor(state.hold[item] - kept));
      state.credits += Math.round(sold * sellValue(item));
      state.hold[item] -= sold;
    }
    for (let next = target(state); next; next = target(state)) {
      giveTo(state, next);
      if (!canFinish(state, next)) break;
      const before = reactorPower(state);
      finishProject(state, next, now);
      done.set(next.id, now);
      if (process.env.POWER && profile === PROFILES[0] && reactorPower(state) !== before) console.log(`${when(now)} ${next.id} : ${reactorPower(state)} ⚡`);
    }
    const aim = target(state);
    if (!aim) break;
    const asks: Partial<Record<ItemId, number>> = {};
    for (const [item, count] of Object.entries(aim.items) as [ItemId, number][]) asks[item] = Math.max(0, count - (givenTo(state, aim.id)[item] ?? 0) - state.hold[item]);
    const sale = bestSale(state);
    const missing = Math.max(0, aim.credits - state.credits);
    asks[sale] = (asks[sale] ?? 0) + missing / sellValue(sale);
    // Machines are bought when they are what holds the ship back, without eating more than a quarter of the credits.
    for (let scarce = scarceMachine(state, asks); scarce && machinePrice(state, scarce) <= state.credits / 4; scarce = scarceMachine(state, asks)) buyMachine(state, scarce);
    rates = plan(state, asks, profile.skill);
    if (profile === PROFILES[0]) limits.push({ now, limit, power: reactorPower(state), cells: state.rooms.reduce((sum, room) => sum + floorCells(roomOf(room)), 0) });
  }
  return { done, state };
}

function when(time: number | undefined): string {
  if (time === undefined) return '   -   ';
  const hours = time / 60 / MINUTE;
  return `j${String(Math.floor(hours / 24) + 1).padStart(2)} ${String(Math.floor(hours % 24)).padStart(2, '0')} h`;
}

const limits: { now: number; limit: 'place' | 'énergie'; power: number; cells: number }[] = [];
const results = PROFILES.map((profile) => ({ profile, ...play(profile) }));
console.log(`Projet                         ${results.map(({ profile }) => profile.name.padEnd(32)).join('')}`);
for (const project of PROJECTS.filter((candidate) => !['speed', 'grow', 'plan'].includes(candidate.unlock.kind))) {
  console.log(`${project.name.padEnd(31)}${results.map(({ done }) => when(done.get(project.id)).padEnd(32)).join('')}`);
}
for (const room of results[0].state.rooms) {
  console.log(`${`${roomOf(room).id} : agrandie`.padEnd(31)}${results.map(({ done }) => [1, 2, 3, 4].map((size) => done.has(`grow:${room.id}:${size}`) ? when(done.get(`grow:${room.id}:${size}`)).trim() : '').filter(Boolean).join(', ').padEnd(32)).join('')}`);
}
for (const id of MACHINE_IDS) {
  console.log(`${`${MACHINES[id].name} : vitesse`.padEnd(31)}${results.map(({ state }) => `niveau ${speedLevels(state)[id]} au j${DAYS}`.padEnd(32)).join('')}`);
}
// Long stretches without anything new, for the reference profile.
const reference = [...results[0].done.entries()].sort((a, b) => a[1] - b[1]);
let gap = 0;
for (let i = 1; i < reference.length; i++) gap = Math.max(gap, reference[i][1] - reference[i - 1][1]);
console.log(`\nPlus longue attente entre deux projets (10 visites) : ${(gap / 60 / MINUTE).toFixed(1)} h`);
if (process.env.GAPS) for (let i = 1; i < reference.length; i++) if (reference[i][1] - reference[i - 1][1] > 20 * 60 * MINUTE) console.log(`  attente de ${((reference[i][1] - reference[i - 1][1]) / 60 / MINUTE).toFixed(0)} h avant ${reference[i][0]} (${when(reference[i][1])})`);
console.log('Crédits par minute et par ⚡ :', ITEM_IDS.filter((item) => !ITEMS[item].ore).map((item) => {
  const state = newFactory(0);
  state.done = PROJECTS.filter((project) => project.unlock.kind !== 'speed').map((project) => project.id);
  const cost = costOf(state, item as ItemId);
  return `${ITEMS[item].name} ${cost ? (sellValue(item as ItemId) / cost.power).toFixed(2) : '?'}`;
}).join(', '));
// Space or power: which holds the ship back, day after day (reference profile). Both should, in turn.
const byDay = new Map<number, { place: number; all: number; power: number; cells: number }>();
for (const { now, limit: held, power, cells } of limits) {
  const day = Math.floor(now / 60 / MINUTE / 24) + 1;
  const entry = byDay.get(day) ?? { place: 0, all: 0, power, cells };
  entry.all++;
  if (held === 'place') entry.place++;
  entry.power = power;
  entry.cells = cells;
  byDay.set(day, entry);
}
console.log('Ce qui manque (10 visites), par jour : place / énergie, et en fin de jour ⚡ et cases de sol');
console.log([...byDay].filter(([day]) => day <= 24).map(([day, { place, all, power, cells }]) => `j${day} ${Math.round((place / all) * 100)} % place, ${power} ⚡, ${cells} cases`).join('\n'));
