import { mulberry32 } from '../../random';

// -----------------------------------------------
// DUO: PUZZLE, GENERATOR AND SOLVER (no DOM)
// -----------------------------------------------
// A square n x n grid (n even) filled with two tokens, 0 (Eloise) and 1 (the companion):
//   1. never three of the same token in a row, across or down;
//   2. as many of each token in every row and every column;
//   3. no two rows alike, and no two columns alike.
// Cells are numbered row * n + col. A line (row or column) is also read as a bit mask: bit k is
// its k-th cell, set for token 1.

export const EMPTY = -1;
export type Token = 0 | 1;

export interface DuoTier {
  size: number;
  /** Hardest technique the player may need (see Technique). */
  maxTechnique: Technique;
  /** Clues are taken away until only this share of the cells is left (0: as few as possible). */
  keepShare: number;
  /** Grids made; the one that fits best is kept (see scoreFor). */
  tries: number;
  /** Wanted range of hard steps; without it the hardest grid is kept. */
  hardSteps?: [number, number];
}

/**
 * What the player has to see to place a token, from the simplest. All of them are done in one
 * line at a time, in the head: no guess, no chain of "what if".
 */
export const Technique = {
  /** Two alike side by side, or two alike with a hole between: the next one is the other token. */
  Pairs: 1,
  /** A line that already has its count of one token: the rest is the other one. */
  Count: 2,
  /** One token of a kind left in a line: some places for it would make three in a row. */
  LastOne: 3,
  /** Two tokens of a kind left in a line: some ways of placing them make three in a row. */
  LastTwo: 4,
  /** Rule 3: a line with one token of a kind left cannot end up like a full parallel line. */
  Twins: 5,
} as const;
export type Technique = (typeof Technique)[keyof typeof Technique];

/**
 * One tier per difficulty, easiest first. Eloise found the grids too narrow (one token to find
 * at a time, and only by seeing everything ahead), so from Moyen on a few more clues are kept,
 * Difficile no longer needs the hard techniques and Expert keeps 2 to 4 hard steps instead of the
 * most it can find. Measured with a script in the scratchpad: moments with no Pairs or Count token
 * at hand, per grid, went from 2.3 / 6.3 / 14 to about 1.3 / 2.5 / 9.
 */
export const DUO_TIERS: readonly DuoTier[] = [
  { size: 6, maxTechnique: Technique.Count, keepShare: 0.5, tries: 1 },
  { size: 6, maxTechnique: Technique.Count, keepShare: 0, tries: 1 },
  { size: 8, maxTechnique: Technique.LastOne, keepShare: 0.3, tries: 1 },
  { size: 10, maxTechnique: Technique.LastOne, keepShare: 0.27, tries: 1 },
  { size: 12, maxTechnique: Technique.Twins, keepShare: 0, tries: 8, hardSteps: [2, 4] },
];

/** Changes when the tiers do: a grid made in advance with older tiers is thrown away. */
export const DUO_GEN = 2;

export interface DuoPuzzle {
  size: number;
  /** The one solution, row-major, 0 or 1 per cell. */
  solution: Token[];
  /** The starting tokens: true where the cell is given. */
  givens: boolean[];
  /** Hardness measured by the solver (higher is harder). */
  hardness: number;
}

// -----------------------------------------------
// LINES
// -----------------------------------------------

const linesCache = new Map<number, number[]>();

/** Every valid line of length n as a mask: half of each token, never three alike in a row. */
export function validLines(n: number): number[] {
  let lines = linesCache.get(n);
  if (lines) return lines;
  lines = [];
  const full = (1 << n) - 1;
  for (let mask = 0; mask <= full; mask++) {
    if (popcount(mask) !== n / 2) continue;
    if (hasTriple(mask, n)) continue;
    lines.push(mask);
  }
  linesCache.set(n, lines);
  return lines;
}

function hasTriple(mask: number, n: number): boolean {
  const zeros = ~mask & ((1 << n) - 1);
  return (mask & (mask >> 1) & (mask >> 2)) !== 0 || (zeros & (zeros >> 1) & (zeros >> 2)) !== 0;
}

export function popcount(value: number): number {
  let count = 0;
  while (value) {
    value &= value - 1;
    count++;
  }
  return count;
}

const cellsCache = new Map<number, number[][]>();

/** Cells of every line: rows 0..n-1, then columns n..2n-1. */
export function lineCells(n: number): number[][] {
  let cells = cellsCache.get(n);
  if (cells) return cells;
  cells = [];
  for (let r = 0; r < n; r++) cells.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) cells.push(Array.from({ length: n }, (_, r) => r * n + c));
  cellsCache.set(n, cells);
  return cells;
}

// -----------------------------------------------
// A FULL SOLUTION
// -----------------------------------------------

/** A random valid full grid, row by row with backtracking; restarts when it gets stuck. */
export function randomSolution(n: number, random: () => number): Token[] {
  const lines = validLines(n);
  const half = n / 2;
  const full = (1 << n) - 1;
  for (;;) {
    const rows: number[] = [];
    const ones = new Array<number>(n).fill(0);
    let budget = 4000;
    const place = (r: number): boolean => {
      if (r === n) return columnsDistinct(rows, n);
      if (--budget < 0) return false;
      for (const row of shuffle([...lines], random)) {
        if (rows.includes(row)) continue;
        if (r >= 2) {
          const a = rows[r - 1];
          const b = rows[r - 2];
          if ((a & b & row) !== 0 || (~a & ~b & ~row & full) !== 0) continue;
        }
        let fits = true;
        for (let c = 0; c < n && fits; c++) {
          const bit = (row >> c) & 1;
          const o = ones[c] + bit;
          if (o > half || r + 1 - o > half) fits = false;
        }
        if (!fits) continue;
        for (let c = 0; c < n; c++) ones[c] += (row >> c) & 1;
        rows.push(row);
        if (place(r + 1)) return true;
        rows.pop();
        for (let c = 0; c < n; c++) ones[c] -= (row >> c) & 1;
        if (budget < 0) return false;
      }
      return false;
    };
    if (!place(0)) continue;
    const grid: Token[] = [];
    for (const row of rows) for (let c = 0; c < n; c++) grid.push(((row >> c) & 1) as Token);
    return grid;
  }
}

function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function columnsDistinct(rows: number[], n: number): boolean {
  const seen = new Set<number>();
  for (let c = 0; c < n; c++) {
    let column = 0;
    for (let r = 0; r < n; r++) column |= ((rows[r] >> c) & 1) << r;
    if (seen.has(column)) return false;
    seen.add(column);
  }
  return true;
}

// -----------------------------------------------
// SOLVING BY DEDUCTION, STEP BY STEP
// -----------------------------------------------
// At each step the solver looks at the grid as it is, finds every token the simplest technique
// that works can place, and places them all at once. A step is what a player sees in one look:
// few tokens per step means a narrow path through the grid.

export interface Deduction {
  solved: boolean;
  /** The grid as far as deduction went (EMPTY where it stopped). */
  grid: number[];
  /** Hardest technique needed. */
  technique: number;
  /** Steps that needed each technique (index = technique). */
  rounds: number[];
  /** Tokens found at each step: what the player could place at that moment. */
  widths: number[];
  /** Steps that needed a hard technique (two left in a line, or twin lines). */
  hardSteps: number;
  /** Higher is harder: the hardest technique, then the hard steps, the medium ones, the length of the path. */
  hardness: number;
  /** Each step's technique and tokens, when asked for. */
  trace?: { technique: number; cells: [number, number][] }[];
}

/**
 * Solves the grid the way a player does, always with the simplest technique that places
 * something. `solved` false means a guess (or a harder technique) would be needed.
 */
export function solveByDeduction(n: number, start: readonly number[], maxTechnique: number = Technique.Twins, withTrace = false): Deduction {
  const grid = [...start];
  const lines = lineCells(n);
  const rounds = [0, 0, 0, 0, 0, 0];
  const widths: number[] = [];
  const trace: { technique: number; cells: [number, number][] }[] = [];
  let empty = grid.filter((value) => value === EMPTY).length;
  let technique = 0;
  while (empty > 0) {
    let used = 0;
    let found = new Map<number, number>();
    for (let t = 1; t <= maxTechnique && !used; t++) {
      found = deduce(t, n, grid, lines);
      if (found.size > 0) used = t;
    }
    if (!used) break;
    for (const [cell, value] of found) grid[cell] = value;
    empty -= found.size;
    rounds[used]++;
    widths.push(found.size);
    if (withTrace) trace.push({ technique: used, cells: [...found] });
    technique = Math.max(technique, used);
  }
  const hardSteps = rounds[Technique.LastTwo] + rounds[Technique.Twins];
  const steps = widths.length;
  const hardness = technique * 1000 + 12 * hardSteps + 3 * rounds[Technique.LastOne] + steps;
  return { solved: empty === 0, grid, technique, rounds, widths, hardSteps, hardness, ...(withTrace ? { trace } : {}) };
}

/** Every token technique t can place on the grid as it is (the grid is not changed). */
function deduce(t: number, n: number, grid: readonly number[], lines: number[][]): Map<number, number> {
  const found = new Map<number, number>();
  if (t === Technique.Pairs) {
    for (const line of lines) {
      const at = (i: number) => (i >= 0 && i < n ? grid[line[i]] : EMPTY);
      for (let k = 0; k < n; k++) {
        if (grid[line[k]] !== EMPTY) continue;
        if (at(k - 1) !== EMPTY && at(k - 1) === at(k - 2)) found.set(line[k], 1 - at(k - 1));
        else if (at(k + 1) !== EMPTY && at(k + 1) === at(k + 2)) found.set(line[k], 1 - at(k + 1));
        else if (at(k - 1) !== EMPTY && at(k - 1) === at(k + 1)) found.set(line[k], 1 - at(k - 1));
      }
    }
    return found;
  }
  const half = n / 2;
  if (t === Technique.Count) {
    for (const line of lines) {
      let ones = 0;
      let zeros = 0;
      for (const cell of line) {
        if (grid[cell] === 1) ones++;
        else if (grid[cell] === 0) zeros++;
      }
      if (ones + zeros === n || (ones < half && zeros < half)) continue;
      for (const cell of line) if (grid[cell] === EMPTY) found.set(cell, ones === half ? 0 : 1);
    }
    return found;
  }
  // Counting a line: every valid way of finishing it that agrees with what is there. A cell that
  // gets the same token in all of them is found. LastOne looks at lines with a single token of a
  // kind left, LastTwo at lines with two; Twins also leaves out the ways that copy a full
  // parallel line, in lines with a single token of a kind left.
  const valid = validLines(n);
  const full = (1 << n) - 1;
  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    let known = 0;
    let value = 0;
    for (let k = 0; k < n; k++) {
      const v = grid[line[k]];
      if (v === EMPTY) continue;
      known |= 1 << k;
      if (v === 1) value |= 1 << k;
    }
    if (known === full) continue;
    const onesLeft = half - popcount(value);
    const zerosLeft = half - (popcount(known) - popcount(value));
    const fewest = Math.min(onesLeft, zerosLeft);
    if (fewest !== (t === Technique.LastTwo ? 2 : 1)) continue;
    const twins = t === Technique.Twins ? fullParallels(n, grid, lines, l) : [];
    if (t === Technique.Twins && twins.length === 0) continue;
    let all = full;
    let any = 0;
    for (const candidate of valid) {
      if ((candidate & known) !== value || twins.includes(candidate)) continue;
      all &= candidate;
      any |= candidate;
    }
    for (let k = 0; k < n; k++) {
      if (known & (1 << k)) continue;
      if (all & (1 << k)) found.set(line[k], 1);
      else if (!(any & (1 << k))) found.set(line[k], 0);
    }
  }
  return found;
}

/** Masks of the full lines parallel to line l. */
function fullParallels(n: number, grid: readonly number[], lines: number[][], l: number): number[] {
  const masks: number[] = [];
  const from = l < n ? 0 : n;
  for (let o = from; o < from + n; o++) {
    if (o === l) continue;
    let mask = 0;
    let complete = true;
    for (let k = 0; k < n && complete; k++) {
      const v = grid[lines[o][k]];
      if (v === EMPTY) complete = false;
      else if (v === 1) mask |= 1 << k;
    }
    if (complete) masks.push(mask);
  }
  return masks;
}

// -----------------------------------------------
// MAKING A PUZZLE
// -----------------------------------------------

/** A grid with one solution, solvable by deduction alone with the tier's techniques. */
export function generateDuo(tier: DuoTier, seed: number): DuoPuzzle {
  const random = mulberry32(seed);
  let best: { puzzle: DuoPuzzle; score: number } | null = null;
  for (let attempt = 0; attempt < tier.tries; attempt++) {
    const { puzzle, deduction } = carve(tier, random);
    const score = scoreFor(tier, deduction);
    if (!best || score > best.score) best = { puzzle, score };
  }
  return best!.puzzle;
}

/** How well a grid fits its tier: the hardest wins, or the one whose hard steps fall in the tier's range. */
function scoreFor(tier: DuoTier, deduction: Deduction): number {
  if (!tier.hardSteps) return deduction.hardness;
  const [least, most] = tier.hardSteps;
  const off = deduction.hardSteps < least ? least - deduction.hardSteps : deduction.hardSteps > most ? deduction.hardSteps - most : 0;
  return -1000 * off + deduction.widths.length;
}

/** Takes clues away one by one, in a random order, while the grid stays solvable by deduction. */
function carve(tier: DuoTier, random: () => number): { puzzle: DuoPuzzle; deduction: Deduction } {
  const n = tier.size;
  const solution = randomSolution(n, random);
  const grid: number[] = [...solution];
  const order = shuffle(Array.from({ length: n * n }, (_, i) => i), random);
  const keep = Math.round(tier.keepShare * n * n);
  let clues = n * n;
  for (const cell of order) {
    if (clues <= keep) break;
    grid[cell] = EMPTY;
    if (solveByDeduction(n, grid, tier.maxTechnique).solved) clues--;
    else grid[cell] = solution[cell];
  }
  const deduction = solveByDeduction(n, grid, tier.maxTechnique);
  return { puzzle: { size: n, solution, givens: grid.map((value) => value !== EMPTY), hardness: deduction.hardness }, deduction };
}
