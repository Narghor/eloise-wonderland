// -----------------------------------------------
// FAIR CHECK: the rules, the save and a first measure of the season's pace
// -----------------------------------------------
// node tools/fair-check.mjs
// Exits with code 1 when a rule is broken. The pace at the end is a rough greedy player (the real simulator, with
// its three profiles, comes at step 3).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mulberry32, shuffled } from '../src/random';
import { GOLDEN, ROBOT, STANDS, STAND_IDS, SYMBOLS, TRAIN, TRIO, UPGRADES, type StandId, type SymbolId } from '../src/games/fair/config';
import { drawTrio, lastCellDecides, placeSymbol } from '../src/games/fair/logic/trio';
import { returnRate, trainState, type Ticket } from '../src/games/fair/logic/tickets';
import {
  advance, buyRobot, buyTicket, buyUpgrade, canEndSeason, cashTrain, collectRobot, endSeason, newFair, nextStand, nextUpgradePrice,
  openStand, payCurrent, robotCapacity, scraperRadius, startGolden, starsFor, takeFreeTicket, type FairState,
} from '../src/games/fair/logic/state';
import { readFair } from '../src/games/fair/save';

const failures: string[] = [];
const fail = (text: string): void => {
  if (failures.length < 30) failures.push(text);
};
const HOUR = 3_600_000;

// -----------------------------------------------
// THE TRIO
// -----------------------------------------------

function countOf(symbols: (SymbolId | null)[]): Map<SymbolId, number> {
  const counts = new Map<SymbolId, number>();
  for (const symbol of symbols) {
    if (symbol !== null) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  }
  return counts;
}

{
  const random = mulberry32(12345);
  const tickets = 100_000;
  let announced = 0;
  for (let n = 0; n < tickets; n++) {
    const draw = drawTrio(random, TRIO.winChance, 1);
    const counts = countOf(draw.symbols);
    const trios = [...counts].filter(([, c]) => c >= 3);
    if (draw.winner === null && (trios.length > 0 || draw.payout !== 0)) fail(`trio ${n}: losing ticket with a trio or a payout`);
    if (draw.winner !== null && (trios.length !== 1 || counts.get(draw.winner) !== 3)) fail(`trio ${n}: winning ticket without exactly one trio`);
    const placed: (SymbolId | null)[] = new Array(9).fill(null);
    let teased = false;
    for (const cell of shuffled([...Array(9).keys()], random)) {
      placed[cell] = placeSymbol(draw, placed, random);
      const left = placed.filter((s) => s === null).length;
      if (left === 1 && lastCellDecides(draw, placed)) teased = true;
      if (draw.winner !== null && left > 0 && countOf(placed).get(draw.winner) === 3) fail(`trio ${n}: trio before the last cell`);
    }
    for (const symbol of SYMBOLS) {
      if ((countOf(placed).get(symbol) ?? 0) !== (counts.get(symbol) ?? 0)) fail(`trio ${n}: placed symbols differ from the ticket`);
    }
    if (draw.winner !== null && !teased) fail(`trio ${n}: winning last cell not announced`);
    if (teased) announced++;
  }
  console.log(`Trio: last cell announced on ${((announced / tickets) * 100).toFixed(1)} % of the tickets`);
}

// -----------------------------------------------
// EVERY TICKET EARNS ON AVERAGE
// -----------------------------------------------

console.log('\nReturn for 100 spent, by Chance level (robot play for the ghost train):');
for (const stand of STAND_IDS) {
  const rates: string[] = [];
  for (let luck = 0; luck <= UPGRADES.luck.maxLevel; luck += 2) {
    const rate = returnRate(stand, luck);
    rates.push(`${luck}: ${Math.round(rate * 100)}`);
    if (rate <= 1) fail(`${stand} at luck ${luck} returns ${Math.round(rate * 100)} for 100`);
  }
  console.log(`  ${STANDS[stand].name.padEnd(28)} ${rates.join('  ')}`);
}

{
  // The ghost train by hand: what each stopping point is worth, so the choice matters.
  const random = mulberry32(77);
  const draws = 50_000;
  const totals = new Array(TRAIN.gains.length + 1).fill(0);
  for (let n = 0; n < draws; n++) {
    const state = newFair(0);
    state.coins = 1000;
    buyTicket(state, 'trio', random);
    state.current = null;
    state.coins = 1000;
    state.season.stands.push('mult', 'train');
    buyTicket(state, 'train', random);
    const ticket = state.current as unknown as Ticket;
    for (let stop = 1; stop <= TRAIN.gains.length; stop++) {
      const opened = ticket.opened.map((_, i) => i < stop);
      const after = trainState(ticket.draw.kind === 'train' ? ticket.draw : { kind: 'train', wagons: [], secondChance: false }, opened);
      totals[stop] += after.pot;
    }
  }
  const line = totals.slice(1).map((t, i) => `${i + 1}: ${Math.round(((t / draws) / STANDS.train.ticketPrice) * 100)}`);
  console.log(`  Ghost train by hand, stopping after n wagons: ${line.join('  ')}`);
}

// -----------------------------------------------
// TIME: offline work, negative gaps, golden tickets
// -----------------------------------------------

{
  const random = mulberry32(5);
  const state = newFair(0);
  state.coins = 1000;
  buyRobot(state, 'trio', 0);
  advance(state, 24 * HOUR, random);
  const capacity = robotCapacity(state);
  if (Math.abs((state.season.robot?.stock ?? 0) - capacity) > 1e-9) fail(`a day away: stock ${state.season.robot?.stock} instead of the capacity ${capacity}`);
  const golden = state.golden.length;
  const expected = capacity / ROBOT.ticketsPerGolden;
  if (golden !== Math.floor(expected)) fail(`a day away: ${golden} golden tickets instead of ${Math.floor(expected)}`);
  if (golden < 1 || golden > 3) fail(`a full 2 h stock gives ${golden} golden tickets, not 1 to 3`);
  const stock = state.season.robot?.stock ?? 0;
  advance(state, 10 * HOUR, random);
  if ((state.season.robot?.stock ?? 0) !== stock || state.lastTick !== 10 * HOUR) fail('a clock gone back must count as no time and move the last tick');
  collectRobot(state, random);
  for (let h = 1; h < 200; h++) advance(state, 10 * HOUR + h * HOUR, random);
  if (state.golden.length > GOLDEN.trayMax) fail(`golden tray holds ${state.golden.length}, more than ${GOLDEN.trayMax}`);
  console.log(`\nRobot: a full stock of ${capacity} tickets gives ${golden} golden tickets`);
}

// -----------------------------------------------
// THE SAVE
// -----------------------------------------------

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

{
  const random = mulberry32(9);
  const state = newFair(1_000);
  state.coins = 5000;
  buyRobot(state, 'trio', 1_000);
  openStand(state, 'mult', 2_000);
  buyUpgrade(state, 'gains');
  advance(state, 6 * HOUR, random);
  buyTicket(state, 'mult', random);
  const back = readFair(JSON.parse(JSON.stringify(state)));
  if (!back || !sameJson(back, state)) fail('a game read back from its JSON is not the same game');
  for (const broken of [null, 3, 'x', {}, { version: 99 }, { version: 1 }, { ...state, season: null }, { ...state, version: -1 }]) {
    let read: unknown = 'thrown';
    try {
      read = readFair(broken);
    } catch {
      // Reported below.
    }
    if (read !== null) fail(`a broken save was not refused: ${JSON.stringify(broken).slice(0, 40)}`);
  }
  const damaged = JSON.parse(JSON.stringify(state));
  damaged.golden = [{ id: 1, stand: 'nowhere' }, damaged.current, 'junk'];
  damaged.current.draw.lots = 'junk';
  damaged.talents = ['spark', 'spark', 'unknown'];
  const repaired = readFair(damaged);
  if (!repaired || repaired.current !== null || repaired.golden.length !== 0 || repaired.talents.join() !== 'spark') fail('damaged parts of a save are not dropped cleanly');
}

{
  // Frozen saves of every version: an update must always read them.
  for (const version of [1]) {
    const file = join(import.meta.dirname, 'fair-saves', `v${version}.json`);
    const state = readFair(JSON.parse(readFileSync(file, 'utf8')));
    if (!state) fail(`frozen save v${version} cannot be read any more`);
    else if (state.coins !== 1234 || state.season.stands.length !== 2 || state.golden.length !== 1 || state.talents.length !== 1) fail(`frozen save v${version} lost something on the way`);
  }
}

// -----------------------------------------------
// ROUGH PACE: a greedy player, 10 visits a day of 2 min 30
// -----------------------------------------------

/** Seconds to scratch a ticket by hand: a fixed part and a part per cell that shrinks with a wider scraper. */
function scratchSeconds(state: FairState, ticket: Ticket): number {
  const cells = ticket.stand === 'train' ? 5 : ticket.opened.length;
  return 2 + cells * 2.5 * (9 / scraperRadius(state));
}

function playCurrent(state: FairState): number {
  const ticket = state.current;
  if (!ticket) return 0;
  const seconds = scratchSeconds(state, ticket);
  if (ticket.draw.kind === 'train') {
    for (let i = 0; i < ticket.opened.length; i++) {
      ticket.opened[i] = true;
      ticket.openedCount++;
      const s = trainState(ticket.draw, ticket.opened);
      if (s.caught || s.arrived) break;
      if (s.passed >= 5) {
        cashTrain(state);
        break;
      }
    }
  } else {
    ticket.opened.fill(true);
    ticket.openedCount = ticket.opened.length;
  }
  payCurrent(state);
  return seconds;
}

/** One visit of at most 2 min 30; returns the seconds actually played (less when nothing is left to do). */
function visit(state: FairState, time: number, random: () => number): number {
  advance(state, time, random);
  collectRobot(state, random);
  let seconds = 150;
  while (state.golden.length > 0 && seconds > 0) {
    startGolden(state, state.golden[0].id);
    seconds -= playCurrent(state);
  }
  const shop = (): boolean => {
    if (!state.season.robot && buyRobot(state, 'trio', time)) return true;
    const next = nextStand(state);
    if (next && openStand(state, next, time)) {
      if (state.season.robot) state.season.robot.stand = next;
      return true;
    }
    for (const id of ['gains', 'robots', 'luck', 'scraper'] as const) {
      const price = nextUpgradePrice(state, id);
      // Keeps the next stand's price in reserve once it is close.
      const reserve = next ? STANDS[next].openPrice * 0.5 : 0;
      if (price !== null && state.coins - price >= reserve && buyUpgrade(state, id)) return true;
    }
    return false;
  };
  while (shop()) {
    // Buys while it can.
  }
  while (seconds > 0) {
    let stand: StandId | null = null;
    for (const s of state.season.stands) {
      if (state.coins >= STANDS[s].ticketPrice * 3 && (!stand || STANDS[s].ticketPrice > STANDS[stand].ticketPrice)) stand = s;
    }
    if (!stand) stand = state.coins >= STANDS.trio.ticketPrice ? 'trio' : null;
    const bought = stand ? buyTicket(state, stand, random) : takeFreeTicket(state, random);
    if (!bought) break;
    seconds -= playCurrent(state);
    while (shop()) {
      // Buys while it can.
    }
  }
  // Collecting and shopping take a little time too, about 20 s a visit.
  return 20 + 150 - Math.max(0, seconds);
}

/** "1 h 05 de jeu, 9 h 30 après le début". */
function when(playSeconds: number, time: number): string {
  const play = Math.round(playSeconds / 60);
  const real = time / HOUR - 8;
  return `${play} min de jeu, ${real.toFixed(1).replace('.0', '')} h après la 1re visite`;
}

{
  console.log('\nRough pace of a season, in play time and in real time (greedy player, 10 visits a day from 8 h to 21 h 30, 2 min 30 each):');
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const random = mulberry32(seed);
    const state = newFair(0);
    const milestones: string[] = [];
    let robotAt = -1;
    const stands = new Set<string>(['trio']);
    let playSeconds = 0;
    for (let day = 0; day < 4 && milestones.length < 6; day++) {
      for (let v = 0; v < 10; v++) {
        const time = day * 24 * HOUR + 8 * HOUR + v * 1.5 * HOUR;
        playSeconds += visit(state, time, random);
        const label = when(playSeconds, time);
        if (robotAt < 0 && state.season.robot) {
          robotAt = time;
          milestones.push(`robot ${label}`);
        }
        for (const s of state.season.stands) {
          if (!stands.has(s)) {
            stands.add(s);
            milestones.push(`${s} ${label}`);
          }
        }
        if (canEndSeason(state)) {
          milestones.push(`fin possible ${label} (${starsFor(state.season.spent)} étoiles)`);
          endSeason(state, time);
          break;
        }
      }
      if (state.season.number > 1) break;
    }
    console.log(`  graine ${seed} :\n    ${milestones.join('\n    ')}`);
  }
}

if (failures.length > 0) {
  console.log(`\nFAILED:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nOK: every rule holds');
}
