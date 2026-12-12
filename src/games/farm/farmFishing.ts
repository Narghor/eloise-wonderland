import { averageOrderNuts } from './farmOrders';
import { FISH, FISH_MINUTES, POND_SIZE, type Fish } from './data/fish';
import type { ItemId } from './data/types';
import { addItem, counter, earn, emit, gainXp, ownCount } from './farmProgress';
import type { FarmSave } from './farmSave';
import { MINUTE_MS } from './farmTime';

// -----------------------------------------------
// FISHING (docs/ferme.md 29): what the pond holds and what is caught; the gesture is in farmFishingCard.ts
// -----------------------------------------------

/** The fish that came back since the last look; a full pond does not pile them up. Returns how many came. */
export function refillPond(save: FarmSave, now: number): number {
  const pond = save.pond;
  if (ownCount(save, 'fishingPond') === 0) return 0;
  let came = 0;
  while (pond.fish < POND_SIZE && now >= pond.nextAt) {
    pond.fish++;
    came++;
    pond.nextAt += FISH_MINUTES * MINUTE_MS;
  }
  if (pond.fish >= POND_SIZE) pond.nextAt = now + FISH_MINUTES * MINUTE_MS;
  return came;
}

export interface Catch {
  fish: Fish;
  /** Eloisettes left by a golden fish, 0 for the others. */
  nuts: number;
}

/** Lands one fish: into the barn, or back to the water for the golden one, which pays. Null when the pond is empty. */
export function catchFish(save: FarmSave, random: () => number = Math.random): Catch | null {
  if (save.pond.fish <= 0) return null;
  save.pond.fish--;
  let roll = random() * FISH.reduce((sum, f) => sum + f.weight, 0);
  const fish = FISH.find((f) => (roll -= f.weight) < 0) ?? FISH[0];
  const nuts = fish.orderPercent ? Math.round((averageOrderNuts(save.level) * fish.orderPercent) / 100) : 0;
  if (nuts > 0) earn(save, nuts);
  else addItem(save, fish.id as ItemId, 1);
  emit(save, { type: 'collect', target: fish.id, kind: 'fish', count: 1 });
  gainXp(save, fish.xp);
  return { fish, nuts };
}

/** How many of a fish were ever caught, for the fishing book. */
export function caught(save: FarmSave, id: Fish['id']): number {
  return counter(save, `collect:${id}`);
}
