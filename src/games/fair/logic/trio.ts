import { shuffled } from '../../../random';
import { SYMBOLS, TRIO, type SymbolId, type TrioPrize } from '../config';

// -----------------------------------------------
// THE TRIO TICKET: three identical symbols win their prize
// -----------------------------------------------
// The outcome is drawn whole when the ticket is obtained: its nine cells (symbols, maybe a pickpocket) and its
// payout. Only their places are left open: each cell takes its content the first time the scraper touches it
// (placeSymbol), and a winning ticket keeps its third winning symbol for the last cell, so the win always shows on
// the last scratch.

/** A cell of the trio: a symbol, or the pickpocket. */
export type TrioCell = SymbolId | 'trap';

export interface TrioDraw {
  kind: 'trio';
  /** The nine cells of the ticket, in no particular order. */
  symbols: TrioCell[];
  /** The symbol found three times; null on a losing ticket. */
  winner: SymbolId | null;
  payout: number;
  /** Its last cell is announced as decisive: for a big prize, and sometimes for a loss (TRIO.teaseChance). */
  teases: boolean;
}

/** `times` multiplies the prize (Gains upgrade, golden ticket); `traps`: whether a pickpocket may hide in it. */
export function drawTrio(random: () => number, winChance: number, times: number, traps: boolean): TrioDraw {
  const cellCount = TRIO.cols * TRIO.rows;
  const trapped = traps && random() < TRIO.trapChance;
  const free = trapped ? cellCount - 1 : cellCount;
  const trap: TrioCell[] = trapped ? ['trap'] : [];
  if (random() < winChance) {
    const prize = pickPrize(random);
    const others = SYMBOLS.filter((symbol) => symbol !== prize.symbol);
    // Two of each other symbol at most: no second trio, but pairs that tease.
    const filling = shuffled([...others, ...others], random).slice(0, free - 3);
    const symbols: TrioCell[] = [prize.symbol, prize.symbol, prize.symbol, ...filling, ...trap];
    return { kind: 'trio', symbols, winner: prize.symbol, payout: Math.round(prize.pays * times), teases: prize.pays >= TRIO.teaseFromPays };
  }
  // Out of two of each symbol: never three alike.
  const symbols: TrioCell[] = [...shuffled([...SYMBOLS, ...SYMBOLS], random).slice(0, free), ...trap];
  return { kind: 'trio', symbols, winner: null, payout: 0, teases: random() < TRIO.teaseChance };
}

/** What three of a symbol pay on this ticket, for its paytable. */
export function trioPrize(symbol: SymbolId, times: number): number {
  const prize = TRIO.prizes.find((p) => p.symbol === symbol);
  return prize ? Math.round(prize.pays * times) : 0;
}

/**
 * The content of the cell touched now. `placed` holds what the other cells already took (null for the cells not
 * touched yet, this one included).
 */
export function placeSymbol(draw: TrioDraw, placed: (TrioCell | null)[], random: () => number): TrioCell {
  const left = [...draw.symbols];
  for (const cell of placed) {
    if (cell !== null) left.splice(left.indexOf(cell), 1);
  }
  const cellsLeft = placed.filter((cell) => cell === null).length;
  const isLastCell = cellsLeft === 1;
  if (draw.winner !== null && !isLastCell) {
    left.splice(left.indexOf(draw.winner), 1);
  }
  return left[Math.floor(random() * left.length)];
}

/** True when the ticket teases and the symbols placed already hold a pair: the last cell is announced. */
export function lastCellDecides(draw: TrioDraw, placed: (TrioCell | null)[]): boolean {
  if (!draw.teases) return false;
  return countPlaced(placed).some((count) => count >= 2);
}

/**
 * True when what shows can no longer make a trio: no symbol can reach three with the cells left. The player sees
 * it as well as the game does: nothing hidden is used.
 */
export function trioCannotWin(placed: (TrioCell | null)[]): boolean {
  const cellsLeft = placed.filter((cell) => cell === null).length;
  if (cellsLeft >= 3) return false;
  return countPlaced(placed).every((count) => count + cellsLeft < 3);
}

/** How many of each symbol show (the pickpocket left out), in the order of SYMBOLS. */
function countPlaced(placed: (TrioCell | null)[]): number[] {
  return SYMBOLS.map((symbol) => placed.filter((cell) => cell === symbol).length);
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
