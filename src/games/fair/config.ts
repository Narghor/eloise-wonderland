// -----------------------------------------------
// ALL THE GAME'S NUMBERS
// -----------------------------------------------
// Step 2 (mini season): 3 stands, 1 robot that works only while the game is played, golden tickets, pickpockets
// hidden in some tickets, the broom when the purse is empty, a short season, 5 talents.
// Every value of the game lives here; the logic and the screens only read them.

export const GAME_TITLE = 'Grattelune';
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
  /** Share of the tickets that win (about 2 in 3, many of them small lots); each Chance level adds `winChancePerLuck`. */
  winChance: 0.66,
  winChancePerLuck: 0.02,
  /** No pickpocket on the first stand: its tickets are for scratching by the dozen (Flo's call). */
  trapChance: 0,
  /**
   * The last cell is announced as decisive (heartbeat, halo, slow fade) only for a big prize, three symbols paying
   * at least `teaseFromPays`, and for `teaseChance` of the losing tickets: announced on most tickets, it would mean
   * nothing.
   */
  teaseFromPays: 30,
  teaseChance: 0.08,
  prizes: [
    { symbol: 'balloon', pays: 5, weight: 44 },
    { symbol: 'lollipop', pays: 8, weight: 26 },
    { symbol: 'lantern', pays: 14, weight: 14 },
    { symbol: 'tent', pays: 32, weight: 9 },
    { symbol: 'crown', pays: 75, weight: 5 },
    { symbol: 'star', pays: 300, weight: 2 },
  ] as TrioPrize[],
};

export const MULT = {
  /** The six lots of the ticket, then the multiplier medallion under them. */
  lotCount: 6,
  lots: [
    { value: 0, weight: 30 },
    { value: 2, weight: 25 },
    { value: 5, weight: 20 },
    { value: 8, weight: 12 },
    { value: 11, weight: 9 },
    { value: 25, weight: 4 },
  ],
  /** Share of the ordinary tickets with a pickpocket in place of one lot: the first stand where he shows up. */
  trapChance: 0.06,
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

/**
 * The pickpocket: fully uncovered, he steals this many times the ticket's price (never more than the purse holds)
 * and the ticket ends. A bit of him shows while scratching: throwing the ticket away then costs nothing more.
 * Golden tickets never hold one, nor the tickets of the first stand: he belongs to later stands.
 */
export const TRAP = { stealTimes: 2 };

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
  /** What one ordinary ticket fills of the golden gauge: scratched by hand, or by the robot. */
  handFill: 1 / 8,
  robotFill: 1 / 16,
};

// -----------------------------------------------
// THE ROBOT
// -----------------------------------------------

/**
 * The robot works only while the game is played (page in view, touched in the last minutes): it buys a ticket of
 * its stand with the player's confettis and scratches it, then the next one. It does not see the pickpockets
 * (the lynx eye talent teaches it), and it cashes the ghost train after `TRAIN.robotStop` wagons.
 */
export const ROBOT = {
  price: 40,
  /** Seconds a ticket takes it, at Robots level 0; each level makes it `speedPerLevel` faster. */
  secondsPerTicket: 8,
  speedPerLevel: 0.25,
};

// -----------------------------------------------
// THE BROOM: what is left when the purse is empty
// -----------------------------------------------

/**
 * Confettis lie on the ground in piles, far from the bucket. A pile follows the finger that pushes it, and pays
 * `coinsPerPile` only once pushed into the bucket: tapping at random gets nothing. The broom comes out only while
 * no ticket can be bought, and stops once the purse holds `untilCoins`: a way out, never a way to earn.
 */
export const SWEEP = {
  coinsPerPile: 1,
  untilCoins: 50,
  pileRadius: 34,
  /** How much of the finger's movement a pile follows while it is pushed. */
  push: 0.85,
  /** A pile whose centre comes this close to the bucket's mouth falls in. */
  bucketRadius: 42,
  maxPiles: 5,
  /** A new pile falls this often while there is room. */
  spawnMs: 900,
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
  luck: { name: 'Chance', text: 'De meilleures chances sur tous les tickets', maxLevel: 8, basePrice: 60, growth: 1.75 },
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
  spentToEnd: 40000,
  /** Stars earned: the square root of (confettis spent / starPrice), rounded down. */
  starPrice: 8000,
};

export type TalentBranch = 'hand' | 'machines' | 'luck';
export type TalentId = 'lynx' | 'hotStreak' | 'secondChance' | 'spark' | 'earlyRobot';
export const TALENT_IDS: TalentId[] = ['earlyRobot', 'lynx', 'hotStreak', 'spark', 'secondChance'];

export interface TalentConfig {
  branch: TalentBranch;
  name: string;
  text: string;
  cost: number;
}

export const BRANCH_NAMES: Record<TalentBranch, string> = { hand: 'Main', machines: 'Machines', luck: 'Chance' };

export const TALENTS: Record<TalentId, TalentConfig> = {
  lynx: { branch: 'machines', name: 'Œil de lynx', text: 'Ton robot repère les pickpockets et jette ces tickets avant qu’ils ne volent.', cost: 2 },
  earlyRobot: { branch: 'machines', name: 'Robot fidèle', text: 'Chaque saison commence avec le robot déjà installé au Trio.', cost: 1 },
  hotStreak: { branch: 'hand', name: 'Série chaude', text: 'Chaque ticket qui te rapporte quelque chose fait gagner 20 % de plus au suivant, jusqu’à +100 %. Un ticket qui ne rapporte rien (perdu, jeté ou volé) remet la série à zéro.', cost: 2 },
  spark: { branch: 'hand', name: 'Étincelle', text: 'Parfois, une case s’illumine en s’ouvrant : le gain du ticket est doublé.', cost: 1 },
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
