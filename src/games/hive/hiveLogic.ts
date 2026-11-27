import type { Difficulty } from '../../difficulty';
import { mulberry32 } from '../../random';

// -----------------------------------------------
// LA RUCHE: THE RULES
// -----------------------------------------------
// A hive of hexagonal cells. The player sets piles of coloured tiles on empty cells, one of the
// three offered at a time; three new ones come once the three are used. Only the colour on top of a
// pile counts: next to a pile with the same colour on top, the tiles of that colour jump onto the
// pile just set, and so on in a chain. Ten tiles of one colour on top of a pile fly away.
// Cells stuck with honey take nothing; ten tiles flying from a neighbour melt the honey.
// The level is won when enough tiles flew away, lost when no cell is left for a pile.
// The piles come from the level's seed and the number drawn so far: a level is the same every time.

export const CLEAR_AT = 10;
export const OFFERED = 3;

export interface Cell {
  q: number;
  r: number;
}

export interface HiveLevel {
  cells: Cell[];
  /** Cells stuck with honey at the start. */
  honey: number[];
  /** Piles already in the hive at the start, bottom tile first (empty: no pile). */
  start: number[][];
  colors: number;
  /** Chance that a band of a new pile takes a colour already on top in the hive. */
  helpful: number;
  goal: number;
  seed: number;
  /** Most piles set for 3 stars, then for 2. */
  starMoves: [number, number];
}

export interface HiveTier {
  radius: number;
  /** Cells taken out of the full hexagon, for a less round shape. */
  holes: number;
  colors: number;
  /** Middle of the helpfulness tried by the generator. */
  helpful: number;
  goal: number;
  honey: number;
  /** Share of games the greedy player (greedyMove) should lose. */
  greedyLoss: number;
}

export const HIVE_TIERS: Record<Difficulty, HiveTier> = {
  0: { radius: 2, holes: 0, colors: 3, helpful: 0.6, goal: 60, honey: 0, greedyLoss: 0 },
  1: { radius: 2, holes: 0, colors: 4, helpful: 0.45, goal: 100, honey: 0, greedyLoss: 0 },
  2: { radius: 3, holes: 7, colors: 5, helpful: 0.2, goal: 150, honey: 3, greedyLoss: 0.05 },
  3: { radius: 3, holes: 8, colors: 6, helpful: 0.15, goal: 200, honey: 5, greedyLoss: 0.25 },
  4: { radius: 3, holes: 6, colors: 7, helpful: 0.2, goal: 260, honey: 7, greedyLoss: 0.45 },
};

export const NEIGHBOUR_STEPS: readonly [number, number][] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export function neighbours(level: HiveLevel): number[][] {
  const index = new Map(level.cells.map((cell, i) => [`${cell.q},${cell.r}`, i]));
  return level.cells.map((cell) =>
    NEIGHBOUR_STEPS.map(([dq, dr]) => index.get(`${cell.q + dq},${cell.r + dr}`)).filter((i): i is number => i !== undefined),
  );
}

export const topOf = (pile: number[]): number => pile[pile.length - 1];

/** Tiles of the top colour, counted from the top. */
export function topRun(pile: number[]): number {
  let n = 0;
  for (let k = pile.length - 1; k >= 0 && pile[k] === topOf(pile); k--) n++;
  return n;
}

// -----------------------------------------------
// STATE AND MOVES
// -----------------------------------------------

export interface HiveState {
  piles: number[][];
  honey: boolean[];
  offered: (number[] | null)[];
  /** Piles drawn so far: the next ones come from the seed and this count. */
  drawn: number;
  cleared: number;
  moves: number;
}

export type HiveEvent =
  | { kind: 'move'; from: number; to: number; color: number; count: number }
  | { kind: 'clear'; cell: number; color: number; count: number }
  | { kind: 'melt'; cell: number };

/** The `index`-th pile of the level: 1 to 3 colour bands, 2 to 6 tiles, leaning to colours already on top in the hive. */
export function drawPile(level: HiveLevel, index: number, piles: number[][]): number[] {
  const random = mulberry32((level.seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const tops = piles.filter((pile) => pile.length > 0).map(topOf);
  const bands = random() < 0.45 ? 1 : random() < 0.75 ? 2 : 3;
  const pile: number[] = [];
  let last = -1;
  for (let band = 0; band < bands && pile.length < 6; band++) {
    let color: number;
    let guard = 0;
    do {
      color = tops.length > 0 && random() < level.helpful ? tops[Math.floor(random() * tops.length)] : Math.floor(random() * level.colors);
    } while (color === last && guard++ < 10);
    if (color === last) color = (color + 1) % level.colors;
    last = color;
    const size = 1 + Math.floor(random() * 3);
    for (let k = 0; k < size && pile.length < 6; k++) pile.push(color);
  }
  return pile;
}

export function newHiveState(level: HiveLevel): HiveState {
  const state: HiveState = {
    piles: level.start.map((pile) => [...pile]),
    honey: level.cells.map((_, i) => level.honey.includes(i)),
    offered: [],
    drawn: 0,
    cleared: 0,
    moves: 0,
  };
  refill(level, state);
  return state;
}

function refill(level: HiveLevel, state: HiveState): void {
  state.offered = Array.from({ length: OFFERED }, () => drawPile(level, state.drawn++, state.piles));
}

export function canSet(state: HiveState, cell: number): boolean {
  return state.piles[cell].length === 0 && !state.honey[cell];
}

/** Sets an offered pile on a cell and lets the tiles settle; returns what happened, in order. */
export function setPile(level: HiveLevel, state: HiveState, around: number[][], offer: number, cell: number): HiveEvent[] {
  const pile = state.offered[offer];
  if (!pile || !canSet(state, cell)) return [];
  state.piles[cell] = [...pile];
  state.offered[offer] = null;
  state.moves++;
  const events = settle(state, around, cell);
  if (state.offered.every((p) => p === null)) refill(level, state);
  return events;
}

/**
 * Chains of same-coloured tops. A pile takes the top tiles of a neighbour with the same colour on
 * top; the neighbour it chooses is the one with the most of that colour, so runs gather where they
 * are biggest. Ten or more of one colour on top fly away and melt the honey next door.
 */
export function settle(state: HiveState, around: number[][], start: number): HiveEvent[] {
  const events: HiveEvent[] = [];
  const queue = [start];
  for (let guard = 0; queue.length > 0 && guard < 500; guard++) {
    const cell = queue.shift()!;
    const pile = state.piles[cell];
    if (pile.length === 0) continue;
    const color = topOf(pile);
    const matching = around[cell].filter((n) => state.piles[n].length > 0 && topOf(state.piles[n]) === color);
    if (matching.length > 0) {
      // Gather into the pile whose run of this colour is the longest (the one just set on a tie).
      // The target is this cell or one of its neighbours, so at least this cell's run moves.
      const group = [cell, ...matching];
      const target = group.reduce((best, c) => (topRun(state.piles[c]) > topRun(state.piles[best]) ? c : best), cell);
      for (const from of group) {
        if (from === target || !around[target].includes(from)) continue;
        const source = state.piles[from];
        const count = topRun(source);
        source.length -= count;
        for (let k = 0; k < count; k++) state.piles[target].push(color);
        events.push({ kind: 'move', from, to: target, color, count });
        queue.push(from);
      }
      queue.unshift(target);
      continue;
    }
    if (topRun(pile) >= CLEAR_AT) {
      const count = topRun(pile);
      pile.length -= count;
      state.cleared += count;
      events.push({ kind: 'clear', cell, color, count });
      for (const n of around[cell]) {
        if (state.honey[n]) {
          state.honey[n] = false;
          events.push({ kind: 'melt', cell: n });
        }
      }
      queue.push(cell, ...around[cell]);
    }
  }
  return events;
}

export function hiveOutcome(level: HiveLevel, state: HiveState): 'playing' | 'won' | 'lost' {
  if (state.cleared >= level.goal) return 'won';
  return state.piles.some((_, cell) => canSet(state, cell)) ? 'playing' : 'lost';
}

export function hiveStars(level: HiveLevel, moves: number): number {
  return moves <= level.starMoves[0] ? 3 : moves <= level.starMoves[1] ? 2 : 1;
}

/** Which neighbours would join a pile set on `cell` right away: the preview while a pile is held. */
export function wouldJoin(state: HiveState, around: number[][], pile: number[], cell: number): number[] {
  const color = topOf(pile);
  return around[cell].filter((n) => state.piles[n].length > 0 && topOf(state.piles[n]) === color);
}

// -----------------------------------------------
// GENERATOR
// -----------------------------------------------

function shapeOf(tier: HiveTier, random: () => number): Cell[] {
  const all: Cell[] = [];
  for (let q = -tier.radius; q <= tier.radius; q++) {
    for (let r = -tier.radius; r <= tier.radius; r++) if (Math.abs(q + r) <= tier.radius) all.push({ q, r });
  }
  // Holes on the rim only, never two side by side: the hive stays one piece.
  const rim = all.filter((c) => Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r)) === tier.radius);
  const taken = new Set<string>();
  for (let tries = 0; taken.size < tier.holes && tries < 200; tries++) {
    const cell = rim[Math.floor(random() * rim.length)];
    const key = `${cell.q},${cell.r}`;
    const touches = NEIGHBOUR_STEPS.some(([dq, dr]) => taken.has(`${cell.q + dq},${cell.r + dr}`));
    if (!taken.has(key) && !touches) taken.add(key);
  }
  return all.filter((c) => !taken.has(`${c.q},${c.r}`));
}

/** A player who sets each pile where it joins the most tiles, else next to the most piles. */
export function greedyMove(state: HiveState, around: number[][]): { offer: number; cell: number } | null {
  let best: { offer: number; cell: number } | null = null;
  let bestScore = -Infinity;
  state.offered.forEach((pile, offer) => {
    if (!pile) return;
    state.piles.forEach((_, cell) => {
      if (!canSet(state, cell)) return;
      const joining = wouldJoin(state, around, pile, cell).reduce((sum, n) => sum + topRun(state.piles[n]), 0);
      const crowd = around[cell].filter((n) => state.piles[n].length > 0).length;
      const score = joining * 10 - (joining === 0 ? crowd : 0) + Math.random() * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = { offer, cell };
      }
    });
  });
  return best;
}

/** Plays a level with the greedy player: moves when won, null when lost. */
export function greedyGame(level: HiveLevel): number | null {
  const around = neighbours(level);
  const state = newHiveState(level);
  for (let guard = 0; guard < 2000; guard++) {
    const status = hiveOutcome(level, state);
    if (status === 'won') return state.moves;
    if (status === 'lost') return null;
    const move = greedyMove(state, around);
    if (!move) return null;
    setPile(level, state, around, move.offer, move.cell);
  }
  return null;
}

/** One level: several are drawn, the kept one makes the greedy player lose about as often as the tier wants. */
export function generateHive(tier: HiveTier, seed: number): HiveLevel {
  const random = mulberry32(seed);
  let best: HiveLevel | null = null;
  let bestGap = Infinity;
  for (let attempt = 0; attempt < 8 && bestGap > 0.1; attempt++) {
    const level = drawHive(tier, random, tier.helpful * (0.7 + 0.6 * random()));
    const runs = Array.from({ length: 8 }, () => greedyGame(level));
    const wins = runs.filter((moves): moves is number => moves !== null).sort((a, b) => a - b);
    const gap = Math.abs(1 - wins.length / runs.length - tier.greedyLoss);
    // Stars: from how fast the greedy player finishes this very level (or a fair guess if it always loses).
    const pace = wins.length > 0 ? wins[wins.length >> 1] : Math.ceil(level.goal / 3.2);
    level.starMoves = [Math.round(pace * 1.05), Math.round(pace * 1.35)];
    if (gap < bestGap) {
      best = level;
      bestGap = gap;
    }
  }
  return best!;
}

function drawHive(tier: HiveTier, random: () => number, helpful: number): HiveLevel {
  const cells = shapeOf(tier, random);
  const empty = cells.map(() => [] as number[]);
  // Honey away from the middle, so the start is open.
  const outer = cells.map((c, i) => ({ i, d: Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r)) })).filter((c) => c.d >= 2).map((c) => c.i);
  const honey: number[] = [];
  while (honey.length < tier.honey && honey.length < outer.length) {
    const cell = outer[Math.floor(random() * outer.length)];
    if (!honey.includes(cell)) honey.push(cell);
  }
  const level: HiveLevel = { cells, honey, start: empty, colors: tier.colors, helpful: Math.round(helpful * 100) / 100, goal: tier.goal, seed: Math.floor(random() * 2 ** 31), starMoves: [0, 0] };
  // A few piles already there, no two touching tops alike.
  const around = neighbours(level);
  const start = cells.map(() => [] as number[]);
  const free = cells.map((_, i) => i).filter((i) => !honey.includes(i));
  for (let k = 0, placed = 0; k < 40 && placed < Math.round(cells.length / 6); k++) {
    const cell = free[Math.floor(random() * free.length)];
    if (start[cell].length > 0) continue;
    const pile = drawPile(level, 1000 + k, start);
    if (around[cell].some((n) => start[n].length > 0 && topOf(start[n]) === topOf(pile))) continue;
    start[cell] = pile;
    placed++;
  }
  level.start = start;
  return level;
}

export function isHiveLevel(value: unknown): value is HiveLevel {
  if (typeof value !== 'object' || value === null) return false;
  const level = value as Record<string, unknown>;
  return (
    Array.isArray(level.cells) &&
    level.cells.every((c) => typeof c === 'object' && c !== null && Number.isInteger((c as Cell).q) && Number.isInteger((c as Cell).r)) &&
    Array.isArray(level.honey) &&
    level.honey.every(Number.isInteger) &&
    Array.isArray(level.start) &&
    level.start.length === level.cells.length &&
    level.start.every((pile) => Array.isArray(pile) && pile.every(Number.isInteger)) &&
    Number.isInteger(level.colors) &&
    typeof level.helpful === 'number' &&
    Number.isInteger(level.goal) &&
    Number.isInteger(level.seed) &&
    Array.isArray(level.starMoves) &&
    level.starMoves.length === 2 &&
    level.starMoves.every(Number.isInteger)
  );
}
