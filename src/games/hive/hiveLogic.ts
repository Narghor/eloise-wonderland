import type { Difficulty } from '../../difficulty';
import { mulberry32 } from '../../random';

// -----------------------------------------------
// LA RUCHE: THE RULES
// -----------------------------------------------
// A hive of hexagonal cells. The player sets piles of coloured tiles on empty cells, one of the
// three offered at a time; three new ones come once the three are used. Only the colour on top of a
// pile counts: touching piles with the same colour on top gather onto one of them, and the piles left
// behind show a new top, which may gather in turn. Once nothing gathers any more, ten tiles of one
// colour on top of a pile fly away, and what they uncover may gather again.
// No goal: the hive is played until no cell is left for a pile; the score is the tiles flown away.
// The player picks the size of the hive and the number of colours (Eloise, 20/12).
// The piles come from the hive's seed and the number drawn so far: a hive replays the same every time.

export const CLEAR_AT = 10;
export const OFFERED = 3;

export interface Cell {
  q: number;
  r: number;
}

/** A full hexagon of `radius`, every other cell of its rim taken out when `trimmed`. */
interface HiveShape {
  radius: number;
  trimmed: boolean;
}

const SHAPES: readonly HiveShape[] = [
  { radius: 2, trimmed: false },
  { radius: 3, trimmed: true },
  { radius: 3, trimmed: false },
  { radius: 4, trimmed: true },
  { radius: 4, trimmed: false },
];

/** Cells of each size, smallest first: 19, 28, 37, 49, 61. */
export const HIVE_SIZES: readonly number[] = SHAPES.map(({ radius, trimmed }) => 3 * radius * (radius + 1) + 1 - (trimmed ? 3 * radius : 0));
export const MIN_COLORS = 3;
export const MAX_COLORS = 9;

export interface HiveSettings {
  /** Index in HIVE_SIZES. */
  size: number;
  colors: number;
}

export function isHiveSettings(value: unknown): value is HiveSettings {
  if (typeof value !== 'object' || value === null) return false;
  const { size, colors } = value as Record<string, unknown>;
  return Number.isInteger(size) && (size as number) >= 0 && (size as number) < SHAPES.length && Number.isInteger(colors) && (colors as number) >= MIN_COLORS && (colors as number) <= MAX_COLORS;
}

export const settingsKey = (settings: HiveSettings): string => `${HIVE_SIZES[settings.size]}-${settings.colors}`;

/**
 * Ready-made settings (the player may also set both by hand). The careful player sets about 310,
 * 190 and 100 piles before the hive is full (measured 20/12/2026, a new colour every 40 piles).
 */
export const HIVE_PRESETS: readonly { name: string; settings: HiveSettings }[] = [
  { name: 'Facile', settings: { size: 2, colors: 6 } },
  { name: 'Moyen', settings: { size: 1, colors: 7 } },
  { name: 'Difficile', settings: { size: 0, colors: 7 } },
];

export function presetOf(settings: HiveSettings): string | null {
  return HIVE_PRESETS.find((p) => p.settings.size === settings.size && p.settings.colors === settings.colors)?.name ?? null;
}

// -----------------------------------------------
// COINS
// -----------------------------------------------
// Paid at the end, from the tiles flown, without a ceiling (Eloise, 20/12: a ceiling would make her
// stop once reached). Flo asked that she cannot farm them (20/12): the rate is set on the most a pile
// can bring, not on how the careful player does. A pile brings 3.3 tiles on average and no more can
// fly away than come in, so even perfect play earns at most 1 coin for 9 piles on the easiest settings
// (difficulty 0) up to 1 for 5 piles on the hardest (difficulty 4), the old hive's pace. A hard setting
// pays nearly twice as much per tile, and playing well pays through a longer, fuller game.

/** Tiles flown for one coin, by setting difficulty: 3.3 tiles a pile × 9, 8, 7, 6, 5 piles. */
const TILES_PER_COIN: Record<Difficulty, number> = [30, 26, 23, 20, 16];

/**
 * How hard a setting is, from how long the careful player lasts (piles set, measured 20/12/2026: 400 or
 * more, 250, 150, 80, fewer): the coin rate, the casino ticket and the farm booster. Smoothed so that a
 * bigger hive or fewer colours is never harder.
 */
const SETTING_DIFFICULTY: readonly (readonly Difficulty[])[] = [
  [1, 2, 3, 3, 3, 4, 4],
  [1, 1, 2, 2, 2, 3, 4],
  [0, 1, 1, 1, 1, 2, 3],
  [0, 0, 0, 1, 1, 1, 2],
  [0, 0, 0, 0, 0, 1, 1],
];

export const settingDifficulty = (settings: HiveSettings): Difficulty => SETTING_DIFFICULTY[settings.size][settings.colors - MIN_COLORS];
export const tilesPerCoin = (settings: HiveSettings): number => TILES_PER_COIN[settingDifficulty(settings)];
export const coinsFor = (settings: HiveSettings, tiles: number): number => Math.floor(tiles / tilesPerCoin(settings));

/** A game this short drops neither the casino ticket nor the farm booster (a quick loss is not a level). */
export const DROPS_FROM_PILES = 30;

export interface HiveLevel {
  cells: Cell[];
  /** Piles already in the hive at the start, bottom tile first (empty: no pile). */
  start: number[][];
  colors: number;
  /** Chance that a band of a new pile takes a colour already on top in the hive. */
  helpful: number;
  seed: number;
}

/** The same for every size and colour count: the player's two settings make the difficulty. */
const HELPFUL = 0.15;

/**
 * The hive gets harder as it goes (Eloise chose it, 20/12): a new colour every NEW_COLOR_EVERY piles,
 * up to ALL_COLORS. Without it, most settings never filled up (the careful player went past 600 piles).
 */
export const NEW_COLOR_EVERY = 40;
export const ALL_COLORS = 14;

/** Colours the `index`-th pile is drawn from. */
export const colorsAt = (level: HiveLevel, index: number): number => Math.min(ALL_COLORS, level.colors + Math.floor(index / NEW_COLOR_EVERY));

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
  offered: (number[] | null)[];
  /** Piles drawn so far: the next ones come from the seed and this count. */
  drawn: number;
  cleared: number;
  moves: number;
}

export type HiveEvent =
  | { kind: 'move'; from: number; to: number; color: number; count: number }
  | { kind: 'clear'; cell: number; color: number; count: number };

/** The `index`-th pile of the hive: 1 to 3 colour bands, 2 to 6 tiles, leaning to colours already on top in the hive. */
export function drawPile(level: HiveLevel, index: number, piles: number[][], colors = colorsAt(level, index)): number[] {
  const random = mulberry32((level.seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const tops = piles.filter((pile) => pile.length > 0).map(topOf);
  const bands = random() < 0.45 ? 1 : random() < 0.75 ? 2 : 3;
  const pile: number[] = [];
  let last = -1;
  for (let band = 0; band < bands && pile.length < 6; band++) {
    let color: number;
    let guard = 0;
    do {
      color = tops.length > 0 && random() < level.helpful ? tops[Math.floor(random() * tops.length)] : Math.floor(random() * colors);
    } while (color === last && guard++ < 10);
    if (color === last) color = (color + 1) % colors;
    last = color;
    const size = 1 + Math.floor(random() * 3);
    for (let k = 0; k < size && pile.length < 6; k++) pile.push(color);
  }
  return pile;
}

export function newHiveState(level: HiveLevel): HiveState {
  const state: HiveState = { piles: level.start.map((pile) => [...pile]), offered: [], drawn: 0, cleared: 0, moves: 0 };
  refill(level, state);
  return state;
}

function refill(level: HiveLevel, state: HiveState): void {
  state.offered = Array.from({ length: OFFERED }, () => drawPile(level, state.drawn++, state.piles));
}

export function canSet(state: HiveState, cell: number): boolean {
  return state.piles[cell].length === 0;
}

/** The hive is full: not one cell left for a pile. */
export function hiveFull(state: HiveState): boolean {
  return !state.piles.some((pile) => pile.length === 0);
}

/** Sets an offered pile on a cell and lets the tiles settle; returns what happened, in order. */
export function setPile(level: HiveLevel, state: HiveState, around: number[][], offer: number, cell: number): HiveEvent[] {
  const pile = state.offered[offer];
  if (!pile || !canSet(state, cell)) return [];
  state.piles[cell] = [...pile];
  state.offered[offer] = null;
  state.moves++;
  const events: HiveEvent[] = [];
  resolve(state, around, [cell], chooser(0), events, { placed: cell, gave: new Set() });
  if (state.offered.every((p) => p === null)) refill(level, state);
  return events;
}

/** Piles touching `start`, step by step, with `color` on top (start first). */
function cluster(piles: number[][], around: number[][], start: number, color: number): number[] {
  const seen = new Set([start]);
  const group = [start];
  for (let k = 0; k < group.length; k++) {
    for (const n of around[group[k]]) {
      if (seen.has(n) || piles[n].length === 0 || topOf(piles[n]) !== color) continue;
      seen.add(n);
      group.push(n);
    }
  }
  return group;
}

/** Steps from a cell to every other cell of the hive. */
function stepsFrom(around: number[][], from: number): number[] {
  const steps = around.map(() => Infinity);
  steps[from] = 0;
  const queue = [from];
  for (let k = 0; k < queue.length; k++) {
    for (const n of around[queue[k]]) {
      if (steps[n] !== Infinity) continue;
      steps[n] = steps[queue[k]] + 1;
      queue.push(n);
    }
  }
  return steps;
}

/** What a chain knows: the pile just set, and the piles that gave tiles since. */
interface Chain {
  placed: number;
  gave: Set<number>;
}

/** Every other pile of the group gives its run of the colour to the target, the nearest first. */
function gather(state: HiveState, around: number[][], group: number[], target: number, events: HiveEvent[], chain: Chain): void {
  const steps = stepsFrom(around, target);
  const color = topOf(state.piles[target]);
  const sources = group.filter((c) => c !== target).sort((a, b) => steps[a] - steps[b]);
  for (const from of sources) {
    const source = state.piles[from];
    const count = topRun(source);
    source.length -= count;
    for (let k = 0; k < count; k++) state.piles[target].push(color);
    events.push({ kind: 'move', from, to: target, color, count });
    chain.gave.add(from);
  }
}

/**
 * Everything that follows a change on the `changed` piles: first every gathering, chain after chain;
 * then, once nothing gathers any more, the runs of ten or more fly away all together, and what they
 * uncover may start new chains.
 */
function resolve(state: HiveState, around: number[][], changed: number[], choose: Chooser, events: HiveEvent[], chain: Chain): void {
  let queue = [...changed];
  for (let round = 0; round < 200; round++) {
    for (let guard = 0; queue.length > 0 && guard < 500; guard++) {
      const cell = queue.shift()!;
      const pile = state.piles[cell];
      if (pile.length === 0) continue;
      const group = cluster(state.piles, around, cell, topOf(pile));
      if (group.length < 2) continue;
      const target = choose(state, around, group, chain);
      gather(state, around, group, target, events, chain);
      // The target keeps its colour on top, and none of it is left around: only the givers changed.
      for (const from of group) if (from !== target) queue.push(from);
    }
    const full = state.piles.map((_, c) => c).filter((c) => state.piles[c].length > 0 && topRun(state.piles[c]) >= CLEAR_AT);
    if (full.length === 0) return;
    for (const cell of full) {
      const pile = state.piles[cell];
      const color = topOf(pile);
      const count = topRun(pile);
      pile.length -= count;
      state.cleared += count;
      events.push({ kind: 'clear', cell, color, count });
    }
    queue = full;
  }
}

/** The pile a cluster gathers onto, `group[0]` being the pile just set or whose top just changed. */
type Chooser = (state: HiveState, around: number[][], group: number[], chain: Chain) => number;

/** A copy of the piles to try things on. */
const trialOf = (state: HiveState): HiveState => ({ ...state, piles: state.piles.map((p) => [...p]), offered: [] });

/** Colours stacked under another one, over the whole hive: what a careful player tries to part. */
function buried(piles: number[][]): number {
  let n = 0;
  for (const pile of piles) for (let k = 1; k < pile.length; k++) if (pile[k] !== pile[k - 1]) n++;
  return n;
}

const freeCells = (piles: number[][]): number => piles.filter((p) => p.length === 0).length;

/** How deep the look-ahead tries every pile of a cluster; past that, a quick guess. */
const LOOK_DEPTH = 3;

/**
 * Onto the pile that makes the most chains (Eloise, 20/12: a two-colour pile set between a pile of
 * each colour gives each colour to its pile and empties its cell). Then: the most tiles flying away,
 * the fewest colours left buried under another one, the most free cells; then a pile that has not
 * given tiles in this chain, and the pile just set (Eloise, 20/12: on a tie, onto the pile just set,
 * as before; but once it gave a colour away, it goes on giving, and its cell empties).
 * Eloise's earlier wish holds: a one-colour pile set on a two-colour one's colour takes it, as that
 * uncovers the colour beneath.
 */
function chooser(depth: number): Chooser {
  if (depth >= LOOK_DEPTH) return quickChoice;
  const inner = chooser(depth + 1);
  return (state, around, group, chain) => {
    let best = group[0];
    let bestScore: number[] | null = null;
    for (const target of group) {
      const trial = trialOf(state);
      const events: HiveEvent[] = [];
      const trialChain: Chain = { placed: chain.placed, gave: new Set(chain.gave) };
      gather(trial, around, group, target, events, trialChain);
      resolve(trial, around, group.filter((c) => c !== target), inner, events, trialChain);
      const score = [
        events.filter((e) => e.kind === 'move').length,
        trial.cleared - state.cleared,
        -buried(trial.piles),
        freeCells(trial.piles),
        ...tieBreak(target, chain),
      ];
      if (bestScore === null || better(score, bestScore)) {
        bestScore = score;
        best = target;
      }
    }
    return best;
  };
}

/** Last on a tie: a pile that has not given tiles in this chain, then the pile just set. */
const tieBreak = (target: number, chain: Chain): number[] => [chain.gave.has(target) ? 0 : 1, target === chain.placed ? 1 : 0];

/** Deep in the look-ahead: the target that leaves the fewest colours buried, then the tie-break. */
const quickChoice: Chooser = (state, around, group, chain) => {
  let best = group[0];
  let bestScore: number[] | null = null;
  for (const target of group) {
    const trial = trialOf(state);
    gather(trial, around, group, target, [], { placed: chain.placed, gave: new Set() });
    const score = [-buried(trial.piles), ...tieBreak(target, chain)];
    if (bestScore === null || better(score, bestScore)) {
      bestScore = score;
      best = target;
    }
  }
  return best;
};

function better(a: number[], b: number[]): boolean {
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] > b[k];
  return false;
}

/** Which piles would gather with a pile set on `cell` right away (its whole cluster): the preview while a pile is held. */
export function wouldJoin(state: HiveState, around: number[][], pile: number[], cell: number): number[] {
  const piles = state.piles.map((p, c) => (c === cell ? pile : p));
  return cluster(piles, around, cell, topOf(pile)).slice(1);
}

// -----------------------------------------------
// GENERATOR
// -----------------------------------------------

/** The cells of the rim of a hexagon, in order around it. */
function ring(radius: number): Cell[] {
  const cells: Cell[] = [];
  let q = NEIGHBOUR_STEPS[4][0] * radius;
  let r = NEIGHBOUR_STEPS[4][1] * radius;
  for (let side = 0; side < 6; side++) {
    for (let k = 0; k < radius; k++) {
      cells.push({ q, r });
      q += NEIGHBOUR_STEPS[side][0];
      r += NEIGHBOUR_STEPS[side][1];
    }
  }
  return cells;
}

function shapeOf(shape: HiveShape, random: () => number): Cell[] {
  const all: Cell[] = [];
  for (let q = -shape.radius; q <= shape.radius; q++) {
    for (let r = -shape.radius; r <= shape.radius; r++) if (Math.abs(q + r) <= shape.radius) all.push({ q, r });
  }
  if (!shape.trimmed) return all;
  // Every other cell of the rim: a flower, the same size every time, one way round or the other.
  const parity = random() < 0.5 ? 0 : 1;
  const holes = new Set(ring(shape.radius).filter((_, k) => k % 2 === parity).map((c) => `${c.q},${c.r}`));
  return all.filter((c) => !holes.has(`${c.q},${c.r}`));
}

/** A new hive: the shape of its size, and a few piles already there, no two touching tops alike. */
export function generateHive(settings: HiveSettings, seed: number): HiveLevel {
  const random = mulberry32(seed);
  const cells = shapeOf(SHAPES[settings.size], random);
  const level: HiveLevel = { cells, start: cells.map(() => []), colors: settings.colors, helpful: HELPFUL, seed: Math.floor(random() * 2 ** 31) };
  const around = neighbours(level);
  const start = cells.map(() => [] as number[]);
  for (let k = 0, placed = 0; k < 40 && placed < Math.round(cells.length / 6); k++) {
    const cell = Math.floor(random() * cells.length);
    if (start[cell].length > 0) continue;
    const pile = drawPile(level, 1000 + k, start, level.colors);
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
    Array.isArray(level.start) &&
    level.start.length === level.cells.length &&
    level.start.every((pile) => Array.isArray(pile) && pile.every(Number.isInteger)) &&
    Number.isInteger(level.colors) &&
    typeof level.helpful === 'number' &&
    Number.isInteger(level.seed)
  );
}

// -----------------------------------------------
// THE CAREFUL PLAYER (to measure the settings)
// -----------------------------------------------

/**
 * A player who tries every move with the real rules, one step ahead, and likes tiles flying away,
 * free cells and piles of one colour (Eloise parts the colours of a pile to set up chains).
 */
export function greedyMove(level: HiveLevel, state: HiveState, around: number[][], random: () => number = Math.random): { offer: number; cell: number } | null {
  let best: { offer: number; cell: number } | null = null;
  let bestScore = -Infinity;
  state.offered.forEach((pile, offer) => {
    if (!pile) return;
    state.piles.forEach((_, cell) => {
      if (!canSet(state, cell)) return;
      const trial: HiveState = { ...trialOf(state), offered: state.offered.map((p) => p && [...p]) };
      setPile(level, trial, around, offer, cell);
      const score = (trial.cleared - state.cleared) * 10 + freeCells(trial.piles) * 4 - buried(trial.piles) * 3 + random();
      if (score > bestScore) {
        bestScore = score;
        best = { offer, cell };
      }
    });
  });
  return best;
}

/** Plays a hive with the careful player until it is full (or `limit` piles): piles set and tiles flown. */
export function greedyGame(level: HiveLevel, limit = 1000, random: () => number = Math.random): { moves: number; cleared: number } {
  const around = neighbours(level);
  const state = newHiveState(level);
  while (!hiveFull(state) && state.moves < limit) {
    const move = greedyMove(level, state, around, random);
    if (!move) break;
    setPile(level, state, around, move.offer, move.cell);
  }
  return { moves: state.moves, cleared: state.cleared };
}
