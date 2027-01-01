import { MELTS, type ItemId } from '../data/items';
import { MACHINES, RECIPES, type MachineId, type Recipe, type RecipeId } from '../data/machines';
import type { Room } from '../data/rooms';

// What stands in a room, and where it may stand. Pure functions: a layout is a list of pieces that is never
// changed in place, so undo only keeps the former lists.

/** 0 up, 1 right, 2 down, 3 left. */
export type Direction = 0 | 1 | 2 | 3;
export const MOVES: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * hatchIn (the arrival dock) brings an item from the hold into the room, hatchOut (the shipping dock) stores what reaches it. A splitter deals what comes
 * from behind to its three other sides in turn; two lines go straight through a crossing without mixing.
 */
export type PieceType = 'belt' | 'splitter' | 'crossing' | 'hatchIn' | 'hatchOut' | MachineId;

export interface Piece {
  id: number;
  type: PieceType;
  /** Top left cell. */
  x: number;
  y: number;
  /** Where it sends its items. A hatchOut sends nothing: its direction is unused. */
  dir: Direction;
  /** hatchIn: the item it takes from the hold. */
  item?: ItemId;
  /** Machine: what it makes. */
  recipe?: RecipeId;
}

export interface Cell {
  x: number;
  y: number;
}

export function isMachine(type: PieceType): type is MachineId {
  return type in MACHINES;
}

/** What a machine makes; null for anything else. */
export function recipeOf(piece: Piece): Recipe | null {
  return piece.recipe ? RECIPES[piece.recipe] : null;
}

export function sizeOf(type: PieceType): number {
  return isMachine(type) ? 2 : 1;
}

export function pieceName(type: PieceType): string {
  if (isMachine(type)) return MACHINES[type].name;
  return { belt: 'Tapis', splitter: 'Répartiteur', crossing: 'Croisement', hatchIn: 'Depuis la soute', hatchOut: 'Vers la soute' }[type];
}

export function opposite(dir: Direction): Direction {
  return ((dir + 2) % 4) as Direction;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.x === b.x && a.y === b.y;
}

/** The direction from a cell to the one right beside it, or null when they do not touch. */
export function directionTo(from: Cell, to: Cell): Direction | null {
  const index = MOVES.findIndex(([dx, dy]) => from.x + dx === to.x && from.y + dy === to.y);
  return index < 0 ? null : (index as Direction);
}

export function cellsOf(piece: Piece): Cell[] {
  const size = sizeOf(piece.type);
  const cells: Cell[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) cells.push({ x: piece.x + x, y: piece.y + y });
  return cells;
}

/** The cell a piece sends its items to. On a machine the exit turns with it, one corner at a time. */
export function exitCell(piece: Piece): Cell {
  const [dx, dy] = MOVES[piece.dir];
  if (!isMachine(piece.type)) return { x: piece.x + dx, y: piece.y + dy };
  const corner = [[0, 0], [1, 0], [1, 1], [0, 1]][piece.dir];
  return { x: piece.x + corner[0] + dx, y: piece.y + corner[1] + dy };
}

/** Every way items may leave a piece by. */
export function exitsOf(piece: Piece): { dir: Direction; cell: Cell }[] {
  if (piece.type === 'hatchOut') return [];
  if (piece.type !== 'splitter' && piece.type !== 'crossing') return [{ dir: piece.dir, cell: exitCell(piece) }];
  const back = piece.type === 'splitter' ? opposite(piece.dir) : null;
  return ([0, 1, 2, 3] as Direction[]).filter((dir) => dir !== back).map((dir) => ({ dir, cell: { x: piece.x + MOVES[dir][0], y: piece.y + MOVES[dir][1] } }));
}

export function isFloor(room: Room, cell: Cell): boolean {
  return room.shape[cell.y]?.[cell.x] === '#';
}

export function touchesHull(room: Room, piece: Piece): boolean {
  return cellsOf(piece).some((cell) => MOVES.some(([dx, dy]) => !isFloor(room, { x: cell.x + dx, y: cell.y + dy })));
}

export function pieceAt(pieces: Piece[], cell: Cell): Piece | null {
  return pieces.find((piece) => cellsOf(piece).some((own) => sameCell(own, cell))) ?? null;
}

/** Whether a piece takes items arriving this way. A machine takes them by every side but the one of its exit. */
export function takesFrom(piece: Piece, travel: Direction): boolean {
  if (piece.type === 'hatchIn') return false;
  if (piece.type === 'hatchOut' || piece.type === 'crossing') return true;
  if (piece.type === 'splitter') return piece.dir === travel;
  if (isMachine(piece.type) && Object.keys(recipeOf(piece)?.inputs ?? {}).length === 0) return false;
  return piece.dir !== opposite(travel);
}

export function sendsToFloor(room: Room, piece: Piece): boolean {
  return isFloor(room, exitCell(piece));
}

/** The piece turned until it sends its items to the floor, starting from the direction it has. */
export function facingFloor(room: Room, piece: Piece): Piece {
  for (let turn = 0; turn < 4; turn++) {
    const turned = { ...piece, dir: ((piece.dir + turn) % 4) as Direction };
    if (sendsToFloor(room, turned)) return turned;
  }
  return piece;
}

/** For a piece set against the hull: turned away from it, towards the middle of the room. */
export function facingInward(room: Room, piece: Piece): Piece {
  for (const dir of [1, 3, 2, 0] as const) {
    const back = { ...piece, dir: opposite(dir) };
    if (!sendsToFloor(room, back) && sendsToFloor(room, { ...piece, dir })) return { ...piece, dir };
  }
  return facingFloor(room, piece);
}

/**
 * Why these pieces cannot stand here among the others, or null when they can. A belt already there is no
 * obstacle: it gives way.
 */
export function refusal(room: Room, others: Piece[], placed: Piece[]): string | null {
  for (const piece of placed) {
    const cells = cellsOf(piece);
    if (cells.some((cell) => !isFloor(room, cell))) return 'Ça dépasse de la salle.';
    if (cells.some((cell) => { const under = pieceAt(others, cell); return under !== null && under.type !== 'belt'; })) return 'La place est déjà prise.';
    if (needsHull(piece) && !touchesHull(room, piece)) return `${pieceName(piece.type)} : à poser contre le bord de la salle.`;
  }
  return null;
}

/** Docks and drills stand against the hull. */
export function needsHull(piece: Piece): boolean {
  return piece.type === 'hatchIn' || piece.type === 'hatchOut' || (isMachine(piece.type) && MACHINES[piece.type].onHull);
}

/** Where pieces that must touch the hull may go when the room grows: the edge they stood on moved right or down. */
const GROW_MOVES: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [1, 1]];

/**
 * The layout of a room that grew. Pieces stay where they are, but those that must touch the hull and no longer do
 * follow the edge that moved; a belt fills the gap they leave between them and the piece they were joined to. A
 * piece that finds no place is taken away (it goes back to the stock of machines, ready to be set again).
 */
export function grownLayout(room: Room, pieces: Piece[]): { pieces: Piece[]; moved: number; removed: Piece[] } {
  let layout = pieces.filter((piece) => !needsHull(piece) || touchesHull(room, piece));
  const lost = pieces.filter((piece) => !layout.includes(piece));
  const removed: Piece[] = [];
  const vacated: Cell[] = [];
  for (const piece of lost) {
    const place = GROW_MOVES.map(([dx, dy]) => ({ ...piece, x: piece.x + dx, y: piece.y + dy })).find((candidate) => refusal(room, layout, [candidate]) === null);
    if (!place) {
      removed.push(piece);
      continue;
    }
    layout = withPieces(layout, [place]);
    vacated.push(...cellsOf(piece));
  }
  // A belt in every freed cell that something sends to and whose next cell takes from it.
  for (let grew = true; grew;) {
    grew = false;
    for (const cell of vacated) {
      if (pieceAt(layout, cell)) continue;
      const sender = layout.flatMap((piece) => exitsOf(piece).filter((exit) => sameCell(exit.cell, cell))).find(({ dir }) => {
        const next = pieceAt(layout, { x: cell.x + MOVES[dir][0], y: cell.y + MOVES[dir][1] });
        return next !== null && takesFrom(next, dir);
      });
      if (!sender) continue;
      layout = [...layout, { id: nextId(layout), type: 'belt', x: cell.x, y: cell.y, dir: sender.dir }];
      grew = true;
    }
  }
  return { pieces: layout, moved: lost.length - removed.length, removed };
}

/** The layout with these pieces set in it: they replace their former selves and the belts under them. */
export function withPieces(pieces: Piece[], placed: Piece[]): Piece[] {
  const ids = new Set(placed.map((piece) => piece.id));
  const covered = placed.flatMap(cellsOf);
  const kept = pieces.filter((piece) => !ids.has(piece.id) && !cellsOf(piece).some((cell) => covered.some((other) => sameCell(cell, other))));
  return [...kept, ...placed];
}

export function withoutPieces(pieces: Piece[], ids: ReadonlySet<number>): Piece[] {
  return pieces.filter((piece) => !ids.has(piece.id));
}

export function nextId(pieces: Piece[]): number {
  return pieces.reduce((highest, piece) => Math.max(highest, piece.id), 0) + 1;
}

/** What the machines of a layout take from the reactor. */
export function powerUsed(pieces: Piece[]): number {
  return pieces.reduce((sum, piece) => sum + (isMachine(piece.type) ? MACHINES[piece.type].power : 0), 0);
}

/** Whether what leaves this piece can reach one of this type, by belts, splitters and crossings only. */
export function leadsTo(pieces: Piece[], from: Piece, type: PieceType): boolean {
  const seen = new Set<string>();
  const follow = (piece: Piece, travel: Direction | null): boolean => {
    const key = `${piece.id},${travel}`;
    if (seen.has(key)) return false;
    seen.add(key);
    // A crossing is only gone through straight.
    const exits = exitsOf(piece).filter((exit) => piece.type !== 'crossing' || exit.dir === travel);
    return exits.some(({ dir, cell }) => {
      const next = pieceAt(pieces, cell);
      if (!next || !takesFrom(next, dir)) return false;
      return next.type === type || (!isMachine(next.type) && follow(next, dir));
    });
  };
  return follow(from, null);
}

/**
 * Belts, splitters and crossings that an item which melts reaches only after too long a way: it melts before
 * getting there. Counted along the shortest way from where it comes into the room, as the engine does.
 */
export function meltingPieces(pieces: Piece[]): Set<number> {
  const shortest = new Map<number, number>();
  const seen = new Set<string>();
  const limits = new Map<number, number>();
  let wave: { piece: Piece; travel: Direction | null; cells: number; melts: number }[] = [];
  for (const piece of pieces) {
    const item = piece.type === 'hatchIn' ? piece.item : recipeOf(piece)?.output;
    const melts = item ? MELTS[item] : undefined;
    if (melts !== undefined) wave.push({ piece, travel: null, cells: 0, melts });
  }
  while (wave.length > 0) {
    const next: typeof wave = [];
    for (const { piece, travel, cells, melts } of wave) {
      for (const { dir, cell } of exitsOf(piece).filter((exit) => piece.type !== 'crossing' || exit.dir === travel)) {
        const target = pieceAt(pieces, cell);
        if (!target || !takesFrom(target, dir) || (target.type !== 'belt' && target.type !== 'splitter' && target.type !== 'crossing')) continue;
        const key = `${target.id},${target.type === 'crossing' ? dir : ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        shortest.set(target.id, Math.min(shortest.get(target.id) ?? Infinity, cells + 1));
        limits.set(target.id, Math.max(limits.get(target.id) ?? 0, melts));
        next.push({ piece: target, travel: dir, cells: cells + 1, melts });
      }
    }
    wave = next;
  }
  return new Set([...shortest].filter(([id, cells]) => cells > limits.get(id)!).map(([id]) => id));
}

/** Every belt joined to this one, before and after it. */
export function beltLine(pieces: Piece[], start: Piece): Piece[] {
  const line = new Set<Piece>([start]);
  const belts = pieces.filter((piece) => piece.type === 'belt');
  let grew = true;
  while (grew) {
    grew = false;
    for (const belt of belts) {
      if (line.has(belt)) continue;
      const joined = [...line].some((own) => sameCell(exitCell(own), belt) || sameCell(exitCell(belt), own));
      if (!joined) continue;
      line.add(belt);
      grew = true;
    }
  }
  return [...line];
}
