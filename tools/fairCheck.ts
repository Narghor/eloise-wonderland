// -----------------------------------------------
// FAIR CHECK: the ticket rules on many random tickets
// -----------------------------------------------
// node tools/fair-check.mjs
// Exits with code 1 when a rule is broken.

import { mulberry32, shuffled } from '../src/random';
import { SYMBOLS, TRIO, type SymbolId } from '../src/games/fair/config';
import { drawTrio, lastCellDecides, placeSymbol } from '../src/games/fair/logic/trio';

const TICKETS = 200_000;
const random = mulberry32(12345);
const failures: string[] = [];
let wins = 0;
let paid = 0;
let decisiveLast = 0;

function countOf(symbols: (SymbolId | null)[]): Map<SymbolId, number> {
  const counts = new Map<SymbolId, number>();
  for (const symbol of symbols) {
    if (symbol !== null) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  }
  return counts;
}

for (let n = 0; n < TICKETS && failures.length < 10; n++) {
  const ticket = drawTrio(random);
  const cellCount = TRIO.cols * TRIO.rows;
  if (ticket.symbols.length !== cellCount) failures.push(`ticket ${n}: ${ticket.symbols.length} symbols`);
  const counts = countOf(ticket.symbols);
  const trios = [...counts].filter(([, count]) => count >= 3);
  if (ticket.winner === null) {
    if (trios.length > 0 || ticket.payout !== 0) failures.push(`ticket ${n}: losing ticket with a trio or a payout`);
  } else {
    wins++;
    paid += ticket.payout;
    const prize = TRIO.prizes.find((p) => p.symbol === ticket.winner);
    if (trios.length !== 1 || counts.get(ticket.winner) !== 3) failures.push(`ticket ${n}: winning ticket without exactly one trio`);
    if (prize?.pays !== ticket.payout) failures.push(`ticket ${n}: payout ${ticket.payout} for ${ticket.winner}`);
  }

  // The player touches the cells in any order: the cells end up holding the ticket's symbols, the trio
  // completes on the last cell, and that cell is always announced as decisive on a winning ticket.
  const placed: (SymbolId | null)[] = new Array(cellCount).fill(null);
  const order = shuffled([...Array(cellCount).keys()], random);
  let announced = false;
  for (const cell of order) {
    placed[cell] = placeSymbol(ticket, placed, random);
    const left = placed.filter((symbol) => symbol === null).length;
    if (left === 1 && lastCellDecides(ticket, placed)) announced = true;
    if (ticket.winner !== null && left > 0 && countOf(placed).get(ticket.winner) === 3) failures.push(`ticket ${n}: trio before the last cell`);
  }
  const finalCounts = countOf(placed);
  for (const symbol of SYMBOLS) {
    if ((finalCounts.get(symbol) ?? 0) !== (counts.get(symbol) ?? 0)) failures.push(`ticket ${n}: placed symbols differ from the ticket`);
  }
  if (ticket.winner !== null && !announced) failures.push(`ticket ${n}: winning last cell not announced`);
  if (announced) decisiveLast++;
}

const pct = (part: number) => `${((part / TICKETS) * 100).toFixed(1)} %`;
console.log(`${TICKETS} tickets: ${pct(wins)} win (target ${(TRIO.winChance * 100).toFixed(0)} %), average payout ${(paid / TICKETS).toFixed(2)} per ticket`);
console.log(`last cell announced as decisive on ${pct(decisiveLast)} of the tickets`);
if (failures.length > 0) {
  console.log(`FAILED:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('OK: every rule holds');
}
