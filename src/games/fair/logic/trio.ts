import { shuffled } from '../../../random';
import { SYMBOLS, TRIO, type SymbolId, type TrioPrize } from '../config';

// -----------------------------------------------
// THE TRIO TICKET: three identical symbols win their prize
// -----------------------------------------------
// The outcome is drawn whole when the ticket is obtained: its nine symbols and its payout. Only their places are
// left open: each cell takes its symbol the first time the scraper touches it (placeSymbol), and a winning ticket
// keeps its third winning symbol for the last cell, so the win always shows on the last scratch.

export interface TrioDraw {
  kind: 'trio';
  /** The nine symbols of the ticket, in no particular order. */
  symbols: SymbolId[];
  /** The symbol found three times; null on a losing ticket. */
  winner: SymbolId | null;
  payout: number;
  /** Its last cell is announced as decisive: always for a win, sometimes for a loss (TRIO.teaseChance). */
  teases: boolean;
}

/** `times` multiplies the prize (Gains upgrade, golden ticket). */
export function drawTrio(random: () => number, winChance: number, times: number): TrioDraw {
  const cellCount = TRIO.cols * TRIO.rows;
  if (random() < winChance) {
    const prize = pickPrize(random);
    const others = SYMBOLS.filter((symbol) => symbol !== prize.symbol);
    // Two of each other symbol at most: no second trio, but pairs that tease.
    const filling = shuffled([...others, ...others], random).slice(0, cellCount - 3);
    const symbols = [prize.symbol, prize.symbol, prize.symbol, ...filling];
    return { kind: 'trio', symbols, winner: prize.symbol, payout: Math.round(prize.pays * times), teases: true };
  }
  // Nine out of two of each symbol: never three alike, always at least three pairs.
  const symbols = shuffled([...SYMBOLS, ...SYMBOLS], random).slice(0, cellCount);
  return { kind: 'trio', symbols, winner: null, payout: 0, teases: random() < TRIO.teaseChance };
}

/** What three of a symbol pay on this ticket, for its paytable. */
export function trioPrize(symbol: SymbolId, times: number): number {
  const prize = TRIO.prizes.find((p) => p.symbol === symbol);
  return prize ? Math.round(prize.pays * times) : 0;
}

/**
 * The symbol of the cell touched now. `placed` holds the symbols already given to the other cells (null for
 * the cells not touched yet, this one included).
 */
export function placeSymbol(draw: TrioDraw, placed: (SymbolId | null)[], random: () => number): SymbolId {
  const left = [...draw.symbols];
  for (const symbol of placed) {
    if (symbol !== null) left.splice(left.indexOf(symbol), 1);
  }
  const cellsLeft = placed.filter((symbol) => symbol === null).length;
  const isLastCell = cellsLeft === 1;
  if (draw.winner !== null && !isLastCell) {
    left.splice(left.indexOf(draw.winner), 1);
  }
  return left[Math.floor(random() * left.length)];
}

/** True when the ticket teases and the symbols placed already hold a pair: the last cell is announced. */
export function lastCellDecides(draw: TrioDraw, placed: (SymbolId | null)[]): boolean {
  if (!draw.teases) return false;
  const seen = new Set<SymbolId>();
  for (const symbol of placed) {
    if (symbol === null) continue;
    if (seen.has(symbol)) return true;
    seen.add(symbol);
  }
  return false;
}

function pickPrize(random: () => number): TrioPrize {
  let total = 0;
  for (const prize of TRIO.prizes) total += prize.weight;
  let roll = random() * total;
  for (const prize of TRIO.prizes) {
    roll -= prize.weight;
    if (roll < 0) return prize;
  }
  return TRIO.prizes[TRIO.prizes.length - 1];
}
