import type { ProjectId } from './types';

// -----------------------------------------------
// AMBIANCES: the farm's whole land in another season or mood (docs/ferme.md 34)
// -----------------------------------------------
// An ambiance dresses the ground (the farm's grass, the meadow, the forest floor, the stream, the road), the wild
// trees and plants, and what flies over the farm. It never touches what the player placed: crops, buildings (they
// have their styles), fences, decorations. One ambiance at a time, chosen in the ⋯ menu.

export type AmbianceId = 'spring' | 'christmas';

export interface Ambiance {
  id: AmbianceId;
  name: string;
  /** One line on its tile in the picker. */
  blurb: string;
  /** The great project that gives it, once finished; none: there from the start. */
  project?: ProjectId;
}

export const AMBIANCES: readonly Ambiance[] = [
  { id: 'spring', name: 'Printemps', blurb: 'Herbe tendre, fleurs des champs et papillons.' },
  { id: 'christmas', name: 'Noël', blurb: 'De la neige partout, des guirlandes dans les sapins et le ruisseau gelé.', project: 'christmas' },
];

export const AMBIANCE_IDS = AMBIANCES.map((a) => a.id);

/** The ambiance a farm wears when it chose none. */
export const DEFAULT_AMBIANCE: AmbianceId = 'spring';

export function ambiance(id: AmbianceId): Ambiance {
  return AMBIANCES.find((a) => a.id === id)!;
}
