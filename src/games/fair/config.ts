// -----------------------------------------------
// ALL THE GAME'S NUMBERS
// -----------------------------------------------
// Step 1 (scratching only): the trio ticket and the feel of the scraper. Every later value joins this file.

export const CURRENCY = 'confettis';

export const SYMBOLS = ['balloon', 'lollipop', 'lantern', 'tent', 'crown', 'star'] as const;
export type SymbolId = (typeof SYMBOLS)[number];

export const SCRATCH = {
  /** Share of a cell to scratch before the rest of its foil falls away by itself. */
  revealShare: 0.6,
  /** Radius of the scraper, in CSS pixels. */
  brushRadius: 20,
  /** Frames the foil of an opened cell takes to fade; the decisive last cell takes longer, for the suspense. */
  fadeFrames: 8,
  decisiveFadeFrames: 42,
};

export interface TrioPrize {
  symbol: SymbolId;
  /** What three of this symbol pay. */
  pays: number;
  /** How often this symbol is the winning one, among the winning tickets. */
  weight: number;
}

export const TRIO = {
  cols: 3,
  rows: 3,
  /** Share of the tickets that win. */
  winChance: 0.32,
  /**
   * Share of the losing tickets whose last cell is announced as decisive too (heartbeat, halo). Every winning
   * ticket is announced: announcing every loser as well would make the heartbeat mean nothing.
   */
  teaseChance: 0.35,
  prizes: [
    { symbol: 'balloon', pays: 5, weight: 40 },
    { symbol: 'lollipop', pays: 10, weight: 25 },
    { symbol: 'lantern', pays: 20, weight: 15 },
    { symbol: 'tent', pays: 50, weight: 10 },
    { symbol: 'crown', pays: 100, weight: 7 },
    { symbol: 'star', pays: 500, weight: 3 },
  ] as TrioPrize[],
  /** From this payout on, the win gets the big staging. */
  bigWin: 100,
  /** From this payout on, the win gets more than a small burst. */
  goodWin: 20,
};
