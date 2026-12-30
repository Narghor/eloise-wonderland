import { ITEM_IDS } from '../data/items';
import { STEPS_PER_SECOND } from '../data/machines';
import { noItems, type ItemCounts } from '../logic/simulation';

const WINDOW_SECONDS = 60;
/** Below this, a rate per minute would jump around too much to mean anything. */
const SHORTEST_SECONDS = 15;

/** What a room, or the whole ship, brings to the hold per minute, measured over the last minute since the last change. */
export class RateMeter {
  private samples: ItemCounts[] = [];

  /** After each change of the layout: the former rate no longer holds. */
  restart(): void {
    this.samples = [];
  }

  /** To call at every step, with what was stored so far. */
  afterStep(stored: () => ItemCounts, stepsDone: number): void {
    if (stepsDone % STEPS_PER_SECOND !== 0) return;
    this.samples.push({ ...stored() });
    if (this.samples.length > WINDOW_SECONDS + 1) this.samples.shift();
  }

  /** The same over a whole minute, or null before it has passed: what a tier is judged on. */
  wholeMinute(): ItemCounts | null {
    return this.samples.length > WINDOW_SECONDS ? this.perMinute() : null;
  }

  /** Items per minute, or null while it is too early to tell. */
  perMinute(): ItemCounts | null {
    const seconds = this.samples.length - 1;
    if (seconds < SHORTEST_SECONDS) return null;
    const first = this.samples[0];
    const last = this.samples[seconds];
    const rates = noItems();
    for (const item of ITEM_IDS) rates[item] = Math.round(((last[item] - first[item]) * 60) / seconds);
    return rates;
  }
}
