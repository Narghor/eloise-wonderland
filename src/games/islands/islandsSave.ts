import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { isIslandsLevel, type IslandsLevel } from './islandsLogic';

const GAME_ID = 'islands';

/** Mistakes allowed: the last one sends the archipelago back to empty. */
export const ISLANDS_LIVES = 3;

export interface CurrentArchipelago {
  number: number;
  difficulty: Difficulty;
  level: IslandsLevel;
  /** Bridges placed: [island a, island b, 1 or 2]. */
  bridges: [number, number, number][];
  /** Wrong bridges tried since the last reset. */
  mistakes: number;
  /** Times the archipelago was emptied after the last mistake allowed. */
  resets: number;
  /** Day of the daily challenge this archipelago is. */
  challenge?: string;
}

export interface IslandsSave {
  difficulty: Difficulty;
  archipelagosDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentArchipelago | null;
}

export function loadIslands(): IslandsSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    archipelagosDone: isCount(data.archipelagosDone) ? data.archipelagosDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
  };
}

export function saveIslands(save: IslandsSave): void {
  writeGame(GAME_ID, save);
}

/** No mistake: 3 stars, one less per mistake; 1 star once the archipelago was emptied. */
export function starsFor(mistakes: number, resets: number): number {
  return resets > 0 ? 1 : Math.max(1, 3 - mistakes);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentArchipelago {
  if (typeof value !== 'object' || value === null) return false;
  const current = value as Record<string, unknown>;
  return (
    isIslandsLevel(current.level) &&
    isCount(current.number) &&
    isDifficulty(current.difficulty) &&
    isCount(current.mistakes) &&
    isCount(current.resets) &&
    Array.isArray(current.bridges) &&
    current.bridges.every((entry) => Array.isArray(entry) && entry.length === 3 && entry.every(Number.isInteger)) &&
    (current.challenge === undefined || isDayKey(current.challenge))
  );
}
