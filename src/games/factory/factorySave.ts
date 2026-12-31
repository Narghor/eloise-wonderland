import { readGame, writeGame } from '../../save';
import { ITEMS, ITEM_IDS, type ItemId } from './data/items';
import { BASE_WORK, BELT_STEPS, MACHINES, MACHINE_IDS, RECIPES } from './data/machines';
import { PROJECT_BY_ID } from './data/projects';
import { ROOM_IDS, ROOM_NAME_LENGTH, roomAt, type Room, type RoomId } from './data/rooms';
import { isMachine, refusal, type Direction, type Piece, type PieceType } from './logic/layout';
import { FACTORY_VERSION, fillContracts, freeMachines, newFactory, type Contract, type FactoryState, type OwnedRoom } from './logic/progress';
import { noItems, type CarriedItem, type Contents, type ItemCounts } from './logic/simulation';

// The 'factory' block of the site save. Read defensively: what is unknown or broken is dropped alone, the rest of the
// game is kept. FACTORY_VERSION goes up with each change of shape, with its migration here.
// Version 1 had a single room (now the square one), levels instead of projects, and work counted in steps. Its
// layout and hold are kept; its progress is not: the game was only being tried out.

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
  state.hold = { ...noItems(), ...itemCounts(data.hold) };
  const owned = record(data.owned);
  for (const id of MACHINE_IDS) state.owned[id] = count(owned[id]);
  state.contracts = list(data.contracts).flatMap(readContract).slice(0, 3);
  state.nextContract = Math.max(count(data.nextContract), ...state.contracts.map((contract) => contract.id + 1), 1);
  const stepsToWork = data.version === 1 ? BASE_WORK : 1;
  if (data.version === 1) state.rooms = [readRoom({ id: 'square', pieces: data.pieces, contents: data.contents }, 0, stepsToWork)!];
  else {
    state.done = [...new Set(list(data.done).filter((id): id is string => typeof id === 'string' && PROJECT_BY_ID.has(id)))];
    // The splitter once came with the crossing.
    if (state.done.includes('junctions') && !state.done.includes('splitter')) state.done.push('splitter');
    // The size of a room is that of its last growth done: its layout is read on that floor.
    const sizeOf = (id: RoomId): number => state.done.reduce((size, done) => {
      const unlock = PROJECT_BY_ID.get(done)!.unlock;
      return unlock.kind === 'grow' && unlock.room === id ? Math.max(size, unlock.size) : size;
    }, 0);
    const rooms = list(data.rooms).flatMap((entry) => readRoom(entry, sizeOf, stepsToWork) ?? []);
    const square = rooms.find((room) => room.id === 'square') ?? { id: 'square', size: sizeOf('square'), pieces: [], contents: [] };
    state.rooms = [square, ...rooms.filter((room, i) => room.id !== 'square' && rooms.findIndex((other) => other.id === room.id) === i)];
    const given = record(data.given);
    for (const id of Object.keys(given)) if (PROJECT_BY_ID.has(id) && !state.done.includes(id)) state.given[id] = itemCounts(given[id]);
    // A room whose project is done is open, even if the save lost it.
    for (const id of state.done) {
      const unlock = PROJECT_BY_ID.get(id)!.unlock;
      if (unlock.kind === 'room' && !state.rooms.some((room) => room.id === unlock.room)) state.rooms.push({ id: unlock.room, size: sizeOf(unlock.room), pieces: [], contents: [] });
    }
    // And a room is open only through its project.
    state.rooms = state.rooms.filter((room) => room.id === 'square' || state.done.includes(`room:${room.id}`));
  }
  // Never fewer machines than were given.
  for (const id of MACHINE_IDS) state.owned[id] = Math.max(freeMachines(state, id), state.owned[id]);
  state.playedUntil = typeof data.playedUntil === 'number' && Number.isFinite(data.playedUntil) ? data.playedUntil : now;
  const coins = record(data.coins);
  state.coins = { day: typeof coins.day === 'string' ? coins.day : '', given: count(coins.given) };
  state.milestones = {};
  for (const [key, time] of Object.entries(record(data.milestones))) if (typeof time === 'number') state.milestones[key] = time;
  if (data.liftBelts === true) state.liftBelts = true;
  fillContracts(state, Math.random);
  return { state };
}

function readRoom(raw: unknown, sizeOf: number | ((id: RoomId) => number), stepsToWork: number): OwnedRoom | null {
  const data = record(raw);
  if (typeof data.id !== 'string' || !ROOM_IDS.includes(data.id as RoomId)) return null;
  const id = data.id as RoomId;
  const size = typeof sizeOf === 'number' ? sizeOf : sizeOf(id);
  const pieces = readPieces(roomAt(id, size), data.pieces);
  const owned: OwnedRoom = { id, size, pieces, contents: list(data.contents).flatMap((entry) => readContents(entry, pieces, stepsToWork)) };
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, ROOM_NAME_LENGTH) : '';
  if (name) owned.name = name;
  return owned;
}

function readContract(raw: unknown): Contract[] {
  const data = record(raw);
  const items = itemCounts(data.items);
  for (const item of Object.keys(items) as ItemId[]) if (!items[item] || ITEMS[item].ore) delete items[item];
  return Object.keys(items).length > 0 ? [{ id: count(data.id), items }] : [];
}

function readPieces(room: Room, raw: unknown): Piece[] {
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
    const overlapsBelt = pieces.some((other) => other.type === 'belt' && refusal(room, [{ ...other, type: 'crossing' }], [piece]) !== null);
    if (refusal(room, pieces, [piece]) === null && !overlapsBelt) pieces.push(piece);
  }
  return pieces;
}

function readContents(raw: unknown, pieces: Piece[], stepsToWork: number): Contents[] {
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
    workLeft: recipe ? Math.min(count(data.workLeft ?? data.stepsLeft) * stepsToWork, recipe.steps * BASE_WORK) : 0,
    turn: count(data.turn),
    exitTurn: count(data.exitTurn),
  }];
}

function readCarried(raw: unknown): CarriedItem | null {
  const data = record(raw);
  const from = data.from as number;
  if (!isItem(data.item) || !Number.isInteger(from) || from < 0 || from > 3) return null;
  const carried: CarriedItem = { item: data.item, from: from as Direction, progress: Math.min(BELT_STEPS, count(data.progress)) };
  const melts = ITEMS[data.item].melts;
  if (melts !== undefined) carried.cells = Math.min(melts, count(data.cells));
  return carried;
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
