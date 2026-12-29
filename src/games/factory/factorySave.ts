import { readGame, writeGame } from '../../save';
import { ITEMS, ITEM_IDS, type ItemId } from './data/items';
import { BELT_STEPS, MACHINES, MACHINE_IDS, RECIPES } from './data/machines';
import { REACTOR } from './data/progress';
import { FIRST_ROOM } from './data/rooms';
import { isMachine, refusal, type Direction, type Piece, type PieceType } from './logic/layout';
import { FACTORY_VERSION, fillContracts, newFactory, type Contract, type FactoryState } from './logic/progress';
import { noItems, type CarriedItem, type Contents, type ItemCounts } from './logic/simulation';

// The 'factory' block of the site save. Read defensively: what is unknown or broken is dropped alone, the rest of the
// game is kept. FACTORY_VERSION goes up with each change of shape, with its migration here.

const GAME_ID = 'factory';
const LOOSE_TYPES: PieceType[] = ['belt', 'splitter', 'crossing', 'hatchIn', 'hatchOut'];

export type Loaded = { state: FactoryState } | { problem: 'newer' | 'unreadable' };

export function loadFactory(now: number): Loaded {
  const raw = readGame(GAME_ID);
  return raw === undefined ? { state: newFactory(now) } : readFactory(raw, now);
}

/** Throws when the browser refuses to write. */
export function saveFactory(state: FactoryState): void {
  writeGame(GAME_ID, state);
}

export function readFactory(raw: unknown, now: number): Loaded {
  const data = record(raw);
  if (typeof data.version !== 'number') return { problem: 'unreadable' };
  if (data.version > FACTORY_VERSION) return { problem: 'newer' };
  const state = newFactory(now);
  state.credits = count(data.credits);
  state.xp = count(data.xp);
  state.hold = { ...noItems(), ...itemCounts(data.hold) };
  const owned = record(data.owned);
  for (const id of MACHINE_IDS) state.owned[id] = Math.max(MACHINES[id].given, count(owned[id]));
  state.reactor = Math.min(REACTOR.length - 1, count(data.reactor));
  state.reactorGiven = itemCounts(data.reactorGiven);
  state.contracts = list(data.contracts).flatMap(readContract).slice(0, 3);
  state.nextContract = Math.max(count(data.nextContract), ...state.contracts.map((contract) => contract.id + 1), 1);
  state.pieces = readPieces(data.pieces);
  state.contents = list(data.contents).flatMap((entry) => readContents(entry, state.pieces));
  state.playedUntil = typeof data.playedUntil === 'number' && Number.isFinite(data.playedUntil) ? data.playedUntil : now;
  const coins = record(data.coins);
  state.coins = { day: typeof coins.day === 'string' ? coins.day : '', given: count(coins.given) };
  state.milestones = {};
  for (const [key, time] of Object.entries(record(data.milestones))) if (typeof time === 'number') state.milestones[key] = time;
  fillContracts(state, Math.random);
  return { state };
}

function readContract(raw: unknown): Contract[] {
  const data = record(raw);
  const items = itemCounts(data.items);
  for (const item of Object.keys(items) as ItemId[]) if (!items[item] || ITEMS[item].askedFrom === undefined) delete items[item];
  return Object.keys(items).length > 0 ? [{ id: count(data.id), items }] : [];
}

function readPieces(raw: unknown): Piece[] {
  const pieces: Piece[] = [];
  for (const entry of list(raw)) {
    const data = record(entry);
    const type = data.type as PieceType;
    if (!LOOSE_TYPES.includes(type) && !(typeof type === 'string' && Object.hasOwn(MACHINES, type))) continue;
    const { id, x, y, dir } = data as Record<string, number>;
    if (![id, x, y, dir].every(Number.isInteger) || id < 1 || dir < 0 || dir > 3 || pieces.some((piece) => piece.id === id)) continue;
    const piece: Piece = { id, type, x, y, dir: dir as Direction };
    if (type === 'hatchIn') {
      if (!isItem(data.item)) continue;
      piece.item = data.item;
    }
    if (isMachine(type)) {
      const recipe = data.recipe as keyof typeof RECIPES;
      if (typeof recipe !== 'string' || !Object.hasOwn(RECIPES, recipe) || RECIPES[recipe].machine !== type) continue;
      piece.recipe = recipe;
    }
    const overlapsBelt = pieces.some((other) => other.type === 'belt' && refusal(FIRST_ROOM, [{ ...other, type: 'crossing' }], [piece]) !== null);
    if (refusal(FIRST_ROOM, pieces, [piece]) === null && !overlapsBelt) pieces.push(piece);
  }
  return pieces;
}

function readContents(raw: unknown, pieces: Piece[]): Contents[] {
  const data = record(raw);
  const piece = pieces.find((candidate) => candidate.id === data.id);
  if (!piece) return [];
  const recipe = piece.recipe ? RECIPES[piece.recipe] : null;
  const inputs = itemCounts(data.inputs);
  for (const item of Object.keys(inputs) as ItemId[]) if (!recipe?.inputs[item]) delete inputs[item];
  return [{
    id: piece.id,
    slots: list(data.slots).slice(0, 2).map(readCarried),
    inputs,
    ready: recipe ? Math.min(count(data.ready), recipe.outputCount * 2) : 0,
    stepsLeft: recipe ? Math.min(count(data.stepsLeft), recipe.steps) : 0,
    turn: count(data.turn),
    exitTurn: count(data.exitTurn),
  }];
}

function readCarried(raw: unknown): CarriedItem | null {
  const data = record(raw);
  const from = data.from as number;
  if (!isItem(data.item) || !Number.isInteger(from) || from < 0 || from > 3) return null;
  return { item: data.item, from: from as Direction, progress: Math.min(BELT_STEPS, count(data.progress)) };
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function isItem(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.hasOwn(ITEMS, value);
}

function itemCounts(raw: unknown): Partial<ItemCounts> {
  const data = record(raw);
  const counts: Partial<ItemCounts> = {};
  for (const item of ITEM_IDS) if (data[item] !== undefined) counts[item] = count(data[item]);
  return counts;
}
