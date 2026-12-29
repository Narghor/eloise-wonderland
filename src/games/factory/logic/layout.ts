import type { ItemId } from '../data/items';
import { MACHINES, type MachineId } from '../data/machines';
import type { Room } from '../data/rooms';

// What stands in a room, and where it may stand. Pure functions: a layout is a list of pieces that is never
// changed in place, so undo only keeps the former lists.

/** 0 up, 1 right, 2 down, 3 left. */
export type Direction = 0 | 1 | 2 | 3;
export const MOVES: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** hatchIn brings an item from the hold into the room, hatchOut stores what reaches it. */
export type PieceType = 'belt' | 'hatchIn' | 'hatchOut' | MachineId;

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
}

export interface Cell {
  x: number;
  y: number;
}

export function isMachine(type: PieceType): type is MachineId {
  return type in MACHINES;
}

export function sizeOf(type: PieceType): number {
  return isMachine(type) ? 2 : 1;
}

export function pieceName(type: PieceType): string {
  if (isMachine(type)) return MACHINES[type].name;
  return type === 'belt' ? 'Tapis' : type === 'hatchIn' ? "Sas d'entrée" : 'Sas de sortie';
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
  if (piece.type === 'hatchOut') return true;
  if (isMachine(piece.type) && Object.keys(MACHINES[piece.type].recipe.inputs).length === 0) return false;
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
    const needsHull = piece.type === 'hatchIn' || piece.type === 'hatchOut' || (isMachine(piece.type) && MACHINES[piece.type].onHull);
    if (needsHull && !touchesHull(room, piece)) return `${pieceName(piece.type)} : à poser contre la coque.`;
  }
  return null;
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
