import type { Room } from '../data/rooms';
import { MOVES, directionTo, exitsOf, isFloor, nextId, opposite, pieceAt, sameCell, takesFrom, type Cell, type Direction, type Piece } from './layout';

// A belt being traced: the cells the finger went through, and the machine or hatch it ends on.

export interface BeltPath {
  cells: Cell[];
  /** The occupied cell the line runs into: the last belt turns towards it. */
  end: Cell | null;
  /** Direction of a line of one cell only, when it comes out of a machine or a hatch. */
  startDir: Direction | null;
}

/** Going over a belt already there costs more than walking around it. */
const OVER_BELT_COST = 3;
const TURN_COST = 0.1;

function isObstacle(pieces: Piece[], cell: Cell): boolean {
  const piece = pieceAt(pieces, cell);
  return piece !== null && piece.type !== 'belt' && piece.type !== 'crossing';
}

/** The line brought to the cell under the finger: shortened when it comes back on itself, led around obstacles. */
export function extendPath(room: Room, pieces: Piece[], path: BeltPath, target: Cell): BeltPath {
  if (!isFloor(room, target)) return path;
  const back = path.cells.findIndex((cell) => sameCell(cell, target));
  if (back >= 0) return { ...path, cells: path.cells.slice(0, back + 1), end: null };
  const way = findWay(room, pieces, path, target);
  if (!way) return path;
  if (isObstacle(pieces, target)) return { ...path, cells: [...path.cells, ...way.slice(0, -1)], end: target };
  return { ...path, cells: [...path.cells, ...way], end: null };
}

interface Node {
  cell: Cell;
  dir: Direction | null;
  cost: number;
  before: Node | null;
}

/** The way never comes back over itself, even to line up with a crossing. */
function isBehind(node: Node, cell: Cell): boolean {
  for (let step: Node | null = node; step; step = step.before) if (sameCell(step.cell, cell)) return true;
  return false;
}

/** Shortest way from the end of the line to the target, target included, straight on when it can. */
function findWay(room: Room, pieces: Piece[], path: BeltPath, target: Cell): Cell[] | null {
  const last = path.cells[path.cells.length - 1];
  const before = path.cells[path.cells.length - 2];
  const open: Node[] = [{ cell: last, dir: before ? directionTo(before, last) : path.startDir, cost: 0, before: null }];
  const closed = new Set<string>();
  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].cost < open[best].cost) best = i;
    const [node] = open.splice(best, 1);
    if (sameCell(node.cell, target)) {
      const way: Cell[] = [];
      for (let step: Node = node; step.before; step = step.before) way.unshift(step.cell);
      return way;
    }
    const key = `${node.cell.x},${node.cell.y},${node.dir}`;
    if (closed.has(key)) continue;
    closed.add(key);
    for (let dir = 0; dir < 4; dir++) {
      const cell = { x: node.cell.x + MOVES[dir][0], y: node.cell.y + MOVES[dir][1] };
      // A crossing is only gone through straight.
      const onCrossing = [node.cell, cell].some((at) => pieceAt(pieces, at)?.type === 'crossing');
      if (onCrossing && node.dir !== null && node.dir !== dir) continue;
      if (!isFloor(room, cell) || path.cells.some((own) => sameCell(own, cell)) || isBehind(node, cell)) continue;
      // Only the piece aimed at may be run into, and by a side that takes items: the line goes round to it.
      if (isObstacle(pieces, cell) && !(sameCell(cell, target) && takesFrom(pieceAt(pieces, cell)!, dir as Direction))) continue;
      const overBelt = pieceAt(pieces, cell)?.type === 'belt' ? OVER_BELT_COST : 0;
      const turn = node.dir !== null && node.dir !== dir ? TURN_COST : 0;
      open.push({ cell, dir: dir as Direction, cost: node.cost + 1 + overBelt + turn, before: node });
    }
  }
  return null;
}

/** A straight belt lying across the way of a new line. */
function isCrossedBy(pieces: Piece[], under: Piece | null, travel: Direction): boolean {
  if (under?.type !== 'belt' || under.dir % 2 === travel % 2) return false;
  const feeding = pieces.flatMap((piece) => exitsOf(piece).filter((exit) => sameCell(exit.cell, under)));
  return feeding.every((exit) => exit.dir === under.dir);
}

/** One belt alone on a free cell: it carries on what reaches it, or else leads to what is beside it. */
export function singleBelt(room: Room, pieces: Piece[], cell: Cell, wanted: Direction | null): Piece {
  const belt: Piece = { id: nextId(pieces), type: 'belt', x: cell.x, y: cell.y, dir: 1 };
  if (wanted !== null) return { ...belt, dir: wanted };
  const feeding = pieces.find((piece) => piece.type !== 'crossing' && piece.type !== 'splitter' && exitsOf(piece).some((exit) => sameCell(exit.cell, cell)));
  const ways = ([0, 1, 2, 3] as Direction[]).filter((dir) => {
    const next = { x: cell.x + MOVES[dir][0], y: cell.y + MOVES[dir][1] };
    const beside = pieceAt(pieces, next);
    return isFloor(room, next) && beside !== null && beside !== feeding && takesFrom(beside, dir);
  });
  if (feeding) return { ...belt, dir: ways.length === 0 || ways.includes(feeding.dir) ? feeding.dir : ways[0] };
  return { ...belt, dir: ways[0] ?? belt.dir };
}

/** The belts this line lays, each turned towards the next. A line that stops on a belt joins it and leaves it as it is. */
export function beltsOf(pieces: Piece[], path: BeltPath): Piece[] {
  const { cells, end, startDir } = path;
  const belts: Piece[] = [];
  let freeId = nextId(pieces);
  let dir = startDir;
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const under = pieceAt(pieces, cell);
    const next = cells[i + 1] ?? end;
    const travel = dir;
    dir = next ? directionTo(cell, next) : dir;
    if (dir === null) return [];
    if (under?.type === 'crossing' || (next && travel !== null && travel === dir && isCrossedBy(pieces, under, travel))) {
      // Another line lies across: both go on their way.
      belts.push(under!.type === 'crossing' ? under! : { id: under!.id, type: 'crossing', x: cell.x, y: cell.y, dir: 1 });
      continue;
    }
    const joins = !next && under?.type === 'belt' && travel !== null && under.dir !== opposite(travel);
    if (under && (joins || under.dir === dir)) belts.push(under);
    else belts.push({ id: under ? under.id : freeId++, type: 'belt', x: cell.x, y: cell.y, dir });
  }
  return belts;
}

export function startPath(cell: Cell, startDir: Direction | null): BeltPath {
  return { cells: [cell], end: null, startDir };
}
