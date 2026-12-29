import { ITEM_IDS, type ItemId } from '../data/items';
import { BELT_STEPS, MACHINES, type Recipe } from '../data/machines';
import { exitCell, isMachine, opposite, pieceAt, type Direction, type Piece } from './layout';

// The factory's engine: fixed steps, no clock, no randomness, no display. The same steps give the same result
// whether they are played live or all at once.

export interface CarriedItem {
  item: ItemId;
  /** The way it was going when it came onto the belt. */
  from: Direction;
  /** Steps done on this belt; at BELT_STEPS it waits for room ahead. */
  progress: number;
}

interface PieceState {
  piece: Piece;
  carried: CarriedItem | null;
  inputs: Partial<Record<ItemId, number>>;
  /** Finished items waiting to leave. */
  ready: number;
  /** Steps left before the item being made is done; 0 when nothing is being made. */
  stepsLeft: number;
  /** Those that send their items here, and which one goes first next time: two lines that meet take turns. */
  sources: PieceState[];
  turn: number;
}

export type MachineStatus = { kind: 'active' } | { kind: 'waiting'; missing: ItemId } | { kind: 'blocked' };

/** Inputs a machine keeps in advance, in number of recipes. */
const INPUT_RESERVE = 2;
/** Finished items a machine keeps before it stops. */
const OUTPUT_RESERVE = 2;

export type ItemCounts = Record<ItemId, number>;

export function noItems(): ItemCounts {
  return Object.fromEntries(ITEM_IDS.map((id) => [id, 0])) as ItemCounts;
}

export class RoomSimulation {
  readonly hold = noItems();
  /** Every item ever made and used up: made - used is always what is in the hold and in the room. */
  readonly made = noItems();
  readonly used = noItems();
  /** What the hatches brought to the hold, less what they took from it. */
  readonly stored = noItems();
  private states: PieceState[] = [];
  private byId = new Map<number, PieceState>();

  /** Changes the layout. A piece that is moved, turned or taken away gives its items back to the hold. */
  setPieces(pieces: Piece[]): void {
    const former = this.byId;
    this.byId = new Map();
    const states = pieces.map((piece) => {
      const known = former.get(piece.id);
      const kept = known && isSamePiece(known.piece, piece) ? known : null;
      if (kept) former.delete(piece.id);
      const state: PieceState = kept ?? { piece, carried: null, inputs: {}, ready: 0, stepsLeft: 0, sources: [], turn: 0 };
      state.sources = [];
      this.byId.set(piece.id, state);
      return state;
    });
    for (const gone of former.values()) this.giveBack(gone);

    const targets = new Map<PieceState, PieceState>();
    for (const state of states) {
      const target = this.targetOf(state.piece, pieces);
      if (!target) continue;
      targets.set(state, target);
      target.sources.push(state);
    }
    for (const state of states) if (state.turn >= state.sources.length) state.turn = 0;
    this.states = downstreamFirst(states, targets);
  }

  step(): void {
    for (const state of this.states) {
      if (state.carried && state.carried.progress < BELT_STEPS) state.carried.progress++;
      if (isMachine(state.piece.type)) this.work(state, MACHINES[state.piece.type].recipe);
    }
    // From the end of the lines back to their start: a full line moves as one, without gaps.
    for (const state of this.states) this.receive(state);
  }

  carriedBy(id: number): CarriedItem | null {
    return this.byId.get(id)?.carried ?? null;
  }

  /** Share of the current item already made, 0 when idle. */
  progressOf(piece: Piece): number {
    const state = this.byId.get(piece.id);
    if (!state || !isMachine(piece.type) || state.stepsLeft === 0) return 0;
    return 1 - state.stepsLeft / MACHINES[piece.type].recipe.steps;
  }

  statusOf(piece: Piece): MachineStatus | null {
    const state = this.byId.get(piece.id);
    if (!state || !isMachine(piece.type)) return null;
    const { recipe } = MACHINES[piece.type];
    if (state.stepsLeft > 0) return { kind: 'active' };
    if (isFull(state, recipe)) return { kind: 'blocked' };
    const missing = missingInput(state, recipe);
    return missing ? { kind: 'waiting', missing } : { kind: 'active' };
  }

  /** Items on the belts and in the machines, those being used by a recipe not included. */
  itemsInRoom(): ItemCounts {
    const counts = noItems();
    for (const state of this.states) for (const [item, count] of contentsOf(state)) counts[item] += count;
    return counts;
  }

  private work(state: PieceState, recipe: Recipe): void {
    if (state.stepsLeft > 0) {
      state.stepsLeft--;
      if (state.stepsLeft > 0) return;
      state.ready += recipe.outputCount;
      this.made[recipe.output] += recipe.outputCount;
    }
    if (isFull(state, recipe) || missingInput(state, recipe)) return;
    for (const [item, count] of entries(recipe.inputs)) {
      state.inputs[item] = (state.inputs[item] ?? 0) - count;
      this.used[item] += count;
    }
    state.stepsLeft = recipe.steps;
  }

  /** Takes what the sources offer: one item for a belt, one from each source for a machine or a hatch. */
  private receive(state: PieceState): void {
    const { sources } = state;
    const first = state.turn;
    for (let i = 0; i < sources.length; i++) {
      const index = (first + i) % sources.length;
      const source = sources[index];
      const item = this.offered(source);
      if (item === null || !accepts(state, item)) continue;
      this.takeFrom(source, item);
      this.putInto(state, item, source.piece.dir);
      state.turn = (index + 1) % sources.length;
    }
  }

  private offered(state: PieceState): ItemId | null {
    const { piece } = state;
    if (piece.type === 'belt') return state.carried && state.carried.progress >= BELT_STEPS ? state.carried.item : null;
    if (piece.type === 'hatchIn') return piece.item && this.hold[piece.item] > 0 ? piece.item : null;
    return isMachine(piece.type) && state.ready > 0 ? MACHINES[piece.type].recipe.output : null;
  }

  private takeFrom(state: PieceState, item: ItemId): void {
    if (state.piece.type === 'belt') state.carried = null;
    else if (state.piece.type === 'hatchIn') {
      this.hold[item]--;
      this.stored[item]--;
    } else state.ready--;
  }

  private putInto(state: PieceState, item: ItemId, from: Direction): void {
    if (state.piece.type === 'belt') state.carried = { item, from, progress: 0 };
    else if (state.piece.type === 'hatchOut') {
      this.hold[item]++;
      this.stored[item]++;
    } else state.inputs[item] = (state.inputs[item] ?? 0) + 1;
  }

  private giveBack(state: PieceState): void {
    for (const [item, count] of contentsOf(state)) this.hold[item] += count;
    if (state.stepsLeft === 0 || !isMachine(state.piece.type)) return;
    // The recipe being made is undone: its inputs were not used after all.
    for (const [item, count] of entries(MACHINES[state.piece.type].recipe.inputs)) {
      this.hold[item] += count;
      this.used[item] -= count;
    }
  }

  private targetOf(piece: Piece, pieces: Piece[]): PieceState | null {
    if (piece.type === 'hatchOut') return null;
    const target = pieceAt(pieces, exitCell(piece));
    if (!target || target.type === 'hatchIn') return null;
    // Two belts face to face: neither feeds the other.
    if (target.type === 'belt' && target.dir === opposite(piece.dir)) return null;
    return this.byId.get(target.id) ?? null;
  }
}

function entries(counts: Partial<Record<ItemId, number>>): [ItemId, number][] {
  return Object.entries(counts) as [ItemId, number][];
}

function isSamePiece(a: Piece, b: Piece): boolean {
  return a.type === b.type && a.x === b.x && a.y === b.y && a.dir === b.dir && a.item === b.item;
}

function contentsOf(state: PieceState): [ItemId, number][] {
  const contents = entries(state.inputs);
  if (state.carried) contents.push([state.carried.item, 1]);
  if (isMachine(state.piece.type) && state.ready > 0) contents.push([MACHINES[state.piece.type].recipe.output, state.ready]);
  return contents;
}

function isFull(state: PieceState, recipe: Recipe): boolean {
  return state.ready + recipe.outputCount > OUTPUT_RESERVE;
}

function missingInput(state: PieceState, recipe: Recipe): ItemId | null {
  return entries(recipe.inputs).find(([item, count]) => (state.inputs[item] ?? 0) < count)?.[0] ?? null;
}

function accepts(state: PieceState, item: ItemId): boolean {
  if (state.piece.type === 'belt') return state.carried === null;
  if (state.piece.type === 'hatchOut') return true;
  if (!isMachine(state.piece.type)) return false;
  const needed = MACHINES[state.piece.type].recipe.inputs[item];
  return needed !== undefined && (state.inputs[item] ?? 0) < needed * INPUT_RESERVE;
}

/** Every piece after the one it feeds; in a closed loop the order starts anywhere. */
function downstreamFirst(states: PieceState[], targets: Map<PieceState, PieceState>): PieceState[] {
  const ordered: PieceState[] = [];
  const seen = new Set<PieceState>();
  for (const start of states) {
    const line: PieceState[] = [];
    for (let state: PieceState | undefined = start; state && !seen.has(state); state = targets.get(state)) {
      seen.add(state);
      line.push(state);
    }
    ordered.push(...line.reverse());
  }
  return ordered;
}
