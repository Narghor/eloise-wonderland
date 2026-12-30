import { ITEM_IDS } from '../data/items';
import { STEPS_PER_SECOND } from '../data/machines';
import { OFFLINE_HOURS } from '../data/progress';
import type { FactoryState } from './progress';
import type { Counters, ShipSimulation } from './ship';

export const STEP_MS = 1000 / STEPS_PER_SECOND;
const OFFLINE_MS = OFFLINE_HOURS * 3_600_000;

/** Steps to play to reach `now`. Time beyond the cap is dropped, and so is a clock gone backwards. */
export function stepsDue(state: FactoryState, now: number): number {
  if (now < state.playedUntil) state.playedUntil = now;
  if (now - state.playedUntil > OFFLINE_MS) state.playedUntil = now - OFFLINE_MS;
  return Math.floor((now - state.playedUntil) / STEP_MS);
}

/** Plays steps that are due; `playedUntil` moves with them, so stopping anywhere loses nothing. */
export function playSteps(state: FactoryState, ship: ShipSimulation, count: number): void {
  for (let i = 0; i < count; i++) ship.step();
  state.playedUntil += count * STEP_MS;
}

/** Steps of one measure: two in a row that give the same mean the ship runs steadily. */
const WINDOW = 3 * 60 * STEPS_PER_SECOND;
/** Steps played after a change before measuring. */
const SETTLE = 2 * 60 * STEPS_PER_SECOND;
/** Pairs of measures kept between a jump and a hold that would run out or fill up: that moment is played step by step. */
const SLACK = 2;

/**
 * A long absence, caught up quickly. Steps are played one by one until two measures in a row bring the same to the
 * hold and leave the rooms as full as they were: the ship then runs steadily, and as many more pairs of measures are
 * added at once as fit before an item of the hold runs out or fills up, or the time ends. Near those moments, and at
 * the end, everything is played step by step again. The result is within a few items of playing it all.
 */
export class CatchUp {
  private left: number;
  private settle = SETTLE;
  private measures: Counters[] = [];
  private sinceMeasure = 0;

  constructor(private readonly state: FactoryState, private readonly ship: ShipSimulation, steps: number) {
    this.left = steps;
  }

  get done(): boolean {
    return this.left === 0;
  }

  /** Plays at most this many steps one by one; jumps cost nothing. */
  advance(budget: number): void {
    while (this.left > 0 && budget > 0) {
      // Too little time left to measure twice: played out.
      if (this.left < WINDOW * 2 + SETTLE) {
        const count = Math.min(this.left, budget);
        this.play(count);
        budget -= count;
        continue;
      }
      if (this.settle > 0) {
        const count = Math.min(this.settle, budget);
        this.play(count);
        this.settle -= count;
        budget -= count;
        if (this.settle === 0) this.measure();
        continue;
      }
      const count = Math.min(WINDOW - this.sinceMeasure, budget);
      this.play(count);
      this.sinceMeasure += count;
      budget -= count;
      if (this.sinceMeasure === WINDOW) this.measure();
    }
  }

  private play(count: number): void {
    playSteps(this.state, this.ship, count);
    this.left -= count;
  }

  private measure(): void {
    this.sinceMeasure = 0;
    this.measures.push(this.ship.counters());
    if (this.measures.length < 3) return;
    const [first, middle, last] = this.measures.slice(-3);
    this.measures = [middle, last];
    if (!steady(first, middle, last)) return;
    const times = this.jumpable(first, last);
    if (times < 1) return;
    this.ship.repeat(first, last, times);
    this.state.playedUntil += times * WINDOW * 2 * STEP_MS;
    this.left -= times * WINDOW * 2;
    this.measures = [];
    this.settle = SETTLE;
  }

  /** How many more pairs of measures fit before the time ends or an item of the hold runs out or fills up. */
  private jumpable(first: Counters, last: Counters): number {
    let times = Math.floor(this.left / (WINDOW * 2));
    const capacity = this.ship.capacityNow();
    for (const item of ITEM_IDS) {
      const change = last.rooms.reduce((sum, room, i) => sum + room.stored[item] - first.rooms[i].stored[item], 0);
      if (change < 0) times = Math.min(times, Math.floor(this.state.hold[item] / -change) - SLACK);
      if (change > 0) times = Math.min(times, Math.floor((capacity[item] - this.state.hold[item]) / change) - SLACK);
    }
    return times;
  }
}

/** Two measures that brought the same to the hold, room by room, without filling or emptying the rooms. */
function steady(first: Counters, middle: Counters, last: Counters): boolean {
  return first.rooms.every((room, i) => ITEM_IDS.every((item) => {
    const a = middle.rooms[i];
    const b = last.rooms[i];
    const storedA = a.stored[item] - room.stored[item];
    const storedB = b.stored[item] - a.stored[item];
    const keptA = a.made[item] - room.made[item] - (a.used[item] - room.used[item]) - storedA;
    const keptB = b.made[item] - a.made[item] - (b.used[item] - a.used[item]) - storedB;
    return Math.abs(storedA - storedB) <= tolerance(storedA) && Math.abs(keptA + keptB) <= tolerance(storedA);
  }));
}

function tolerance(count: number): number {
  return 2 + Math.abs(count) * 0.02;
}
