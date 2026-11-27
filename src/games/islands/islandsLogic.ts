import type { Difficulty } from '../../difficulty';
import { mulberry32 } from '../../random';

// -----------------------------------------------
// ARCHIPEL: THE RULES
// -----------------------------------------------
// Islands on a grid, each with a number. Bridges join two islands in the same row or column with
// nothing between them, one or two per pair, never across another bridge. Every island gets exactly
// its number of bridges and the whole archipelago is joined. A level keeps only grids with a single
// answer, so a wrong bridge is always a mistake.

export interface Island {
  r: number;
  c: number;
  need: number;
}

export interface IslandsLevel {
  size: number;
  islands: Island[];
  /** The single answer: [island a, island b, bridges]. */
  answer: [number, number, number][];
}

/** Two islands that see each other: a place for bridges. */
export interface Link {
  a: number;
  b: number;
  horizontal: boolean;
}

export interface IslandsTier {
  size: number;
  islands: number;
  /** Grids drawn with a single answer; the hardest one is kept. */
  candidates: number;
}

export const ISLANDS_TIERS: Record<Difficulty, IslandsTier> = {
  0: { size: 6, islands: 8, candidates: 1 },
  1: { size: 7, islands: 12, candidates: 1 },
  2: { size: 8, islands: 17, candidates: 3 },
  3: { size: 9, islands: 22, candidates: 8 },
  4: { size: 10, islands: 28, candidates: 14 },
};

const DIRS: readonly [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export const linkKey = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Every pair of islands that see each other, and each island's neighbour in each direction. */
export function linksOf(level: IslandsLevel): { links: Link[]; around: (number | null)[][] } {
  const at = new Map(level.islands.map((island, i) => [island.r * level.size + island.c, i]));
  const around = level.islands.map((island) =>
    DIRS.map(([dr, dc]) => {
      let r = island.r + dr;
      let c = island.c + dc;
      while (r >= 0 && c >= 0 && r < level.size && c < level.size) {
        const found = at.get(r * level.size + c);
        if (found !== undefined) return found;
        r += dr;
        c += dc;
      }
      return null;
    }),
  );
  const links: Link[] = [];
  const seen = new Set<string>();
  around.forEach((neighbours, a) =>
    neighbours.forEach((b) => {
      if (b === null || seen.has(linkKey(a, b))) return;
      seen.add(linkKey(a, b));
      links.push({ a: Math.min(a, b), b: Math.max(a, b), horizontal: level.islands[a].r === level.islands[b].r });
    }),
  );
  return { links, around };
}

export function linksCross(islands: Island[], one: Link, two: Link): boolean {
  if (one.horizontal === two.horizontal) return false;
  const h = one.horizontal ? one : two;
  const v = one.horizontal ? two : one;
  const row = islands[h.a].r;
  const c1 = Math.min(islands[h.a].c, islands[h.b].c);
  const c2 = Math.max(islands[h.a].c, islands[h.b].c);
  const col = islands[v.a].c;
  const r1 = Math.min(islands[v.a].r, islands[v.b].r);
  const r2 = Math.max(islands[v.a].r, islands[v.b].r);
  return c1 < col && col < c2 && r1 < row && row < r2;
}

// -----------------------------------------------
// SOLVER: counts answers (up to a limit) by deduction and guesses
// -----------------------------------------------

/** How many answers the grid has, stopping at `limit`. */
export function countAnswers(level: IslandsLevel, limit = 2): number {
  return solveIslands(level, limit).answers;
}

/**
 * Answers found (stopping at `limit`) and how many times the solver had to guess: a grid where
 * counting alone never gets stuck needs no guess at all.
 */
export function solveIslands(level: IslandsLevel, limit = 2): { answers: number; guesses: number } {
  const { links } = linksOf(level);
  const islands = level.islands;
  const touching = islands.map((_, i) => links.map((link, l) => (link.a === i || link.b === i ? l : -1)).filter((l) => l >= 0));
  const crossing = links.map((one) => links.map((two, l) => (linksCross(islands, one, two) ? l : -1)).filter((l) => l >= 0));
  let found = 0;
  let steps = 0;
  let guesses = 0;

  // A link's bridges are between lo and hi.
  const search = (lo: number[], hi: number[]): void => {
    if (found >= limit || ++steps > 200000) return;
    if (!settle(lo, hi)) return;
    const open = lo.findIndex((value, l) => value !== hi[l]);
    if (open < 0) {
      if (joined(lo, (l) => lo[l] > 0)) found++;
      return;
    }
    guesses++;
    for (let value = lo[open]; value <= hi[open] && found < limit; value++) {
      const nextLo = [...lo];
      const nextHi = [...hi];
      nextLo[open] = nextHi[open] = value;
      search(nextLo, nextHi);
    }
  };

  const settle = (lo: number[], hi: number[]): boolean => {
    for (let changed = true; changed; ) {
      changed = false;
      for (let l = 0; l < links.length; l++) {
        if (lo[l] > 0) {
          for (const other of crossing[l]) {
            if (lo[other] > 0) return false;
            if (hi[other] > 0) {
              hi[other] = 0;
              changed = true;
            }
          }
        }
      }
      for (let i = 0; i < islands.length; i++) {
        const need = islands[i].need;
        let low = 0;
        let high = 0;
        for (const l of touching[i]) {
          low += lo[l];
          high += hi[l];
        }
        if (low > need || high < need) return false;
        for (const l of touching[i]) {
          const atLeast = need - (high - hi[l]);
          const atMost = need - (low - lo[l]);
          if (atLeast > lo[l]) {
            lo[l] = atLeast;
            changed = true;
          }
          if (atMost < hi[l]) {
            hi[l] = atMost;
            changed = true;
          }
          if (lo[l] > hi[l]) return false;
        }
      }
    }
    // Whatever is still possible must be able to join everything.
    return joined(lo, (l) => hi[l] > 0);
  };

  const joined = (_lo: number[], open: (l: number) => boolean): boolean => {
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const i = queue.pop()!;
      for (const l of touching[i]) {
        if (!open(l)) continue;
        const j = links[l].a === i ? links[l].b : links[l].a;
        if (!seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
    }
    return seen.size === islands.length;
  };

  search(links.map(() => 0), links.map(() => 2));
  return { answers: steps > 200000 ? limit : found, guesses };
}

// -----------------------------------------------
// GENERATOR
// -----------------------------------------------

type Cell = null | { island: number } | 'h' | 'v';

/** One random archipelago with a known answer, or null when the islands did not fit. */
function drawArchipelago(tier: IslandsTier, random: () => number): IslandsLevel | null {
  const { size } = tier;
  const pick = (n: number) => Math.floor(random() * n);
  const grid: Cell[][] = Array.from({ length: size }, () => Array<Cell>(size).fill(null));
  const islands: Island[] = [];
  const answer = new Map<string, number>();
  const isIsland = (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size && typeof grid[r][c] === 'object' && grid[r][c] !== null;
  const add = (r: number, c: number) => {
    grid[r][c] = { island: islands.length };
    islands.push({ r, c, need: 0 });
    return islands.length - 1;
  };
  const bridges = () => (random() < 0.5 ? 1 : 2);

  add(pick(size), pick(size));
  for (let tries = 0; islands.length < tier.islands && tries < tier.islands * 80; tries++) {
    const from = pick(islands.length);
    const [dr, dc] = DIRS[pick(4)];
    const length = 2 + pick(Math.max(2, Math.floor(size / 2)));
    const { r, c } = islands[from];
    const path: [number, number][] = [];
    let free = true;
    for (let k = 1; k < length && free; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size || grid[rr][cc] !== null) free = false;
      else path.push([rr, cc]);
    }
    const er = r + dr * length;
    const ec = c + dc * length;
    if (!free || er < 0 || ec < 0 || er >= size || ec >= size || grid[er][ec] !== null) continue;
    if (DIRS.some(([a, b]) => isIsland(er + a, ec + b))) continue;
    const to = add(er, ec);
    for (const [rr, cc] of path) grid[rr][cc] = dr ? 'v' : 'h';
    answer.set(linkKey(from, to), bridges());
  }
  if (islands.length < tier.islands) return null;

  // A few more bridges between islands that already see each other: loops make it less obvious.
  for (let i = 0; i < islands.length; i++) {
    for (const [dr, dc] of [[0, 1], [1, 0]] as const) {
      let r = islands[i].r + dr;
      let c = islands[i].c + dc;
      const path: [number, number][] = [];
      let hit = -1;
      while (r < size && c < size) {
        const cell = grid[r][c];
        if (cell !== null) {
          hit = typeof cell === 'object' ? cell.island : -1;
          break;
        }
        path.push([r, c]);
        r += dr;
        c += dc;
      }
      if (hit >= 0 && path.length > 0 && !answer.has(linkKey(i, hit)) && random() < 0.4) {
        answer.set(linkKey(i, hit), bridges());
        for (const [rr, cc] of path) grid[rr][cc] = dr ? 'v' : 'h';
      }
    }
  }

  const list: [number, number, number][] = [];
  answer.forEach((n, key) => {
    const [a, b] = key.split('-').map(Number);
    islands[a].need += n;
    islands[b].need += n;
    list.push([a, b, n]);
  });
  return { size, islands, answer: list };
}

/** A grid with a single answer; the harder tiers keep the one that makes the solver guess most. */
export function generateIslands(tier: IslandsTier, seed: number): IslandsLevel {
  const random = mulberry32(seed);
  let fallback: IslandsLevel | null = null;
  let best: IslandsLevel | null = null;
  let bestGuesses = -1;
  let kept = 0;
  for (let attempt = 0; attempt < 400 && kept < tier.candidates; attempt++) {
    const level = drawArchipelago(tier, random);
    if (!level) continue;
    fallback ??= level;
    const { answers, guesses } = solveIslands(level);
    if (answers !== 1) continue;
    kept++;
    if (guesses > bestGuesses) {
      best = level;
      bestGuesses = guesses;
    }
  }
  // Never seen in the measures; the game still works, another answer is accepted.
  return best ?? fallback!;
}

export function isIslandsLevel(value: unknown): value is IslandsLevel {
  if (typeof value !== 'object' || value === null) return false;
  const level = value as Record<string, unknown>;
  return (
    Number.isInteger(level.size) &&
    Array.isArray(level.islands) &&
    level.islands.every((island) => typeof island === 'object' && island !== null && Number.isInteger((island as Island).r) && Number.isInteger((island as Island).c) && Number.isInteger((island as Island).need)) &&
    Array.isArray(level.answer) &&
    level.answer.every((entry) => Array.isArray(entry) && entry.length === 3 && entry.every(Number.isInteger))
  );
}
