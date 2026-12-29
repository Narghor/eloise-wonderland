// -----------------------------------------------
// FAIR SIM: how long the fairground takes to play, in play time, per player profile
// -----------------------------------------------
// node tools/fair-sim.mjs [hours of play] [seeds]
// Options (environment): PROFILE="Référence" (only the profiles whose name starts so), DETAIL=1 (every purchase).
// Nothing happens while the game is closed, so everything is told in play time. The model player, on the game's
// real rules (src/games/fair/logic) and values (config.ts): buys what opens the fair further, scratches its golden
// tickets, then the dearest ticket it can afford three times over; it throws the pickpocket tickets it spots,
// sweeps when the purse is empty, and its robot works beside it. Tells every unlock and season end, the time spent
// sweeping, and compares with the target pace.

import { mulberry32 } from '../src/random';
import { STANDS, SWEEP, TALENTS, TALENT_IDS, type StandId, type UpgradeId } from '../src/games/fair/config';
import { hasTrap, trainState, type Ticket } from '../src/games/fair/logic/tickets';
import {
  buyRobot, buyTalent, buyTicket, buyUpgrade, canEndSeason, cashTrain, cheapestTicket, endSeason, newFair, nextStand, nextUpgradePrice,
  openStand, payCurrent, robotWork, scraperRadius, springTrap, startGolden, starsFor, sweepPile, throwCurrent, type FairState,
} from '../src/games/fair/logic/state';

const HOURS = Number(process.argv[2] ?? 8);
const SEEDS = Number(process.argv[3] ?? 20);

/** The pace asked for, in play time. */
const TARGET = {
  firstSeasonMinutes: 45,
  seasonMinutes: [90, 120],
  /** A stretch of play with nothing new longer than this is flagged. */
  quietMinutes: 12,
};

/** Seconds of sweeping that bring about 10 confettis (SWEEP: one per pile). */
const SWEEP_SECONDS_PER_PILE = 1.5;
/** Share of the pickpocket tickets the player spots before uncovering him. */
const SPOTS_PICKPOCKET = 0.8;

interface Profile {
  name: string;
  /** Scratching speed: 1 for the reference, 1.5 for a slower player. */
  slowness: number;
  unlucky?: boolean;
}

const PROFILES: Profile[] = [
  { name: 'Référence', slowness: 1 },
  { name: 'Joueur lent (gratte 1,5 fois moins vite)', slowness: 1.5 },
  { name: 'Malchanceux (référence, le plus lent des tirages)', slowness: 1, unlucky: true },
];

// -----------------------------------------------
// THE MODEL PLAYER
// -----------------------------------------------

/** Seconds to scratch a ticket by hand: a fixed part and a part per cell that shrinks with a wider scraper. */
function scratchSeconds(state: FairState, ticket: Ticket, profile: Profile): number {
  const cells = ticket.stand === 'train' ? 5 : ticket.opened.length;
  return (2 + cells * 2.5 * (9 / scraperRadius(state))) * profile.slowness;
}

/** Scratches the current ticket to its end and pays it; returns the seconds it took. */
function playCurrent(state: FairState, profile: Profile, random: () => number): number {
  const ticket = state.current;
  if (!ticket) return 0;
  let seconds = scratchSeconds(state, ticket, profile);
  if (hasTrap(ticket.draw)) {
    // Spotted half way through: thrown away. Missed: the pickpocket steals.
    if (random() < SPOTS_PICKPOCKET) {
      throwCurrent(state);
      seconds /= 2;
    } else {
      springTrap(state);
    }
  } else if (ticket.draw.kind === 'train') {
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
  payCurrent(state, random);
  return seconds;
}

const UPGRADE_ORDER: UpgradeId[] = ['gains', 'luck', 'robots', 'scraper'];

/** Buys while it can; returns what was new (stands, robot). */
function shop(state: FairState): string[] {
  const news: string[] = [];
  let bought = true;
  while (bought) {
    bought = false;
    if (!state.season.robot && buyRobot(state, 'trio', 0)) {
      news.push('robot');
      bought = true;
      continue;
    }
    const next = nextStand(state);
    if (next && openStand(state, next, 0)) {
      news.push(`stand ${STANDS[next].name}`);
      if (state.season.robot) state.season.robot.stand = next;
      bought = true;
      continue;
    }
    for (const id of UPGRADE_ORDER) {
      const price = nextUpgradePrice(state, id);
      // Keeps half of the next stand's price in reserve once it gets close, and a few tickets' worth.
      const reserve = (next ? STANDS[next].openPrice * 0.5 : 0) + cheapestTicket(state) * 3;
      if (price !== null && state.coins - price >= reserve && buyUpgrade(state, id)) {
        bought = true;
        break;
      }
    }
  }
  return news;
}

interface Event {
  playSeconds: number;
  text: string;
}

interface Run {
  events: Event[];
  seasonEnds: number[];
  sweepSeconds: number;
  playSeconds: number;
  quietest: { from: number; to: number };
  finalState: FairState;
}

function run(profile: Profile, seed: number): Run {
  const random = mulberry32(seed);
  const state = newFair(0);
  const events: Event[] = [];
  const seasonEnds: number[] = [];
  let play = 0;
  let sweepSeconds = 0;
  let canEndAt: number | null = null;
  let lastNews = 0;
  let quietest = { from: 0, to: 0 };
  const note = (text: string): void => {
    events.push({ playSeconds: play, text });
    if (play - lastNews > quietest.to - quietest.from) quietest = { from: lastNews, to: play };
    lastNews = play;
  };
  const spend = (seconds: number): void => {
    play += seconds;
    robotWork(state, seconds, random);
  };
  while (play < HOURS * 3600) {
    for (const id of TALENT_IDS) {
      if (buyTalent(state, id, 0)) note(`talent ${TALENTS[id].name}`);
    }
    for (const text of shop(state)) note(text);
    if (state.golden.length > 0) {
      startGolden(state, state.golden[0].id);
      spend(playCurrent(state, profile, random));
    } else {
      let stand: StandId | null = null;
      for (const s of state.season.stands) {
        if (state.coins >= STANDS[s].ticketPrice * 3 && (!stand || STANDS[s].ticketPrice > STANDS[stand].ticketPrice)) stand = s;
      }
      if (!stand && state.coins >= STANDS.trio.ticketPrice) stand = 'trio';
      if (stand && buyTicket(state, stand, random)) {
        spend(playCurrent(state, profile, random));
      } else {
        // The purse is empty: the broom, one pile at a time.
        sweepPile(state);
        sweepSeconds += SWEEP_SECONDS_PER_PILE * profile.slowness;
        spend(SWEEP_SECONDS_PER_PILE * profile.slowness);
      }
    }
    if (process.env.DETAIL) console.log(`    ${minutes(play)} : ${state.coins} confettis`);
    if (canEndSeason(state)) {
      if (canEndAt === null) canEndAt = play;
      // Ends once it brings 2 stars, or 10 minutes of play after it could first end.
      if (starsFor(state.season.spent) >= 2 || play - canEndAt >= 600) {
        const number = state.season.number;
        const stars = endSeason(state, 0);
        note(`fin de la saison ${number} (${stars} étoile${stars > 1 ? 's' : ''})`);
        seasonEnds.push(play);
        canEndAt = null;
      }
    }
  }
  return { events, seasonEnds, sweepSeconds, playSeconds: play, quietest, finalState: state };
}

// -----------------------------------------------
// REPORT
// -----------------------------------------------

function minutes(seconds: number): string {
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

function report(profile: Profile, result: Run, seed: number): void {
  console.log(`\n${profile.name}${profile.unlucky ? ` (tirage ${seed})` : ''}`);
  for (const event of result.events) console.log(`  ${minutes(event.playSeconds).padStart(8)} de jeu   ${event.text}`);
  const lengths: string[] = [];
  let previous = 0;
  for (const end of result.seasonEnds) {
    lengths.push(minutes(end - previous));
    previous = end;
  }
  console.log(`  Saisons : ${result.seasonEnds.length} en ${HOURS} h de jeu, durées ${lengths.join(' · ') || 'aucune'}`);
  console.log(`  Talents : ${result.finalState.talents.length}/${TALENT_IDS.length}, ${result.finalState.starsEarned} étoiles`);
  console.log(`  Temps passé à balayer : ${minutes(result.sweepSeconds)} (${Math.round((result.sweepSeconds / result.playSeconds) * 100)} % du jeu)`);
  const quiet = result.quietest;
  const flag = quiet.to - quiet.from > TARGET.quietMinutes * 60 ? '  ⚠ plus long que la cible' : '';
  console.log(`  Plus longue période sans rien de nouveau : ${minutes(quiet.to - quiet.from)}, de ${minutes(quiet.from)} à ${minutes(quiet.to)}${flag}`);
}

console.log(`Simulation sur ${HOURS} h de jeu. Cible : 1re saison ${TARGET.firstSeasonMinutes} min de jeu, puis ${TARGET.seasonMinutes.join(' à ')} min. Le balai : ${SWEEP.coinsPerPile} confetti par tas, un tas toutes les ${SWEEP_SECONDS_PER_PILE} s.`);
for (const profile of PROFILES) {
  if (process.env.PROFILE && !profile.name.startsWith(process.env.PROFILE)) continue;
  if (!profile.unlucky) {
    report(profile, run(profile, 1), 1);
    continue;
  }
  let slowest = { seed: 1, time: -1 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const first = run(profile, seed).seasonEnds[0] ?? Infinity;
    if (first > slowest.time) slowest = { seed, time: first };
  }
  report(profile, run(profile, slowest.seed), slowest.seed);
}
