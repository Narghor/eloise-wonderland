import { mulberry32 } from '../../../random';
import { GOLDEN, MULT, SPARK_ONE_IN, STANDS, TRAIN, TRAP, TRIO, type StandId } from '../config';
import { drawTrio, trioCannotWin, type TrioCell, type TrioDraw } from './trio';

// -----------------------------------------------
// TICKETS: drawn whole when obtained, then only revealed
// -----------------------------------------------
// A ticket holds its full outcome from the moment it is bought or won, and is saved at once: reloading the page
// can never draw it again. Payouts are stored already multiplied (Gains upgrade, golden ticket), so a later upgrade
// never changes a ticket already in hand.

/** A lot of the multiplier wheel, or the pickpocket in its place. */
export type Lot = number | 'trap';

export interface MultDraw {
  kind: 'mult';
  /** The six lots, already multiplied by the ticket's `times`. */
  lots: Lot[];
  multiplier: number;
  /** The sum of the lots times the multiplier (what it pays when no pickpocket is uncovered). */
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
  /** Trio: what each cell took at its first touch. */
  placed: (TrioCell | null)[];
  /** Cells whose foil is gone, in the ticket's own cell order. */
  opened: boolean[];
  /** How many cells were opened, for the spark. */
  openedCount: number;
  /** Train: the player took the pot. */
  cashed: boolean;
  /** The player threw it away: it pays nothing, and its pickpocket steals nothing. */
  thrown: boolean;
  /** Its pickpocket was fully uncovered: he stole, and the ticket ended. */
  trapped: boolean;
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
  // A golden ticket is a reward: never a pickpocket in it.
  const draw = drawFor(stand, luck, times, context.secondChance, !golden, random);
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
    thrown: false,
    trapped: false,
  };
}

function drawFor(stand: StandId, luck: number, times: number, secondChance: boolean, traps: boolean, random: () => number): TicketDraw {
  if (stand === 'trio') return drawTrio(random, Math.min(0.95, TRIO.winChance + TRIO.winChancePerLuck * luck), times, traps);
  if (stand === 'mult') return drawMult(luck, times, traps, random);
  return drawTrain(luck, times, secondChance, random);
}

export function cellCount(stand: StandId): number {
  if (stand === 'trio') return TRIO.cols * TRIO.rows;
  if (stand === 'mult') return MULT.lotCount + 1;
  return TRAIN.gains.length;
}

function drawMult(luck: number, times: number, traps: boolean, random: () => number): MultDraw {
  const lots: Lot[] = [];
  let sum = 0;
  for (let i = 0; i < MULT.lotCount; i++) {
    const lot = Math.round(pickWeighted(MULT.lots, random).value * times);
    lots.push(lot);
    sum += lot;
  }
  if (traps && random() < MULT.trapChance) {
    const index = Math.floor(random() * lots.length);
    sum -= lots[index] as number;
    lots[index] = 'trap';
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
// PICKPOCKETS
// -----------------------------------------------

/** True when this cell of the ticket hides the pickpocket (for the trio, once the cell took its content). */
export function isTrapCell(ticket: Ticket, cell: number): boolean {
  const draw = ticket.draw;
  if (draw.kind === 'trio') return ticket.placed[cell] === 'trap';
  if (draw.kind === 'mult') return draw.lots[cell] === 'trap';
  return false;
}

/** True when the ticket holds a pickpocket at all (known to the game, not to the player). */
export function hasTrap(draw: TicketDraw): boolean {
  if (draw.kind === 'trio') return draw.symbols.includes('trap');
  if (draw.kind === 'mult') return draw.lots.includes('trap');
  return false;
}

/** What the pickpocket of this ticket steals: twice its price (an ordinary ticket's price; golden ones have none). */
export function trapTheft(stand: StandId): number {
  return STANDS[stand].ticketPrice * TRAP.stealTimes;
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
  if (ticket.thrown || ticket.trapped) return true;
  if (ticket.draw.kind === 'train') {
    const state = trainState(ticket.draw, ticket.opened);
    return ticket.cashed || state.caught || state.arrived;
  }
  return ticket.openedCount === ticket.opened.length;
}

/** True when what shows already says the ticket can no longer pay anything: time to throw it away. */
export function visiblyLost(ticket: Ticket): boolean {
  if (isOver(ticket)) return false;
  return ticket.draw.kind === 'trio' && trioCannotWin(ticket.placed);
}

/** True when the spark talent's cell was opened. */
export function sparkShown(ticket: Ticket): boolean {
  return ticket.sparkAt !== null && ticket.openedCount > ticket.sparkAt;
}

/** What the ticket pays once over, the spark included (the hot streak is the season's, added when paid). */
export function ticketPayout(ticket: Ticket): number {
  if (ticket.thrown || ticket.trapped) return 0;
  const draw = ticket.draw;
  const base = draw.kind === 'train' ? trainState(draw, ticket.opened).pot : draw.payout;
  return sparkShown(ticket) ? base * 2 : base;
}

// -----------------------------------------------
// THE ROBOT'S WAY OF PLAYING A TICKET
// -----------------------------------------------

export interface RobotPlay {
  /** Confettis the ticket pays (0 when lost, thrown or robbed). */
  payout: number;
  /** Confettis the pickpocket stole (before the purse's limit). */
  stolen: number;
  /** The robot threw it away (lynx eye talent, a pickpocket seen). */
  thrown: boolean;
}

/** The robot scratches everything; it cashes the ghost train after TRAIN.robotStop wagons; with the lynx eye it throws pickpocket tickets. */
export function robotPlay(ticket: Ticket, lynx: boolean): RobotPlay {
  const draw = ticket.draw;
  if (hasTrap(draw)) {
    if (lynx) return { payout: 0, stolen: 0, thrown: true };
    return { payout: 0, stolen: trapTheft(ticket.stand), thrown: false };
  }
  if (draw.kind === 'train') {
    let pot = 0;
    for (let i = 0; i < TRAIN.robotStop; i++) {
      const wagon = draw.wagons[i];
      if (wagon === 'ghost') return { payout: 0, stolen: 0, thrown: false };
      pot += wagon;
    }
    return { payout: pot, stolen: 0, thrown: false };
  }
  return { payout: draw.payout, stolen: 0, thrown: false };
}

// -----------------------------------------------
// WHAT A TICKET IS WORTH ON AVERAGE (the checks and the simulator)
// -----------------------------------------------

export interface TicketAverage {
  /** Average net confettis of a ticket for the robot without the lynx eye: payout minus theft. */
  robot: number;
  /** The same for a player who throws pickpocket tickets as soon as they show (and plays the train as the robot). */
  careful: number;
  /** Share of the tickets that pay something, for the careful player. */
  paying: number;
}

const averages = new Map<string, TicketAverage>();
const AVERAGE_DRAWS = 20_000;

/** Average outcome of one ordinary ticket before the Gains upgrade, measured once per stand and Chance level on a fixed seed. */
export function ticketAverage(stand: StandId, luck: number): TicketAverage {
  const key = `${stand}:${luck}`;
  const known = averages.get(key);
  if (known) return known;
  const random = mulberry32(1000 + luck);
  let robot = 0;
  let careful = 0;
  let paying = 0;
  for (let i = 0; i < AVERAGE_DRAWS; i++) {
    const ticket = drawTicket(0, stand, false, { luck, gainsTimes: 1, spark: false, secondChance: false }, random);
    const plain = robotPlay(ticket, false);
    robot += plain.payout - plain.stolen;
    const lynx = robotPlay(ticket, true);
    careful += lynx.payout;
    if (lynx.payout > 0) paying++;
  }
  const average = { robot: robot / AVERAGE_DRAWS, careful: careful / AVERAGE_DRAWS, paying: paying / AVERAGE_DRAWS };
  averages.set(key, average);
  return average;
}

/** Average return of a ticket for its price: above 1, the ticket earns on average. */
export function returnRate(stand: StandId, luck: number, careful: boolean): number {
  const average = ticketAverage(stand, luck);
  return (careful ? average.careful : average.robot) / STANDS[stand].ticketPrice;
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
