// -----------------------------------------------
// FAIR CHECK: the rules, the robot, the save
// -----------------------------------------------
// node tools/fair-check.mjs
// Exits with code 1 when a rule is broken. The pace of a season is the simulator's job (tools/fair-sim.mjs).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mulberry32, shuffled } from '../src/random';
import { STANDS, STAND_IDS, SYMBOLS, TRAIN, TRIO, UPGRADES, type SymbolId } from '../src/games/fair/config';
import { drawTrio, lastCellDecides, placeSymbol, trioCannotWin, type TrioCell } from '../src/games/fair/logic/trio';
import { hasTrap, returnRate, ticketAverage, trainState, trapTheft, type Ticket } from '../src/games/fair/logic/tickets';
import {
  buyRobot, buyTalent, buyTicket, newFair, openStand, payCurrent, robotSecondsPerTicket, robotWork, springTrap, sweepPile, throwCurrent,
} from '../src/games/fair/logic/state';
import { readFair } from '../src/games/fair/save';

const failures: string[] = [];
const fail = (text: string): void => {
  if (failures.length < 30) failures.push(text);
};

// -----------------------------------------------
// THE TRIO
// -----------------------------------------------

function countOf(cells: (TrioCell | null)[]): Map<SymbolId, number> {
  const counts = new Map<SymbolId, number>();
  for (const cell of cells) {
    if (cell !== null && cell !== 'trap') counts.set(cell, (counts.get(cell) ?? 0) + 1);
  }
  return counts;
}

{
  const random = mulberry32(12345);
  const tickets = 100_000;
  let announced = 0;
  let traps = 0;
  let doomedSeen = 0;
  for (let n = 0; n < tickets; n++) {
    const draw = drawTrio(random, TRIO.winChance, 1, true);
    if (draw.symbols.length !== 9) fail(`trio ${n}: ${draw.symbols.length} cells`);
    if (draw.symbols.includes('trap')) traps++;
    const counts = countOf(draw.symbols);
    const trios = [...counts].filter(([, c]) => c >= 3);
    if (draw.winner === null && (trios.length > 0 || draw.payout !== 0)) fail(`trio ${n}: losing ticket with a trio or a payout`);
    if (draw.winner !== null && (trios.length !== 1 || counts.get(draw.winner) !== 3)) fail(`trio ${n}: winning ticket without exactly one trio`);
    const placed: (TrioCell | null)[] = new Array(9).fill(null);
    let teased = false;
    for (const cell of shuffled([...Array(9).keys()], random)) {
      placed[cell] = placeSymbol(draw, placed, random);
      const left = placed.filter((s) => s === null).length;
      if (left === 1 && lastCellDecides(draw, placed)) teased = true;
      if (draw.winner !== null && left > 0 && countOf(placed).get(draw.winner) === 3) fail(`trio ${n}: trio before the last cell`);
      // "Can no longer win" must never be said of a ticket that wins.
      if (trioCannotWin(placed) && draw.winner !== null) fail(`trio ${n}: a winning ticket shown as lost`);
      if (trioCannotWin(placed) && left > 0) doomedSeen++;
    }
    for (const symbol of SYMBOLS) {
      if ((countOf(placed).get(symbol) ?? 0) !== (counts.get(symbol) ?? 0)) fail(`trio ${n}: placed cells differ from the ticket`);
    }
    const bigPrize = draw.winner !== null && (TRIO.prizes.find((p) => p.symbol === draw.winner)?.pays ?? 0) >= TRIO.teaseFromPays;
    if (bigPrize && !teased) fail(`trio ${n}: the last cell of a big prize was not announced`);
    if (teased) announced++;
  }
  const pct = (part: number) => `${((part / tickets) * 100).toFixed(1)} %`;
  console.log(`Trio: pickpocket in ${pct(traps)} of the tickets, last cell announced on ${pct(announced)}, shown lost before the end ${doomedSeen} times`);
}

// -----------------------------------------------
// EVERY TICKET EARNS ON AVERAGE, AND MOST PAY SOMETHING
// -----------------------------------------------

console.log('\nFor 100 spent: careful player (throws pickpockets) / robot without the lynx eye, and share of tickets paying something:');
for (const stand of STAND_IDS) {
  const parts: string[] = [];
  for (let luck = 0; luck <= UPGRADES.luck.maxLevel; luck += 4) {
    const careful = returnRate(stand, luck, true);
    const robot = returnRate(stand, luck, false);
    parts.push(`chance ${luck} : ${Math.round(careful * 100)} / ${Math.round(robot * 100)}, ${Math.round(ticketAverage(stand, luck).paying * 100)} % payants`);
    if (careful <= 1) fail(`${stand} at luck ${luck}: the careful player gets ${Math.round(careful * 100)} for 100`);
    if (robot <= 1) fail(`${stand} at luck ${luck}: the robot gets ${Math.round(robot * 100)} for 100`);
  }
  console.log(`  ${STANDS[stand].name.padEnd(28)} ${parts.join(' · ')}`);
}

{
  // The ghost train by hand: what each stopping point is worth, so the choice matters.
  const random = mulberry32(77);
  const draws = 50_000;
  const totals = new Array(TRAIN.gains.length + 1).fill(0);
  for (let n = 0; n < draws; n++) {
    const state = newFair(0);
    state.season.stands.push('mult', 'train');
    state.coins = 1000;
    buyTicket(state, 'train', random);
    const ticket = state.current as Ticket;
    if (ticket.draw.kind !== 'train') continue;
    for (let stop = 1; stop <= TRAIN.gains.length; stop++) totals[stop] += trainState(ticket.draw, ticket.opened.map((_, i) => i < stop)).pot;
  }
  const line = totals.slice(1).map((t, i) => `${i + 1}: ${Math.round((t / draws / STANDS.train.ticketPrice) * 100)}`);
  console.log(`  Ghost train by hand, stopping after n wagons: ${line.join('  ')}`);
}

// -----------------------------------------------
// PICKPOCKETS, THROWING AWAY, THE BROOM
// -----------------------------------------------

{
  const random = mulberry32(3);
  // A pickpocket never takes more than the purse holds, and ends the ticket.
  let found = false;
  for (let n = 0; n < 2000 && !found; n++) {
    const state = newFair(0);
    state.season.stands.push('mult');
    state.coins = 100;
    buyTicket(state, 'mult', random);
    const ticket = state.current as Ticket;
    if (!hasTrap(ticket.draw)) continue;
    found = true;
    state.coins = 7;
    const stolen = springTrap(state);
    if (stolen !== 7 || state.coins !== 0) fail(`a pickpocket took ${stolen} from a purse of 7`);
    const paid = payCurrent(state, random);
    if (!paid || paid.payout !== 0) fail('a robbed ticket must pay nothing');
  }
  if (!found) fail('no pickpocket ticket found in 2000 tickets of the wheel');
  // A thrown ticket pays nothing, steals nothing, and still fills the golden gauge.
  const state = newFair(0);
  buyTicket(state, 'trio', random);
  const coins = state.coins;
  throwCurrent(state);
  const paid = payCurrent(state, random);
  if (!paid || paid.payout !== 0 || state.coins !== coins || state.season.gauge <= 0) fail('a thrown ticket must pay nothing, take nothing, and fill the gauge');
  // The broom always pays, even with an empty purse.
  state.coins = 0;
  sweepPile(state);
  if (state.coins !== 1) fail('the broom must pay one confetti per pile');
}

// -----------------------------------------------
// THE ROBOT WORKS ONLY ON THE TIME IT IS GIVEN
// -----------------------------------------------

{
  const random = mulberry32(5);
  const state = newFair(0);
  state.coins = 10_000;
  buyRobot(state, 'trio', 0);
  const seconds = robotSecondsPerTicket(state) * 10;
  const work = robotWork(state, seconds, random);
  if (work.tickets.length !== 10) fail(`robot given the time of 10 tickets scratched ${work.tickets.length}`);
  if (robotWork(state, 0, random).tickets.length !== 0) fail('robot given no time must scratch nothing');
  // Without the price of a ticket it waits, and never makes the purse negative.
  state.coins = STANDS.trio.ticketPrice - 1;
  const broke = robotWork(state, seconds, random);
  if (broke.tickets.length !== 0 || !broke.waiting || state.coins < 0) fail('a robot without confettis must wait');
  // With the lynx eye, no pickpocket ever steals from the robot.
  const lynx = newFair(0);
  lynx.coins = 1_000_000;
  lynx.season.stands.push('mult');
  buyRobot(lynx, 'mult', 0);
  lynx.stars = 5;
  buyTalent(lynx, 'lynx', 0);
  const long = robotWork(lynx, robotSecondsPerTicket(lynx) * 3000, random);
  if (long.tickets.some((t) => t.stolen > 0)) fail('a pickpocket stole from a robot with the lynx eye');
  if (!long.tickets.some((t) => t.thrown)) fail('a robot with the lynx eye never threw a pickpocket ticket in 3000');
  console.log(`\nRobot: ${long.tickets.length} tickets in ${Math.round((robotSecondsPerTicket(lynx) * 3000) / 60)} min of play, ${long.golden.length} golden tickets from its gauge`);
  if (trapTheft('trio') !== STANDS.trio.ticketPrice * 2) fail('a pickpocket steals twice the ticket price');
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
  robotWork(state, 600, random);
  buyTicket(state, 'mult', random);
  const back = readFair(JSON.parse(JSON.stringify(state)));
  if (!back || !sameJson(back, state)) fail('a game read back from its JSON is not the same game');
  for (const broken of [null, 3, 'x', {}, { version: 99 }, { version: 2 }, { ...state, season: null }, { ...state, version: -1 }]) {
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
  // Frozen saves of every version: an update must always read them, without losing what the player had.
  const file = join(import.meta.dirname, 'fair-saves', 'v1.json');
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const state = readFair(raw);
  if (!state) fail('frozen save v1 cannot be read any more');
  else {
    // Version 1 to 2: the robot's 12 tickets not collected are paid, the night shift becomes the lynx eye.
    if (state.coins <= 1234) fail(`frozen save v1: the robot's stock was not paid (${state.coins} confettis)`);
    if (state.season.stands.length !== 2 || state.golden.length !== 1 || state.talents.join() !== 'lynx') fail('frozen save v1 lost something on the way');
    if (!state.season.robot || state.season.robot.progress !== 0) fail('frozen save v1: the robot must stay, starting a new ticket');
    if (!state.current || state.current.opened[0] !== true) fail('frozen save v1: the ticket under way was lost');
    console.log(`Save v1 read as v2: ${state.coins} confettis (1 234 + the robot's stock), talents ${state.talents.join()}`);
  }
}

if (failures.length > 0) {
  console.log(`\nFAILED:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nOK: every rule holds');
}
