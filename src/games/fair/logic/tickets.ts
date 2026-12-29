import { mulberry32 } from '../../../random';
import { GOLDEN, MULT, ROBOT, SPARK_ONE_IN, STANDS, TRAIN, TRIO, type StandId, type SymbolId } from '../config';
import { drawTrio, type TrioDraw } from './trio';

// -----------------------------------------------
// TICKETS: drawn whole when obtained, then only revealed
// -----------------------------------------------
// A ticket holds its full outcome from the moment it is bought or won, and is saved at once: reloading the page
// can never draw it again. Payouts are stored already multiplied (Gains upgrade, golden ticket), so a later upgrade
// never changes a ticket already in hand.

export interface MultDraw {
  kind: 'mult';
  /** The six lots, already multiplied by the ticket's `times`. */
  lots: number[];
  multiplier: number;
  payout: number;
}

/** A wagon of the ghost train: what it adds to the pot, or a ghost. */
export type Wagon = number | 'ghost';

export interface TrainDraw {
  kind: 'train';
  wagons: Wagon[];
  /** The second chance talent was owned when the ticket was drawn: the first ghost is chased away. */
  secondChance: boolean;
}

export type TicketDraw = TrioDraw | MultDraw | TrainDraw;

export interface Ticket {
  id: number;
  stand: StandId;
  golden: boolean;
  /** What the payouts were multiplied by when drawn (Gains upgrade, golden ticket), for the ticket's paytable. */
  times: number;
  draw: TicketDraw;
  /** Spark talent: the cell opened in this position (0 = the first one opened) sparkles and doubles the payout. */
  sparkAt: number | null;
  /** Trio: the symbol each cell took at its first touch. */
  placed: (SymbolId | null)[];
  /** Cells whose foil is gone, in the ticket's own cell order. */
  opened: boolean[];
  /** How many cells were opened, for the spark. */
  openedCount: number;
  /** Train: the player took the pot. */
  cashed: boolean;
}

/** What the season and the talents change in a draw. */
export interface DrawContext {
  luck: number;
  /** Payout multiplier of the Gains upgrade. */
  gainsTimes: number;
  spark: boolean;
  secondChance: boolean;
}

export function drawTicket(id: number, stand: StandId, golden: boolean, context: DrawContext, random: () => number): Ticket {
  const luck = context.luck + (golden ? GOLDEN.extraLuck : 0);
  const times = context.gainsTimes * (golden ? GOLDEN.payoutTimes : 1);
  const draw = drawFor(stand, luck, times, context.secondChance, random);
  const cells = cellCount(stand);
  const sparkAt = context.spark && random() < 1 / SPARK_ONE_IN ? Math.floor(random() * cells) : null;
  return {
    id,
    stand,
    golden,
    times,
    draw,
    sparkAt,
    placed: new Array(cells).fill(null),
    opened: new Array(cells).fill(false),
    openedCount: 0,
    cashed: false,
  };
}

function drawFor(stand: StandId, luck: number, times: number, secondChance: boolean, random: () => number): TicketDraw {
  if (stand === 'trio') return drawTrio(random, TRIO.winChance + TRIO.winChancePerLuck * luck, times);
  if (stand === 'mult') return drawMult(luck, times, random);
  return drawTrain(luck, times, secondChance, random);
}

export function cellCount(stand: StandId): number {
  if (stand === 'trio') return TRIO.cols * TRIO.rows;
  if (stand === 'mult') return MULT.lotCount + 1;
  return TRAIN.gains.length;
}

function drawMult(luck: number, times: number, random: () => number): MultDraw {
  const lots: number[] = [];
  let sum = 0;
  for (let i = 0; i < MULT.lotCount; i++) {
    const lot = Math.round(pickWeighted(MULT.lots, random).value * times);
    lots.push(lot);
    sum += lot;
  }
  const boosted = MULT.multipliers.map((m) => ({ value: m.value, weight: m.value > 1 ? m.weight * (1 + MULT.luckBoost * luck) : m.weight }));
  const multiplier = pickWeighted(boosted, random).value;
  return { kind: 'mult', lots, multiplier, payout: sum * multiplier };
}

function drawTrain(luck: number, times: number, secondChance: boolean, random: () => number): TrainDraw {
  const wagons: Wagon[] = [];
  for (let i = 0; i < TRAIN.gains.length; i++) {
    const ghostChance = TRAIN.ghostChance[i] * Math.max(0, 1 - TRAIN.luckCut * luck);
    wagons.push(random() < ghostChance ? 'ghost' : Math.round(TRAIN.gains[i] * times));
  }
  return { kind: 'train', wagons, secondChance };
}

// -----------------------------------------------
// THE GHOST TRAIN AS IT IS PLAYED
// -----------------------------------------------

export interface TrainState {
  /** Wagons opened so far, all at the front: they must be scratched in order. */
  passed: number;
  pot: number;
  /** A ghost took the pot. */
  caught: boolean;
  /** Index of the ghost chased away by the second chance, or -1. */
  chased: number;
  /** Every wagon is open (and no ghost took the pot). */
  arrived: boolean;
}

export function trainState(draw: TrainDraw, opened: boolean[]): TrainState {
  let passed = 0;
  let pot = 0;
  let caught = false;
  let chased = -1;
  while (passed < draw.wagons.length && opened[passed]) {
    const wagon = draw.wagons[passed];
    if (wagon === 'ghost') {
      if (draw.secondChance && chased < 0) chased = passed;
      else caught = true;
    } else {
      pot += wagon;
    }
    passed++;
    if (caught) break;
  }
  return { passed, pot: caught ? 0 : pot, caught, chased, arrived: !caught && passed === draw.wagons.length };
}

// -----------------------------------------------
// PAYOUT AND END OF A TICKET
// -----------------------------------------------

/** True once the ticket has nothing left to scratch or decide. */
export function isOver(ticket: Ticket): boolean {
  if (ticket.draw.kind === 'train') {
    const state = trainState(ticket.draw, ticket.opened);
    return ticket.cashed || state.caught || state.arrived;
  }
  return ticket.openedCount === ticket.opened.length;
}

/** True when the spark talent's cell was opened. */
export function sparkShown(ticket: Ticket): boolean {
  return ticket.sparkAt !== null && ticket.openedCount > ticket.sparkAt;
}

/** What the ticket pays once over, the spark included (the hot streak is the season's, added when paid). */
export function ticketPayout(ticket: Ticket): number {
  const draw = ticket.draw;
  const base = draw.kind === 'train' ? trainState(draw, ticket.opened).pot : draw.payout;
  return sparkShown(ticket) ? base * 2 : base;
}

// -----------------------------------------------
// WHAT A TICKET IS WORTH ON AVERAGE (the robot's yield, the checks)
// -----------------------------------------------

export interface TicketAverage {
  mean: number;
  sd: number;
}

const averages = new Map<string, TicketAverage>();
const AVERAGE_DRAWS = 20_000;

/**
 * Average payout of one ordinary ticket and its spread, before the Gains upgrade, measured once per stand and
 * Chance level on a fixed seed (the same on every device). The ghost train is played as the robot plays it.
 */
export function ticketAverage(stand: StandId, luck: number): TicketAverage {
  const key = `${stand}:${luck}`;
  const known = averages.get(key);
  if (known) return known;
  const random = mulberry32(1000 + luck);
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < AVERAGE_DRAWS; i++) {
    const draw = drawFor(stand, luck, 1, false, random);
    const payout = draw.kind === 'train' ? robotTrainPayout(draw) : draw.payout;
    sum += payout;
    squares += payout * payout;
  }
  const mean = sum / AVERAGE_DRAWS;
  const average = { mean, sd: Math.sqrt(Math.max(0, squares / AVERAGE_DRAWS - mean * mean)) };
  averages.set(key, average);
  return average;
}

/** The robot cashes in after TRAIN.robotStop wagons, or loses the pot to a ghost before. */
function robotTrainPayout(draw: TrainDraw): number {
  let pot = 0;
  for (let i = 0; i < TRAIN.robotStop; i++) {
    const wagon = draw.wagons[i];
    if (wagon === 'ghost') return 0;
    pot += wagon;
  }
  return pot;
}

/** Average payout of a ticket for its price: above 1, the ticket earns on average. */
export function returnRate(stand: StandId, luck: number): number {
  return ticketAverage(stand, luck).mean / STANDS[stand].ticketPrice;
}

/** Robot: confettis of `tickets` scratched on a stand, the average with a little spread (never below zero). */
export function robotEarnings(stand: StandId, luck: number, gainsTimes: number, tickets: number, random: () => number): number {
  if (tickets <= 0) return 0;
  const { mean } = ticketAverage(stand, luck);
  // A normal spread from two uniform draws is enough here: sd shrinks as more tickets are pooled.
  const noise = (random() + random() + random() - 1.5) * 2;
  const spread = (ROBOT.spread * mean * noise) / Math.sqrt(tickets);
  return Math.max(0, Math.round((mean + spread) * tickets * gainsTimes));
}

function pickWeighted<T extends { weight: number }>(items: T[], random: () => number): T {
  let total = 0;
  for (const item of items) total += item.weight;
  let roll = random() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll < 0) return item;
  }
  return items[items.length - 1];
}
