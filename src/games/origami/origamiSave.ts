import { readGame, writeGame } from '../../save';
import { isDayKey } from '../../daily/daily';
import { MODELS } from './origamiModels';

const GAME_ID = 'origami';

/** Today's challenge: the model to fold, chosen once so a reload keeps it. */
export interface OrigamiChallenge {
  day: string;
  model: string;
}

export interface OrigamiSave {
  /** Times each model was folded. */
  folded: Record<string, number>;
  /** The daily challenge not folded yet. */
  challenge?: OrigamiChallenge;
}

export function loadOrigami(): OrigamiSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const folded: Record<string, number> = {};
  const counts = typeof data.folded === 'object' && data.folded !== null ? (data.folded as Record<string, unknown>) : {};
  for (const m of MODELS) {
    const n = counts[m.id];
    if (Number.isInteger(n) && (n as number) > 0) folded[m.id] = n as number;
  }
  const challenge = isChallenge(data.challenge) ? data.challenge : undefined;
  return challenge ? { folded, challenge } : { folded };
}

export function saveOrigami(save: OrigamiSave): void {
  writeGame(GAME_ID, save);
}

function isChallenge(value: unknown): value is OrigamiChallenge {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return isDayKey(candidate.day) && MODELS.some((m) => m.id === candidate.model);
}
