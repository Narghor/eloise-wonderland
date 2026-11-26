// -----------------------------------------------
// BUS BAZAR: THE ROAD
// -----------------------------------------------
// The road is a closed loop drawn in grid units (one cell of the picture = 1, the picture spans
// x 0..width, y 0..height, y going down). It is a list of corners with rounded turns; some stretches
// face the crowd. The rules only need the road places (spots): where each one looks into the crowd.
// The drawing needs the curve itself: both come from here, so they always match.
// Buses drive anticlockwise on screen, like on a French roundabout: the lowest lane goes left to right.

/** Where a bus looks into the crowd: -1 nowhere, 0 up, 1 left, 2 right, 3 down. */
export type Look = -1 | 0 | 1 | 2 | 3;

/** The road shapes: a loop under the picture, a loop all around it, or a horseshoe hugging three sides. */
export type RoadKind = 'under' | 'around' | 'horseshoe';

/** A notch the road climbs into, from the bottom or (road all around) from the top: columns `col` to `col + width - 1`, `depth` rows. */
export interface RoadNotch {
  side: 'bottom' | 'top';
  col: number;
  width: number;
  depth: number;
}

export interface RoadPlan {
  kind: RoadKind;
  notches: RoadNotch[];
}

/** A place on the road. A bus there looks along `line` (a column when up or down, a row otherwise) from cell `from` on. `s` is where it is on the curve. */
export interface RoadSpot {
  look: Look;
  line: number;
  from: number;
  s: number;
}

export type RoadPiece =
  | { kind: 'line'; x0: number; y0: number; x1: number; y1: number; s: number; len: number }
  | { kind: 'arc'; cx: number; cy: number; r: number; a0: number; sweep: number; s: number; len: number };

export interface Road {
  /** The places, in driving order; place 0 is where buses come in. */
  spots: RoadSpot[];
  pieces: RoadPiece[];
  /** Length of the loop, in cells. */
  length: number;
  /** Width of the road, in cells. */
  width: number;
  /**
   * The two-lane road to the bus station, under the lowest lane (which drives left to right): its
   * middle `x`, the lane's `y`, the radius of the turns, and where on the loop buses leave and come in.
   */
  gate: { x: number; y: number; turn: number; leaveS: number; enterS: number };
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  /**
   * The crowd presses against the road: each cell belongs to the nearest stretch of road that faces
   * it, and `behind[cell]` is the next cell away from that road in the same file (-1 at the end).
   */
  behind: Int32Array;
}

interface Facing {
  look: Look;
  from: number;
  lines: number[];
}

interface Corner {
  x: number;
  y: number;
  r: number;
  /** The straight stretch to the next corner faces the crowd. */
  leg?: Facing;
  /** The turn here, the stretch and the next turn face the crowd (a U-turn at the top of a notch). */
  turn?: Facing;
}

/** Inclusive run of numbers, up or down. */
function run(from: number, to: number): number[] {
  const out: number[] = [];
  if (from <= to) for (let i = from; i <= to; i++) out.push(i);
  else for (let i = from; i >= to; i--) out.push(i);
  return out;
}

/** Columns between two column boundaries, in driving order. */
function columns(fromWall: number, toWall: number): number[] {
  return fromWall < toWall ? run(fromWall, toWall - 1) : fromWall > toWall ? run(fromWall - 1, toWall) : [];
}

const roads = new Map<string, Road>();

export function buildRoad(plan: RoadPlan, width: number, height: number): Road {
  const key = `${width}x${height}:${plan.kind}:${plan.notches.map((n) => `${n.side}${n.col},${n.width},${n.depth}`).join(';')}`;
  const cached = roads.get(key);
  if (cached) return cached;
  const road = makeRoad(plan, width, height);
  roads.set(key, road);
  return road;
}

function makeRoad(plan: RoadPlan, W: number, H: number): Road {
  const narrowest = Math.min(Infinity, ...plan.notches.map((notch) => notch.width));
  const width = Math.min(W * 0.075, (narrowest - 0.3) / 2);
  /** Lanes in a notch: this far from its walls. Lanes outside: this far from the picture. */
  const inset = width / 2 + 0.15;
  const gap = width / 2 + 0.35;
  const corners: Corner[] = [];
  const push = (x: number, y: number, r: number) => corners.push({ x, y, r });
  const face = (facing: Facing) => {
    corners[corners.length - 1].leg = facing;
  };

  /** A lane along the bottom or the top of the picture, with its notches. `heading` 1 drives right, -1 left. */
  const lane = (heading: 1 | -1, laneY: number, side: 'bottom' | 'top') => {
    const notches = plan.notches.filter((notch) => notch.side === side).sort((a, b) => heading * (a.col - b.col));
    const look: Look = side === 'bottom' ? 0 : 3;
    const from = side === 'bottom' ? H - 1 : 0;
    let wall = heading === 1 ? 0 : W;
    for (const notch of notches) {
      const wallA = heading === 1 ? notch.col : notch.col + notch.width;
      const wallB = heading === 1 ? notch.col + notch.width : notch.col;
      face({ look, from, lines: columns(wall, wallA) });
      const xA = wallA + heading * inset;
      const xB = wallB - heading * inset;
      // The row line where the notch ends, and the lane across its end.
      const end = side === 'bottom' ? H - notch.depth : notch.depth;
      const yIn = side === 'bottom' ? end + inset : end - inset;
      const uTurn = Math.min(Math.abs(xB - xA) / 2, width);
      const rowsIn = side === 'bottom' ? run(H - 1, end) : run(0, end - 1);
      push(xA, laneY, inset);
      face({ look: heading === 1 ? 1 : 2, from: heading === 1 ? notch.col - 1 : notch.col + notch.width, lines: rowsIn });
      push(xA, yIn, uTurn);
      corners[corners.length - 1].turn = { look, from: side === 'bottom' ? end - 1 : end, lines: columns(wallA, wallB) };
      push(xB, yIn, uTurn);
      face({ look: heading === 1 ? 2 : 1, from: heading === 1 ? notch.col + notch.width : notch.col - 1, lines: [...rowsIn].reverse() });
      push(xB, laneY, inset);
      wall = wallB;
    }
    face({ look, from, lines: columns(wall, heading === 1 ? W : 0) });
  };

  if (plan.kind === 'under') {
    // A stadium under the picture: the lane along the crowd drives right to left, the one below back.
    const turn = width * 1.2;
    const top = H + gap;
    const bottom = top + 2 * turn;
    push(W + turn, bottom, turn);
    push(W + turn, top, turn);
    lane(-1, top, 'bottom');
    push(-turn, top, turn);
    push(-turn, bottom, turn);
  } else if (plan.kind === 'around') {
    // All around the picture: up the right side, left along the top, down the left, right along the bottom.
    push(W + gap, H + gap, gap);
    face({ look: 1, from: W - 1, lines: run(H - 1, 0) });
    push(W + gap, -gap, gap);
    lane(-1, -gap, 'top');
    push(-gap, -gap, gap);
    face({ look: 2, from: 0, lines: run(0, H - 1) });
    push(-gap, H + gap, gap);
    lane(1, H + gap, 'bottom');
  } else {
    // A horseshoe: the inner lane hugs the right side, the bottom and the left side; the outer lane comes back.
    const between = width * 1.9;
    push(W + gap + between, H + gap + between, gap + between);
    push(W + gap + between, -between / 2, between / 2);
    push(W + gap, -between / 2, between / 2);
    face({ look: 1, from: W - 1, lines: run(0, H - 1) });
    push(W + gap, H + gap, gap);
    lane(-1, H + gap, 'bottom');
    push(-gap, H + gap, gap);
    face({ look: 2, from: 0, lines: run(H - 1, 0) });
    push(-gap, -between / 2, between / 2);
    push(-gap - between, -between / 2, between / 2);
    push(-gap - between, H + gap + between, gap + between);
  }
  const road = finish(corners, width);
  road.behind = files(road.spots, plan, W, H);
  return road;
}

/** Rounds the corners into pieces, places the spots, finds the gate. */
function finish(corners: Corner[], width: number): Road {
  const n = corners.length;
  const pieces: RoadPiece[] = [];
  /** For each corner, the index of its turn piece and of the straight piece after it. */
  const turnAt: number[] = [];
  const legAt: number[] = [];
  const turns = corners.map((corner, i) => {
    const prev = corners[(i + n - 1) % n];
    const next = corners[(i + 1) % n];
    const ux = Math.sign(corner.x - prev.x);
    const uy = Math.sign(corner.y - prev.y);
    const wx = Math.sign(next.x - corner.x);
    const wy = Math.sign(next.y - corner.y);
    const start = { x: corner.x - ux * corner.r, y: corner.y - uy * corner.r };
    const end = { x: corner.x + wx * corner.r, y: corner.y + wy * corner.r };
    const cx = start.x + wx * corner.r;
    const cy = start.y + wy * corner.r;
    const a0 = Math.atan2(start.y - cy, start.x - cx);
    const a1 = Math.atan2(end.y - cy, end.x - cx);
    let sweep = a1 - a0;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    return { start, end, cx, cy, a0, sweep };
  });
  let s = 0;
  corners.forEach((corner, i) => {
    const turn = turns[i];
    const arcLen = Math.abs(turn.sweep) * corner.r;
    turnAt.push(pieces.length);
    pieces.push({ kind: 'arc', cx: turn.cx, cy: turn.cy, r: corner.r, a0: turn.a0, sweep: turn.sweep, s, len: arcLen });
    s += arcLen;
    const to = turns[(i + 1) % n].start;
    const len = Math.max(0, Math.hypot(to.x - turn.end.x, to.y - turn.end.y));
    legAt.push(pieces.length);
    pieces.push({ kind: 'line', x0: turn.end.x, y0: turn.end.y, x1: to.x, y1: to.y, s, len });
    s += len;
  });
  const length = s;

  // Stretches facing the crowd get one place per line; the rest about one place per cell.
  const ranges: { start: number; end: number; facing: Facing }[] = [];
  corners.forEach((corner, i) => {
    if (corner.leg) {
      const leg = pieces[legAt[i]];
      ranges.push({ start: leg.s, end: leg.s + leg.len, facing: corner.leg });
    }
    if (corner.turn) {
      const nextTurn = pieces[turnAt[(i + 1) % n]];
      ranges.push({ start: pieces[turnAt[i]].s, end: nextTurn.s + nextTurn.len, facing: corner.turn });
    }
  });
  ranges.sort((a, b) => a.start - b.start);
  const spots: RoadSpot[] = [];
  const blank = (from: number, to: number) => {
    const count = Math.round(to - from);
    for (let k = 0; k < count; k++) spots.push({ look: -1, line: 0, from: 0, s: from + ((k + 0.5) * (to - from)) / count });
  };
  let at = 0;
  for (const range of ranges) {
    blank(at, range.start);
    const count = range.facing.lines.length;
    range.facing.lines.forEach((line, k) => {
      spots.push({ look: range.facing.look, line, from: range.facing.from, s: range.start + ((k + 0.5) * (range.end - range.start)) / count });
    });
    at = range.end;
  }
  blank(at, length);

  // The gate: in the middle of the longest straight of the lowest lane driving right.
  const lowest = Math.max(...pieces.filter((p) => p.kind === 'line' && p.x1 > p.x0 + 0.01).map((p) => (p.kind === 'line' ? p.y0 : 0)));
  const bottomLines = pieces.filter((p): p is Extract<RoadPiece, { kind: 'line' }> => p.kind === 'line' && p.x1 > p.x0 + 0.01 && Math.abs(p.y0 - lowest) < 1e-6);
  const longest = bottomLines.reduce((a, b) => (b.len > a.len ? b : a));
  const x = (longest.x0 + longest.x1) / 2;
  const turn = Math.min(width * 0.9, Math.max(0.3, longest.len / 2 - width));
  const gate = {
    x,
    y: lowest,
    turn,
    leaveS: longest.s + (x - width / 2 - turn - longest.x0),
    enterS: longest.s + (x + width / 2 + turn - longest.x0),
  };
  // Place 0 is the first place past the way in.
  const first = Math.max(0, spots.findIndex((spot) => spot.s >= gate.enterS));
  const ordered = [...spots.slice(first), ...spots.slice(0, first)];

  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (let k = 0; k < 400; k++) {
    const p = pointOn({ pieces, length } as Road, (k / 400) * length);
    bounds.minX = Math.min(bounds.minX, p.x - width / 2);
    bounds.maxX = Math.max(bounds.maxX, p.x + width / 2);
    bounds.minY = Math.min(bounds.minY, p.y - width / 2);
    bounds.maxY = Math.max(bounds.maxY, p.y + width / 2);
  }
  return { spots: ordered, pieces, length, width, gate, bounds, behind: new Int32Array(0) };
}

/** One step into the crowd for each way of looking (up, left, right, down). */
const STEPS: readonly [number, number][] = [
  [0, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
];

/**
 * Splits the crowd into files, each pressed against the stretch of road nearest to it: the road
 * below first when two are as near, then the sides, then above.
 */
function files(spots: RoadSpot[], plan: RoadPlan, W: number, H: number): Int32Array {
  const road = new Set(roadCells(plan, W, H));
  const best = new Float64Array(W * H).fill(Infinity);
  const look = new Int8Array(W * H).fill(-1);
  const rank = [0, 1, 1, 2];
  for (const spot of spots) {
    if (spot.look < 0) continue;
    const [dx, dy] = STEPS[spot.look];
    let col = dx === 0 ? spot.line : spot.from;
    let row = dx === 0 ? spot.from : spot.line;
    for (let k = 0; col >= 0 && col < W && row >= 0 && row < H; k++) {
      const cell = row * W + col;
      if (road.has(cell)) break;
      const score = k * 4 + rank[spot.look];
      if (score < best[cell]) {
        best[cell] = score;
        look[cell] = spot.look;
      }
      col += dx;
      row += dy;
    }
  }
  const behind = new Int32Array(W * H).fill(-1);
  for (let cell = 0; cell < W * H; cell++) {
    if (look[cell] < 0) continue;
    const [dx, dy] = STEPS[look[cell]];
    const col = (cell % W) + dx;
    const row = Math.floor(cell / W) + dy;
    if (col < 0 || col >= W || row < 0 || row >= H) continue;
    const next = row * W + col;
    if (look[next] === look[cell]) behind[cell] = next;
  }
  return behind;
}

/** The point at distance `s` along the loop. */
export function pointOn(road: Pick<Road, 'pieces' | 'length'>, s: number): { x: number; y: number } {
  const at = ((s % road.length) + road.length) % road.length;
  const pieces = road.pieces;
  let lo = 0;
  let hi = pieces.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pieces[mid].s <= at) lo = mid;
    else hi = mid - 1;
  }
  const piece = pieces[lo];
  const t = piece.len > 0 ? Math.min(1, (at - piece.s) / piece.len) : 0;
  if (piece.kind === 'line') return { x: piece.x0 + (piece.x1 - piece.x0) * t, y: piece.y0 + (piece.y1 - piece.y0) * t };
  const a = piece.a0 + piece.sweep * t;
  return { x: piece.cx + piece.r * Math.cos(a), y: piece.cy + piece.r * Math.sin(a) };
}

// -----------------------------------------------
// ROAD SHAPES FOR THE GENERATOR, AND CHECKS
// -----------------------------------------------

/** A road shape as shares of the picture: the kind, and notches by centre, width and depth. */
export interface RoadShape {
  kind: RoadKind;
  notches: readonly { side: 'bottom' | 'top'; center: number; width: number; depth: number }[];
}

export function planOf(shape: RoadShape, width: number, height: number): RoadPlan {
  return {
    kind: shape.kind,
    notches: shape.notches.map((notch) => {
      const w = Math.max(3, Math.round(width * notch.width));
      const col = Math.min(width - 1 - w, Math.max(1, Math.round(notch.center * width - w / 2)));
      const depth = Math.min(height - 1, Math.max(3, Math.round(height * notch.depth)));
      return { side: notch.side, col, width: w, depth };
    }),
  };
}

/** Cells under the road (in the notches). */
export function roadCells(plan: RoadPlan, width: number, height: number): number[] {
  const cells: number[] = [];
  for (const notch of plan.notches) {
    const rows = notch.side === 'bottom' ? run(height - notch.depth, height - 1) : run(0, notch.depth - 1);
    for (const row of rows) for (let col = notch.col; col < notch.col + notch.width; col++) cells.push(row * width + col);
  }
  return cells;
}

export function isRoadPlan(value: unknown, width: number, height: number): value is RoadPlan {
  if (typeof value !== 'object' || value === null) return false;
  const plan = value as Record<string, unknown>;
  if (plan.kind !== 'under' && plan.kind !== 'around' && plan.kind !== 'horseshoe') return false;
  if (!Array.isArray(plan.notches) || plan.notches.length > 3) return false;
  if (plan.kind === 'under' && plan.notches.length === 0) return false;
  const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
  const ok = plan.notches.every((notch) => {
    if (typeof notch !== 'object' || notch === null) return false;
    const { side, col, width: w, depth } = notch as Record<string, unknown>;
    if (side !== 'bottom' && (side !== 'top' || plan.kind !== 'around')) return false;
    return whole(col) && whole(w) && whole(depth) && col >= 1 && w >= 3 && col + w <= width - 1 && depth >= 1 && depth <= height - 1;
  });
  if (!ok) return false;
  // Notches neither touch each other nor cut the picture in two.
  const notches = plan.notches as RoadNotch[];
  return notches.every((a, i) =>
    notches.every((b, j) => {
      if (i >= j) return true;
      const apart = a.col + a.width < b.col || b.col + b.width < a.col;
      return apart || (a.side !== b.side && a.depth + b.depth < height - 1);
    }),
  );
}
