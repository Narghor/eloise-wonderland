import type { Difficulty } from '../../difficulty';
import { mulberry32 } from '../../random';
import { trickyMeadow, type TrickyTier } from './duckSlide';

// -----------------------------------------------
// LES CANETONS PRESSÉS: LEVELS
// -----------------------------------------------
// A meadow of cells, full of duck families walking in single file: the mother first, her ducklings
// behind her along a bent line. A tapped family walks straight ahead (the way the mother faces),
// the ducklings in her steps: out to the pond if the way is clear, else up to the duck in front,
// where it stops. The rules of walking live in duckSlide.ts.

/** Up, right, down, left. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

export interface DuckLevel {
  cols: number;
  rows: number;
  /** Each family's cells (row-major index) at the start, the mother first, then her ducklings in file. */
  families: number[][];
}

export const DUCK_TIERS: Record<Difficulty, TrickyTier> = {
  0: { cols: 5, rows: 6, minLen: 2, maxLen: 3, fill: 0.85, choices: 8, target: 0.1, turns: 120 },
  1: { cols: 6, rows: 8, minLen: 2, maxLen: 4, fill: 0.85, choices: 8, target: 0.25, turns: 200 },
  2: { cols: 8, rows: 10, minLen: 2, maxLen: 5, fill: 0.88, choices: 8, target: 0.4, turns: 250 },
  3: { cols: 9, rows: 12, minLen: 2, maxLen: 6, fill: 0.9, choices: 8, target: 0.55, turns: 300 },
  // Expert is hardened against a player who thinks two walks ahead (see TrickyTier.deep): Eloise
  // farmed it for coins. That player now wins about 22 % of the meadows (72 % before), which ask
  // for about 10 walks instead of 6.
  4: { cols: 11, rows: 14, minLen: 2, maxLen: 7, fill: 0.92, choices: 8, target: 0.7, turns: 60, wise: true, deep: { tries: 6, turns: 200, minWalks: 10 } },
};

/** Bumped when the tiers change: a meadow made in advance with older ones is thrown away. */
export const DUCK_GEN = 2;

export function generateDucks(tier: TrickyTier, seed: number): DuckLevel {
  return { cols: tier.cols, rows: tier.rows, families: trickyMeadow(tier, mulberry32(seed)) };
}

/** The way the mother faces: from her first duckling to her. */
export function directionOf(family: readonly number[], cols: number): Dir {
  const head = family[0];
  const next = family[1];
  const dx = (head % cols) - (next % cols);
  const dy = Math.floor(head / cols) - Math.floor(next / cols);
  if (dy < 0) return 0;
  if (dx > 0) return 1;
  if (dy > 0) return 2;
  return 3;
}

function neighbours(cell: number, cols: number, rows: number): number[] {
  const col = cell % cols;
  const row = Math.floor(cell / cols);
  const out: number[] = [];
  for (let d = 0; d < 4; d++) {
    const c = col + DX[d];
    const r = row + DY[d];
    if (c >= 0 && r >= 0 && c < cols && r < rows) out.push(r * cols + c);
  }
  return out;
}

export function isDuckLevel(value: unknown): value is DuckLevel {
  if (typeof value !== 'object' || value === null) return false;
  const level = value as Record<string, unknown>;
  const { cols, rows, families } = level;
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || (cols as number) < 3 || (rows as number) < 3 || (cols as number) > 20 || (rows as number) > 24) return false;
  if (!Array.isArray(families) || families.length === 0) return false;
  const cells = (cols as number) * (rows as number);
  const seen = new Set<number>();
  for (const family of families) {
    if (!Array.isArray(family) || family.length < 2) return false;
    for (let i = 0; i < family.length; i++) {
      const cell = family[i];
      if (!Number.isInteger(cell) || cell < 0 || cell >= cells || seen.has(cell)) return false;
      seen.add(cell);
      if (i > 0 && !neighbours(cell, cols as number, rows as number).includes(family[i - 1])) return false;
    }
  }
  return true;
}
