import { ITEM_IDS, MELTS, UNSTABLE, UNSTORED, type ItemId } from '../data/items';
import { BASE_WORK, BELT_STEPS, SPEED_STEP, type MachineId, type Recipe } from '../data/machines';
import { exitsOf, pieceAt, recipeOf, takesFrom, type Direction, type Piece } from './layout';

// The factory's engine: fixed steps, no clock, no randomness, no display. The same steps give the same result
// whether they are played live or all at once.

export interface CarriedItem {
  item: ItemId;
  /** The way it was going when it came onto the belt. */
  from: Direction;
  /** Steps done on this belt; at BELT_STEPS it waits for room ahead. */
  progress: number;
  /** For an item that melts: cells of belt gone over, this one included. */
  cells?: number;
}

/** What a piece holds, as stored in the save. */
export interface Contents {
  id: number;
  /** Belt and splitter: one place; crossing: one per line, up and down then left and right. */
  slots: (CarriedItem | null)[];
  inputs: Partial<Record<ItemId, number>>;
  /** Finished items waiting to leave. */
  ready: number;
  /** Work left before the item being made is done, BASE_WORK a step at the base speed; 0 when nothing is being made. */
  workLeft: number;
  /** Which source goes first next time: two lines that meet take turns. */
  turn: number;
  /** Splitter: which exit goes first next time. */
  exitTurn: number;
}

interface PieceState extends Contents {
  piece: Piece;
  recipe: Recipe | null;
  /** Those that send their items here, and the way these arrive. */
  sources: { state: PieceState; dir: Direction }[];
  exits: { state: PieceState; dir: Direction }[];
  /** Belts, splitters and crossings beside it, for an unstable item it carries; a crossing is its own neighbour. */
  near: PieceState[];
}

export type PieceStatus = { kind: 'active' } | { kind: 'waiting'; missing: ItemId } | { kind: 'blocked' };

/** Inputs and finished items a machine keeps in advance, in number of recipes. */
const RESERVE = 2;

export type ItemCounts = Record<ItemId, number>;

export function noItems(): ItemCounts {
  return Object.fromEntries(ITEM_IDS.map((id) => [id, 0])) as ItemCounts;
}

export class RoomSimulation {
  /** Every item ever made and used up: made - used is always what is in the hold and in the room. */
  readonly made = noItems();
  readonly used = noItems();
  /** What the hatches brought to the hold, less what they took from it. */
  readonly stored = noItems();
  /** The same two apart: taken from the hold by the arrival docks, sent to it by the shipping docks. */
  readonly taken = noItems();
  readonly sent = noItems();
  private states: PieceState[] = [];
  private byId = new Map<number, PieceState>();

  /**
   * The hold is the ship's own; `capacity` is how much of each item the hatches may fill it to; `speeds` holds the
   * speed level of each kind of machine, read at every step.
   */
  constructor(readonly hold: ItemCounts, public capacity: ItemCounts, readonly speeds: Readonly<Record<MachineId, number>>) {}

  /** Changes the layout. A piece that is moved, turned or taken away gives its items back to the hold. */
  setPieces(pieces: Piece[]): void {
    const former = this.byId;
    this.byId = new Map();
    const states = pieces.map((piece) => {
      const known = former.get(piece.id);
      const kept = known && isSamePiece(known.piece, piece) ? known : null;
      if (kept) former.delete(piece.id);
      const state = kept ?? emptyState(piece);
      state.sources = [];
      state.exits = [];
      state.near = [];
      this.byId.set(piece.id, state);
      return state;
    });
    for (const gone of former.values()) this.giveBack(gone);

    for (const state of states) {
      for (const { dir, cell } of exitsOf(state.piece)) {
        const target = pieceAt(pieces, cell);
        if (!target || !takesFrom(target, dir)) continue;
        const next = this.byId.get(target.id)!;
        state.exits.push({ state: next, dir });
        next.sources.push({ state, dir });
      }
    }
    const carriers = new Map<string, PieceState>();
    for (const state of states) if (state.slots.length > 0) carriers.set(`${state.piece.x},${state.piece.y}`, state);
    for (const state of states) {
      if (state.slots.length === 0) continue;
      const { x, y } = state.piece;
      state.near = [[0, -1], [1, 0], [0, 1], [-1, 0]].flatMap(([dx, dy]) => carriers.get(`${x + dx},${y + dy}`) ?? []);
      if (state.piece.type === 'crossing') state.near.push(state);
    }
    for (const state of states) {
      if (state.turn >= state.sources.length) state.turn = 0;
      if (state.exitTurn >= state.exits.length) state.exitTurn = 0;
    }
    this.states = downstreamFirst(states);
  }

  /** Takes up a saved room where it was. */
  restore(pieces: Piece[], contents: Contents[]): void {
    this.setPieces(pieces);
    for (const saved of contents) {
      const state = this.byId.get(saved.id);
      if (!state) continue;
      state.slots = state.slots.map((_, i) => (saved.slots[i] ? { ...saved.slots[i] } : null));
      state.inputs = { ...saved.inputs };
      state.ready = saved.ready;
      state.workLeft = saved.workLeft;
      state.turn = Math.min(saved.turn, Math.max(0, state.sources.length - 1));
      state.exitTurn = Math.min(saved.exitTurn, Math.max(0, state.exits.length - 1));
    }
  }

  contents(): Contents[] {
    return this.states.map(({ id, slots, inputs, ready, workLeft, turn, exitTurn }) => ({
      id, slots: slots.map((slot) => (slot ? { ...slot } : null)), inputs: { ...inputs }, ready, workLeft, turn, exitTurn,
    }));
  }

  step(): void {
    for (const state of this.states) {
      for (let i = 0; i < state.slots.length; i++) {
        const slot = state.slots[i];
        if (slot !== null && slot.progress < BELT_STEPS && !(UNSTABLE[slot.item] && stalledBy(state, slot))) slot.progress++;
      }
      if (state.recipe) this.work(state, state.recipe);
    }
    // From the end of the lines back to their start: a full line moves as one, without gaps.
    for (const state of this.states) if (state.sources.length > 0) this.receive(state);
  }

  carriedBy(id: number): CarriedItem[] {
    return this.byId.get(id)?.slots.filter((slot) => slot !== null) ?? [];
  }

  /** Unstable items stopped on a belt, and the belt beside that stops each. */
  stalls(): { piece: Piece; by: Piece }[] {
    const stalls: { piece: Piece; by: Piece }[] = [];
    for (const state of this.states) {
      for (const slot of state.slots) {
        const by = slot && UNSTABLE[slot.item] ? stalledBy(state, slot) : null;
        if (by && by !== state) stalls.push({ piece: state.piece, by: by.piece });
        else if (by) stalls.push({ piece: state.piece, by: state.piece });
      }
    }
    return stalls;
  }

  /** Share of the current item already made, 0 when idle. */
  progressOf(piece: Piece): number {
    const state = this.byId.get(piece.id);
    return state?.recipe && state.workLeft > 0 ? 1 - state.workLeft / (state.recipe.steps * BASE_WORK) : 0;
  }

  /** For a machine, and for a hatchOut whose hold is full; null for the rest. */
  statusOf(piece: Piece): PieceStatus | null {
    const state = this.byId.get(piece.id);
    if (!state) return null;
    if (piece.type === 'hatchOut') return this.refusedBy(state) ? { kind: 'blocked' } : null;
    if (!state.recipe) return null;
    if (state.workLeft > 0) return { kind: 'active' };
    if (isFull(state, state.recipe)) return { kind: 'blocked' };
    const missing = missingInput(state, state.recipe);
    return missing ? { kind: 'waiting', missing } : { kind: 'active' };
  }

  /** The item a hatchOut cannot store: the hold is full of it, or it is never stored. */
  fullItemAt(piece: Piece): ItemId | null {
    const state = this.byId.get(piece.id);
    return state ? this.refusedBy(state) : null;
  }

  /** Items on the belts and in the machines, those being used by a recipe not included. */
  itemsInRoom(): ItemCounts {
    const counts = noItems();
    for (const state of this.states) for (const [item, count] of contentsOf(state)) counts[item] += count;
    return counts;
  }

  private refusedBy(state: PieceState): ItemId | null {
    for (const { state: source, dir } of state.sources) {
      const item = this.offered(source, dir);
      if (item !== null && !this.accepts(state, item, dir)) return item;
    }
    return null;
  }

  private work(state: PieceState, recipe: Recipe): void {
    if (state.workLeft > 0) {
      state.workLeft = Math.max(0, state.workLeft - BASE_WORK - SPEED_STEP * this.speeds[recipe.machine]);
      if (state.workLeft > 0) return;
      state.ready += recipe.outputCount;
      this.made[recipe.output] += recipe.outputCount;
    }
    if (isFull(state, recipe) || missingInput(state, recipe)) return;
    for (const item in recipe.inputs) {
      const count = recipe.inputs[item as ItemId]!;
      state.inputs[item as ItemId]! -= count;
      this.used[item as ItemId] += count;
    }
    state.workLeft = recipe.steps * BASE_WORK;
  }

  /** Takes what the sources offer: one item per free place for a belt, one from each source for a machine or a hatch. */
  private receive(state: PieceState): void {
    const { sources } = state;
    // A belt already carrying something takes nothing: most of the room, most of the time.
    if (state.slots.length === 1 && state.slots[0] !== null) return;
    const first = state.turn;
    for (let i = 0; i < sources.length; i++) {
      const index = (first + i) % sources.length;
      const { state: source, dir } = sources[index];
      const item = this.offered(source, dir);
      if (item === null || !this.accepts(state, item, dir)) continue;
      const cells = this.takeFrom(source, item, dir);
      this.putInto(state, item, dir, cells);
      state.turn = (index + 1) % sources.length;
    }
  }

  private offered(state: PieceState, dir: Direction): ItemId | null {
    const { piece } = state;
    if (piece.type === 'hatchIn') return piece.item && this.hold[piece.item] > 0 ? piece.item : null;
    if (state.recipe) return state.ready > 0 ? state.recipe.output : null;
    const slot = state.slots[piece.type === 'crossing' ? dir % 2 : 0];
    if (!slot || slot.progress < BELT_STEPS || (UNSTABLE[slot.item] && stalledBy(state, slot))) return null;
    if (piece.type === 'crossing') return slot.from === dir ? slot.item : null;
    if (piece.type !== 'splitter') return slot.item;
    // An exit gets the item only when none of those before it in the turn can take it.
    for (let i = 0; i < state.exits.length; i++) {
      const exit = state.exits[(state.exitTurn + i) % state.exits.length];
      if (exit.dir === dir) return slot.item;
      if (this.accepts(exit.state, slot.item, exit.dir)) return null;
    }
    return null;
  }

  private accepts(state: PieceState, item: ItemId, dir: Direction): boolean {
    if (state.piece.type === 'hatchOut') return !UNSTORED[item] && this.hold[item] < this.capacity[item];
    if (!state.recipe) return state.slots[state.piece.type === 'crossing' ? dir % 2 : 0] === null;
    const needed = state.recipe.inputs[item];
    return needed !== undefined && (state.inputs[item] ?? 0) < needed * RESERVE;
  }

  /** Returns the cells of belt the item has gone over so far. */
  private takeFrom(state: PieceState, item: ItemId, dir: Direction): number {
    if (state.piece.type === 'hatchIn') {
      this.hold[item]--;
      this.stored[item]--;
      this.taken[item]++;
      return 0;
    }
    if (state.recipe) {
      state.ready--;
      return 0;
    }
    const place = state.piece.type === 'crossing' ? dir % 2 : 0;
    const cells = state.slots[place]!.cells ?? 0;
    state.slots[place] = null;
    if (state.piece.type === 'splitter') state.exitTurn = (state.exits.findIndex((exit) => exit.dir === dir) + 1) % state.exits.length;
    return cells;
  }

  private putInto(state: PieceState, item: ItemId, dir: Direction, cells: number): void {
    if (state.piece.type === 'hatchOut') {
      this.hold[item]++;
      this.stored[item]++;
      this.sent[item]++;
    } else if (state.recipe) state.inputs[item] = (state.inputs[item] ?? 0) + 1;
    else {
      const melts = MELTS[item];
      if (melts === undefined) state.slots[state.piece.type === 'crossing' ? dir % 2 : 0] = { item, from: dir, progress: 0 };
      // Gone too far: it melts as it comes onto this belt, and is used up.
      else if (cells >= melts) this.used[item]++;
      else state.slots[state.piece.type === 'crossing' ? dir % 2 : 0] = { item, from: dir, progress: 0, cells: cells + 1 };
    }
  }

  private giveBack(state: PieceState): void {
    for (const [item, count] of contentsOf(state)) this.hold[item] += count;
    if (state.workLeft === 0 || !state.recipe) return;
    // The recipe being made is undone: its inputs were not used after all.
    for (const [item, count] of entries(state.recipe.inputs)) {
      this.hold[item] += count;
      this.used[item] -= count;
    }
  }
}

function emptyState(piece: Piece): PieceState {
  const places = piece.type === 'belt' || piece.type === 'splitter' ? 1 : piece.type === 'crossing' ? 2 : 0;
  return { id: piece.id, piece, recipe: recipeOf(piece), slots: new Array(places).fill(null), inputs: {}, ready: 0, workLeft: 0, turn: 0, exitTurn: 0, sources: [], exits: [], near: [] };
}

function entries(counts: Partial<Record<ItemId, number>>): [ItemId, number][] {
  return Object.entries(counts) as [ItemId, number][];
}

/** The belt beside that stops an unstable item: it carries another item. */
function stalledBy(state: PieceState, slot: CarriedItem): PieceState | null {
  for (const other of state.near) for (const near of other.slots) if (near !== null && near.item !== slot.item) return other;
  return null;
}

function isSamePiece(a: Piece, b: Piece): boolean {
  return a.type === b.type && a.x === b.x && a.y === b.y && a.dir === b.dir && a.item === b.item && a.recipe === b.recipe;
}

function contentsOf(state: PieceState): [ItemId, number][] {
  const contents = entries(state.inputs);
  for (const slot of state.slots) if (slot) contents.push([slot.item, 1]);
  if (state.recipe && state.ready > 0) contents.push([state.recipe.output, state.ready]);
  return contents;
}

function isFull(state: PieceState, recipe: Recipe): boolean {
  return state.ready + recipe.outputCount > recipe.outputCount * RESERVE;
}

function missingInput(state: PieceState, recipe: Recipe): ItemId | null {
  for (const item in recipe.inputs) if ((state.inputs[item as ItemId] ?? 0) < recipe.inputs[item as ItemId]!) return item as ItemId;
  return null;
}

/** Every piece after those it feeds; in a closed loop the order starts anywhere. */
function downstreamFirst(states: PieceState[]): PieceState[] {
  const ordered: PieceState[] = [];
  const seen = new Set<PieceState>();
  const visit = (state: PieceState): void => {
    if (seen.has(state)) return;
    seen.add(state);
    for (const exit of state.exits) visit(exit.state);
    ordered.push(state);
  };
  states.forEach(visit);
  return ordered;
}
