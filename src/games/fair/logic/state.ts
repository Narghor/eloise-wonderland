import {
  DISCOVER, GAINS_PER_LEVEL, GOLDEN, HOT_STREAK, JOURNAL_MAX, ROBOT, SCRATCH, SEASON, STANDS, STAND_IDS, START_COINS, SWEEP, TALENTS, UPGRADES,
  type StandId, type TalentId, type UpgradeId,
} from '../config';
import { drawTicket, isOver, robotPlay, ticketPayout, trapTheft, type DrawContext, type Ticket } from './tickets';

// -----------------------------------------------
// THE GAME STATE AND EVERYTHING THE PLAYER CAN DO
// -----------------------------------------------
// Pure rules: no screen, no storage. Every action takes the state and the time, changes the state and says what
// happened; the screen saves after each one.

export type JournalKind = 'visit' | 'stand' | 'robot' | 'talent' | 'season';

export interface JournalEntry {
  /** Time, in milliseconds since 1970. */
  t: number;
  kind: JournalKind;
  text: string;
  /** A visit: milliseconds really played (page in view, a touch in the last minutes). */
  playMs?: number;
}

export interface Robot {
  stand: StandId;
  /** How far it got in its current ticket, 0 to 1: it works only while the game is played. */
  progress: number;
}

export interface Season {
  number: number;
  startedAt: number;
  /** Open stands, in the order they were opened. */
  stands: StandId[];
  upgrades: Record<UpgradeId, number>;
  /** Null until bought this season. */
  robot: Robot | null;
  /** The golden gauge, 0 to 1. */
  gauge: number;
  /** Confettis spent building (stands, robot, upgrades): the stars depend on it. */
  spent: number;
  /** Confettis won (tickets, robot and broom). */
  earned: number;
  /** Winning tickets scratched by hand in a row, for the hot streak talent. */
  streak: number;
}

export interface Stats {
  handTickets: number;
  goldenTickets: number;
  bestWin: number;
  /** Milliseconds really played, all visits together. */
  playMs: number;
}

export interface FairState {
  version: number;
  createdAt: number;
  coins: number;
  season: Season;
  /** Golden tickets waiting, drawn when won. */
  golden: Ticket[];
  /** The ticket being scratched, kept until it is over. */
  current: Ticket | null;
  stars: number;
  starsEarned: number;
  talents: TalentId[];
  nextTicketId: number;
  journal: JournalEntry[];
  stats: Stats;
  /** What the player has already come across ('robot', 'stand:mult', 'tip:golden'...): shown for good. */
  seen: string[];
}

/** 2: the robot works only while the game is played (no stock, no last tick), pickpockets, the broom. */
export const FAIR_VERSION = 2;

export function newFair(now: number): FairState {
  const state: FairState = {
    version: FAIR_VERSION,
    createdAt: now,
    coins: START_COINS,
    season: newSeason(1, now, []),
    golden: [],
    current: null,
    stars: 0,
    starsEarned: 0,
    talents: [],
    nextTicketId: 1,
    journal: [],
    stats: { handTickets: 0, goldenTickets: 0, bestWin: 0, playMs: 0 },
    seen: [],
  };
  addJournal(state, now, 'visit', 'Première visite');
  return state;
}

function newSeason(number: number, now: number, talents: TalentId[]): Season {
  const upgrades = { scraper: 0, luck: 0, gains: 0, robots: 0 };
  const robot = talents.includes('earlyRobot') ? { stand: 'trio' as StandId, progress: 0 } : null;
  return { number, startedAt: now, stands: ['trio'], upgrades, robot, gauge: 0, spent: 0, earned: 0, streak: 0 };
}

export function addJournal(state: FairState, now: number, kind: JournalKind, text: string): void {
  state.journal.push(kind === 'visit' ? { t: now, kind, text, playMs: 0 } : { t: now, kind, text });
  if (state.journal.length > JOURNAL_MAX) state.journal.splice(0, state.journal.length - JOURNAL_MAX);
}

export function hasTalent(state: FairState, id: TalentId): boolean {
  return state.talents.includes(id);
}

// -----------------------------------------------
// WHAT THE UPGRADES GIVE
// -----------------------------------------------

export function scraperRadius(state: FairState): number {
  return SCRATCH.baseRadius + SCRATCH.radiusPerLevel * state.season.upgrades.scraper;
}

export function gainsTimes(state: FairState): number {
  return 1 + GAINS_PER_LEVEL * state.season.upgrades.gains;
}

export function upgradePrice(id: UpgradeId, level: number): number {
  const upgrade = UPGRADES[id];
  return Math.round(upgrade.basePrice * upgrade.growth ** level);
}

/** Price of the next level, or null at the top. */
export function nextUpgradePrice(state: FairState, id: UpgradeId): number | null {
  const level = state.season.upgrades[id];
  return level >= UPGRADES[id].maxLevel ? null : upgradePrice(id, level);
}

function drawContext(state: FairState): DrawContext {
  return {
    luck: state.season.upgrades.luck,
    gainsTimes: gainsTimes(state),
    spark: hasTalent(state, 'spark'),
    secondChance: hasTalent(state, 'secondChance'),
  };
}

// -----------------------------------------------
// TICKETS
// -----------------------------------------------

function newTicket(state: FairState, stand: StandId, golden: boolean, random: () => number): Ticket {
  const ticket = drawTicket(state.nextTicketId, stand, golden, drawContext(state), random);
  state.nextTicketId++;
  return ticket;
}

/** Buys an ordinary ticket of an open stand: it becomes the ticket being scratched. False when not possible. */
export function buyTicket(state: FairState, stand: StandId, random: () => number): boolean {
  const price = STANDS[stand].ticketPrice;
  if (state.current || !state.season.stands.includes(stand) || state.coins < price) return false;
  state.coins -= price;
  state.current = newTicket(state, stand, false, random);
  return true;
}

/** The cheapest ticket of the open stands: below it, only the broom is left. */
export function cheapestTicket(state: FairState): number {
  let cheapest = Infinity;
  for (const stand of state.season.stands) cheapest = Math.min(cheapest, STANDS[stand].ticketPrice);
  return cheapest;
}

/** The broom: one pile of confettis swept into the bucket. Slow on purpose: an empty purse costs time. */
export function sweepPile(state: FairState): number {
  state.coins += SWEEP.coinsPerPile;
  state.season.earned += SWEEP.coinsPerPile;
  return SWEEP.coinsPerPile;
}

/** Throws the current ticket away: it pays nothing, and its pickpocket, if any, steals nothing. */
export function throwCurrent(state: FairState): boolean {
  const ticket = state.current;
  if (!ticket || isOver(ticket)) return false;
  ticket.thrown = true;
  return true;
}

/**
 * The pickpocket of the current ticket was fully uncovered: he steals (never more than the purse holds) and the
 * ticket ends. Returns what he took.
 */
export function springTrap(state: FairState): number {
  const ticket = state.current;
  if (!ticket || isOver(ticket)) return 0;
  ticket.trapped = true;
  const stolen = Math.min(state.coins, trapTheft(ticket.stand));
  state.coins -= stolen;
  return stolen;
}

/** Takes a waiting golden ticket to scratch it. False while another ticket is being scratched. */
export function startGolden(state: FairState, id: number): boolean {
  const index = state.golden.findIndex((ticket) => ticket.id === id);
  if (state.current || index < 0) return false;
  state.current = state.golden[index];
  state.golden.splice(index, 1);
  return true;
}

export interface PaidTicket {
  ticket: Ticket;
  /** What was added to the confettis, hot streak included. */
  payout: number;
  /** Share added by the hot streak (0.4 = +40 %). */
  streakBonus: number;
  /** Golden tickets the gauge gave with this ticket. */
  golden: Ticket[];
}

/** Pays the current ticket once it is over and clears it; null while it is not over. */
export function payCurrent(state: FairState, random: () => number): PaidTicket | null {
  const ticket = state.current;
  if (!ticket || !isOver(ticket)) return null;
  const season = state.season;
  let payout = ticketPayout(ticket);
  let streakBonus = 0;
  if (hasTalent(state, 'hotStreak')) {
    streakBonus = Math.min(HOT_STREAK.maxBonus, HOT_STREAK.perWin * season.streak);
    payout = Math.round(payout * (1 + streakBonus));
  }
  season.streak = payout > 0 ? season.streak + 1 : 0;
  state.coins += payout;
  season.earned += payout;
  state.stats.handTickets++;
  if (ticket.golden) state.stats.goldenTickets++;
  state.stats.bestWin = Math.max(state.stats.bestWin, payout);
  state.current = null;
  // Every ordinary ticket scratched by hand fills the golden gauge, whatever its outcome.
  const golden = ticket.golden ? [] : fillGauge(state, GOLDEN.handFill, ticket.stand, random);
  return { ticket, payout, streakBonus: payout > 0 ? streakBonus : 0, golden };
}

/** The ghost train: takes the pot now. */
export function cashTrain(state: FairState): boolean {
  const ticket = state.current;
  if (!ticket || ticket.draw.kind !== 'train' || isOver(ticket)) return false;
  ticket.cashed = true;
  return true;
}

// -----------------------------------------------
// BUILDING: stands, robot, upgrades
// -----------------------------------------------

/** The next stand to open, in the fair's order, or null when all are open. */
export function nextStand(state: FairState): StandId | null {
  for (const stand of STAND_IDS) {
    if (!state.season.stands.includes(stand)) return stand;
  }
  return null;
}

function spend(state: FairState, price: number): boolean {
  if (state.coins < price) return false;
  state.coins -= price;
  state.season.spent += price;
  return true;
}

export function openStand(state: FairState, stand: StandId, now: number): boolean {
  if (nextStand(state) !== stand || !spend(state, STANDS[stand].openPrice)) return false;
  state.season.stands.push(stand);
  addJournal(state, now, 'stand', `Saison ${state.season.number} : ${STANDS[stand].name} ouvert`);
  return true;
}

export function buyUpgrade(state: FairState, id: UpgradeId): boolean {
  const price = nextUpgradePrice(state, id);
  if (price === null || !spend(state, price)) return false;
  state.season.upgrades[id]++;
  return true;
}

export function buyRobot(state: FairState, stand: StandId, now: number): boolean {
  if (state.season.robot || !state.season.stands.includes(stand) || !spend(state, ROBOT.price)) return false;
  state.season.robot = { stand, progress: 0 };
  addJournal(state, now, 'robot', `Saison ${state.season.number} : premier robot`);
  return true;
}

/** Moves the robot to another open stand; the ticket under way starts over there. */
export function moveRobot(state: FairState, stand: StandId): boolean {
  const robot = state.season.robot;
  if (!robot || robot.stand === stand || !state.season.stands.includes(stand)) return false;
  robot.stand = stand;
  robot.progress = 0;
  return true;
}

// -----------------------------------------------
// THE ROBOT AND THE GOLDEN GAUGE
// -----------------------------------------------

export function robotSecondsPerTicket(state: FairState): number {
  return ROBOT.secondsPerTicket / (1 + ROBOT.speedPerLevel * state.season.upgrades.robots);
}

/** A ticket the robot scratched, for the screen. */
export interface RobotTicket {
  stand: StandId;
  /** Confettis it paid. */
  payout: number;
  /** Confettis a pickpocket stole. */
  stolen: number;
  thrown: boolean;
}

export interface RobotWork {
  tickets: RobotTicket[];
  golden: Ticket[];
  /** True when it stopped for lack of confettis to buy its next ticket. */
  waiting: boolean;
}

/**
 * The robot's work over `seconds` of play (the screen gives only time really played: page in view, touched in the
 * last minutes). It buys each ticket of its stand with the player's confettis, scratches it as it does (no eye
 * for pickpockets without the lynx eye talent), and fills the golden gauge a little. Without the price of a ticket
 * it waits.
 */
export function robotWork(state: FairState, seconds: number, random: () => number): RobotWork {
  const work: RobotWork = { tickets: [], golden: [], waiting: false };
  const robot = state.season.robot;
  if (!robot || seconds <= 0) return work;
  const price = STANDS[robot.stand].ticketPrice;
  robot.progress += seconds / robotSecondsPerTicket(state);
  while (robot.progress >= 1) {
    if (state.coins < price) {
      robot.progress = 1;
      work.waiting = true;
      break;
    }
    robot.progress -= 1;
    state.coins -= price;
    const ticket = newTicket(state, robot.stand, false, random);
    const play = robotPlay(ticket, hasTalent(state, 'lynx'));
    const stolen = Math.min(state.coins + play.payout, play.stolen);
    state.coins += play.payout - stolen;
    state.season.earned += play.payout;
    work.tickets.push({ stand: robot.stand, payout: play.payout, stolen, thrown: play.thrown });
    work.golden.push(...fillGauge(state, GOLDEN.robotFill, robot.stand, random));
  }
  return work;
}

/** Fills the golden gauge; every full gauge becomes a golden ticket of that stand, drawn at once (tray permitting). */
function fillGauge(state: FairState, amount: number, stand: StandId, random: () => number): Ticket[] {
  const season = state.season;
  season.gauge += amount;
  const won: Ticket[] = [];
  while (season.gauge >= 1 && state.golden.length < GOLDEN.trayMax) {
    season.gauge -= 1;
    const ticket = newTicket(state, stand, true, random);
    state.golden.push(ticket);
    won.push(ticket);
  }
  // A full tray stops the gauge at the top rather than wasting the tickets.
  season.gauge = Math.min(season.gauge, 1);
  return won;
}

// -----------------------------------------------
// END OF THE SEASON AND TALENTS
// -----------------------------------------------

export function canEndSeason(state: FairState): boolean {
  return state.season.stands.length >= SEASON.standsToEnd && state.season.spent >= SEASON.spentToEnd;
}

export function starsFor(spent: number): number {
  return Math.floor(Math.sqrt(spent / SEASON.starPrice));
}

/** Confettis still to spend for one more star. */
export function spentForNextStar(spent: number): number {
  const next = starsFor(spent) + 1;
  return Math.ceil(next * next * SEASON.starPrice - spent);
}

/**
 * Ends the season: stars for what was built, then confettis, stands, robot and upgrades start over. Stars,
 * talents and the tickets in hand (golden ones, the one being scratched) stay. Returns the stars won.
 */
export function endSeason(state: FairState, now: number): number {
  if (!canEndSeason(state)) return 0;
  const stars = starsFor(state.season.spent);
  const number = state.season.number;
  state.stars += stars;
  state.starsEarned += stars;
  addJournal(state, now, 'season', `Fin de la saison ${number} : ${stars} étoile${stars > 1 ? 's' : ''}`);
  state.coins = START_COINS;
  state.season = newSeason(number + 1, now, state.talents);
  return stars;
}

export function buyTalent(state: FairState, id: TalentId, now: number): boolean {
  const talent = TALENTS[id];
  if (hasTalent(state, id) || state.stars < talent.cost) return false;
  state.stars -= talent.cost;
  state.talents.push(id);
  addJournal(state, now, 'talent', `Talent : ${talent.name}`);
  // A robot that comes with the talent comes at once, not only next season.
  if (id === 'earlyRobot' && !state.season.robot) state.season.robot = { stand: 'trio', progress: 0 };
  return true;
}


// -----------------------------------------------
// DISCOVERY
// -----------------------------------------------

export function hasSeen(state: FairState, key: string): boolean {
  return state.seen.includes(key);
}

/** Marks something as seen; true the first time. */
export function markSeen(state: FairState, key: string): boolean {
  if (state.seen.includes(key)) return false;
  state.seen.push(key);
  return true;
}

/**
 * Reveals what has come within reach: the robot, the next stand and each upgrade once the confettis get close
 * to their price, the season once every stand is open, the talents with the first star. Returns what was new.
 */
export function discover(state: FairState): string[] {
  const season = state.season;
  const found: string[] = [];
  const reveal = (key: string, reached: boolean): void => {
    if (reached && markSeen(state, key)) found.push(key);
  };
  reveal('robot', season.robot !== null || state.coins >= ROBOT.price * DISCOVER.robot);
  const next = nextStand(state);
  for (const stand of season.stands) reveal(`stand:${stand}`, true);
  if (next) reveal(`stand:${next}`, state.coins >= STANDS[next].openPrice * DISCOVER.stand);
  for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
    const price = nextUpgradePrice(state, id);
    const needsRobot = id === 'robots' && season.robot === null;
    reveal(`upgrade:${id}`, season.upgrades[id] > 0 || (!needsRobot && price !== null && state.coins >= price * DISCOVER.upgrade));
  }
  reveal('season', season.stands.length >= SEASON.standsToEnd || season.number > 1);
  reveal('talents', state.stars > 0 || state.talents.length > 0);
  reveal('broom', state.stats.handTickets > 0 && state.coins < cheapestTicket(state));
  return found;
}
