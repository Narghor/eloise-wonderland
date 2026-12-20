import { AMBIANCES, DEFAULT_AMBIANCE, ambiance, type AmbianceId } from './data/ambiances';
import type { FarmSave } from './farmSave';

// -----------------------------------------------
// WHICH AMBIANCES A FARM HAS, AND WHICH ONE IT WEARS (docs/ferme.md 34)
// -----------------------------------------------
// Owning one is worked out from the save (the project that gives it is finished): nothing to keep in step.

export function ownsAmbiance(save: FarmSave, id: AmbianceId): boolean {
  const project = ambiance(id).project;
  return project === undefined || save.projectsDone.includes(project);
}

/** What the farm wears now: its choice if it still owns it, else the default. */
export function currentAmbiance(save: FarmSave): AmbianceId {
  const id = save.ambiance ?? DEFAULT_AMBIANCE;
  return ownsAmbiance(save, id) ? id : DEFAULT_AMBIANCE;
}

/** false when the ambiance is not owned (nothing changes). */
export function wearAmbiance(save: FarmSave, id: AmbianceId): boolean {
  if (!ownsAmbiance(save, id)) return false;
  if (id === DEFAULT_AMBIANCE) delete save.ambiance;
  else save.ambiance = id;
  return true;
}

/** The ambiances owned and not announced yet (the default never is), in the catalogue's order. */
export function unannouncedAmbiances(save: FarmSave): AmbianceId[] {
  return AMBIANCES.filter((a) => a.id !== DEFAULT_AMBIANCE && ownsAmbiance(save, a.id) && !(save.ambiancesSeen ?? []).includes(a.id)).map((a) => a.id);
}

export function markAmbiancesAnnounced(save: FarmSave, ids: readonly AmbianceId[]): void {
  save.ambiancesSeen = [...new Set([...(save.ambiancesSeen ?? []), ...ids])];
}
