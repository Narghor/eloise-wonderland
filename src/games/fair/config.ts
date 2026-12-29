// -----------------------------------------------
// ALL THE GAME'S NUMBERS
// -----------------------------------------------
// Step 2 (mini season): 3 stands, 1 robot, golden tickets, a season meant to last about a day, 5 talents.
// Every value of the game lives here; the logic and the screens only read them.

export const GAME_TITLE = 'Gratte-Manège';
export const CURRENCY = 'confettis';

/** Confettis at the start of every season. */
export const START_COINS = 50;

// -----------------------------------------------
// SCRATCHING
// -----------------------------------------------

export const SCRATCH = {
  /** Share of a cell to scratch before the rest of its foil falls away by itself. */
  revealShare: 0.6,
  /** Radius of the scraper in CSS pixels, at Grattoir level 0; each level adds `radiusPerLevel`. */
  baseRadius: 9,
  radiusPerLevel: 2.2,
  /** Frames the foil of an opened cell takes to fade; the decisive last cell takes longer, for the suspense. */
  fadeFrames: 8,
  decisiveFadeFrames: 42,
};

// -----------------------------------------------
// STANDS AND THEIR TICKETS
// -----------------------------------------------

export type StandId = 'trio' | 'mult' | 'train';
export const STAND_IDS: StandId[] = ['trio', 'mult', 'train'];

export interface StandConfig {
  name: string;
  /** The rule, short enough for one line of the ticket. */
  rule: string;
  ticketPrice: number;
  /** Price to open the stand in a season; 0: open from the start. */
  openPrice: number;
}

export const STANDS: Record<StandId, StandConfig> = {
  trio: { name: 'Le Trio des Lampions', rule: 'Trois symboles pareils : tu gagnes leur lot', ticketPrice: 10, openPrice: 0 },
  mult: { name: 'La Roue des Multiplicateurs', rule: 'Additionne les six lots, puis multiplie', ticketPrice: 40, openPrice: 300 },
  train: { name: 'Le Train Fantôme', rule: 'Avance de wagon en wagon, encaisse avant le fantôme', ticketPrice: 150, openPrice: 1500 },
};

export const SYMBOLS = ['balloon', 'lollipop', 'lantern', 'tent', 'crown', 'star'] as const;
export type SymbolId = (typeof SYMBOLS)[number];

export interface TrioPrize {
  symbol: SymbolId;
  /** What three of this symbol pay, before the Gains upgrade. */
  pays: number;
  /** How often this symbol is the winning one, among the winning tickets. */
  weight: number;
}

export const TRIO = {
  cols: 3,
  rows: 3,
  /** Share of the tickets that win; each Chance level adds `winChancePerLuck`. */
  winChance: 0.3,
  winChancePerLuck: 0.015,
  /**
   * Share of the losing tickets whose last cell is announced as decisive too (heartbeat, halo). Every winning
   * ticket is announced: announcing every loser as well would make the heartbeat mean nothing.
   */
  teaseChance: 0.35,
  prizes: [
    { symbol: 'balloon', pays: 6, weight: 40 },
    { symbol: 'lollipop', pays: 11, weight: 25 },
    { symbol: 'lantern', pays: 22, weight: 15 },
    { symbol: 'tent', pays: 55, weight: 10 },
    { symbol: 'crown', pays: 110, weight: 7 },
    { symbol: 'star', pays: 550, weight: 3 },
  ] as TrioPrize[],
};

export const MULT = {
  /** The six lots of the ticket, then the multiplier medallion under them. */
  lotCount: 6,
  lots: [
    { value: 0, weight: 30 },
    { value: 2, weight: 25 },
    { value: 4, weight: 20 },
    { value: 7, weight: 12 },
    { value: 10, weight: 9 },
    { value: 22, weight: 4 },
  ],
  multipliers: [
    { value: 1, weight: 50 },
    { value: 2, weight: 30 },
    { value: 3, weight: 12 },
    { value: 5, weight: 6 },
    { value: 10, weight: 2 },
  ],
  /** Each Chance level makes every multiplier above x1 this much more likely. */
  luckBoost: 0.1,
};

export const TRAIN = {
  /** What each wagon adds to the pot, before the Gains upgrade. */
  gains: [45, 55, 70, 90, 110, 135, 160, 270],
  /** Chance of a ghost in each wagon; each Chance level takes `luckCut` of it away. */
  ghostChance: [0.05, 0.08, 0.12, 0.16, 0.22, 0.28, 0.35, 0.45],
  luckCut: 0.05,
  /** The robot cashes in after this many wagons. */
  robotStop: 4,
};

/** A payout of this many times the ticket's price gets the big staging. */
export const BIG_WIN_TIMES = 10;
/** A payout of this many times the ticket's price gets more than a small burst. */
export const GOOD_WIN_TIMES = 2;

// -----------------------------------------------
// GOLDEN TICKETS
// -----------------------------------------------

export const GOLDEN = {
  /** A golden ticket pays this many times more... */
  payoutTimes: 4,
  /** ...and plays as if the Chance upgrade were this many levels higher. */
  extraLuck: 3,
  /** Golden tickets waiting at most; the gauge stops when the tray is full. */
  trayMax: 8,
};

// -----------------------------------------------
// THE ROBOT
// -----------------------------------------------

export const ROBOT = {
  price: 40,
  /** Tickets it scratches an hour, at Robots level 0; each level adds `speedPerLevel` of that. */
  ticketsPerHour: 6,
  speedPerLevel: 0.25,
  /** Hours of work its stock holds; then it waits to be collected. The night shift talent makes it longer. */
  stockHours: 2,
  nightShiftHours: 8,
  /** Tickets scratched by the robot that fill the golden gauge once: 2 golden tickets per full stock at level 0. */
  ticketsPerGolden: 6,
  /** Spread of a collected stock around its average, as a share of the average for one ticket (shrinks with more tickets). */
  spread: 0.5,
};

// -----------------------------------------------
// SEASON UPGRADES
// -----------------------------------------------

export type UpgradeId = 'scraper' | 'luck' | 'gains' | 'robots';
export const UPGRADE_IDS: UpgradeId[] = ['scraper', 'luck', 'gains', 'robots'];

export interface UpgradeConfig {
  name: string;
  /** What one level does, for the shop. */
  text: string;
  maxLevel: number;
  basePrice: number;
  /** Each level costs this many times the previous one. */
  growth: number;
}

export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scraper: { name: 'Grattoir', text: 'Gratte plus large', maxLevel: 7, basePrice: 25, growth: 1.9 },
  luck: { name: 'Chance', text: 'Plus de tickets gagnants', maxLevel: 8, basePrice: 60, growth: 1.75 },
  gains: { name: 'Gains', text: '+15 % sur tous les lots', maxLevel: 12, basePrice: 60, growth: 1.8 },
  robots: { name: 'Robots', text: 'Le robot gratte plus vite', maxLevel: 8, basePrice: 90, growth: 1.8 },
};

/** Each Gains level adds this to every payout. */
export const GAINS_PER_LEVEL = 0.15;

// -----------------------------------------------
// SEASONS AND TALENTS
// -----------------------------------------------

export const SEASON = {
  /** The season may end once this many stands are open and this much was spent building. */
  standsToEnd: 3,
  spentToEnd: 8000,
  /** Stars earned: the square root of (confettis spent / starPrice), rounded down. */
  starPrice: 1600,
};

export type TalentBranch = 'hand' | 'machines' | 'luck';
export type TalentId = 'nightShift' | 'hotStreak' | 'secondChance' | 'spark' | 'earlyRobot';
export const TALENT_IDS: TalentId[] = ['nightShift', 'earlyRobot', 'hotStreak', 'spark', 'secondChance'];

export interface TalentConfig {
  branch: TalentBranch;
  name: string;
  text: string;
  cost: number;
}

export const BRANCH_NAMES: Record<TalentBranch, string> = { hand: 'Main', machines: 'Machines', luck: 'Chance' };

export const TALENTS: Record<TalentId, TalentConfig> = {
  nightShift: { branch: 'machines', name: 'Veilleur de nuit', text: 'Le stock du robot tient 8 h au lieu de 2 h : il travaille toute la nuit.', cost: 1 },
  earlyRobot: { branch: 'machines', name: 'Robot fidèle', text: 'Chaque saison commence avec le robot déjà installé au Trio.', cost: 1 },
  hotStreak: { branch: 'hand', name: 'Série chaude', text: 'Chaque ticket gagnant gratté à la main d’affilée paie 20 % de plus au suivant, jusqu’à +100 %. Un ticket perdant remet la série à zéro.', cost: 2 },
  spark: { branch: 'hand', name: 'Étincelle', text: 'Parfois, une case s’illumine en s’ouvrant : le ticket paie double.', cost: 1 },
  secondChance: { branch: 'luck', name: 'Seconde chance', text: 'Au Train Fantôme, le premier fantôme de chaque ticket est chassé au lieu de tout prendre.', cost: 2 },
};

export const HOT_STREAK = { perWin: 0.2, maxBonus: 1 };
/** With the spark talent, one ticket in this many holds a spark. */
export const SPARK_ONE_IN = 10;

// -----------------------------------------------
// DISCOVERY: the screen shows things only once they matter
// -----------------------------------------------

/** Something to buy shows once the confettis reach this share of its price (and stays shown for good). */
export const DISCOVER = { robot: 0.75, stand: 0.5, upgrade: 0.6 };

// -----------------------------------------------
// JOURNAL
// -----------------------------------------------

/** Away from the page this long, coming back counts as a new visit. */
export const NEW_VISIT_AFTER_MS = 10 * 60_000;
/** The journal keeps this many entries, dropping the oldest. */
export const JOURNAL_MAX = 3000;
