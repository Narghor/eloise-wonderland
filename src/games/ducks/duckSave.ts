import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { DUCK_GEN, isDuckLevel, type DuckLevel } from './duckLogic';
import { GONE, afterTap, tracksOf } from './duckSlide';

const GAME_ID = 'ducks';

export interface CurrentMeadow {
  number: number;
  difficulty: Difficulty;
  level: DuckLevel;
  /** Families tapped so far, in order: replayed from the start to know where everyone is. */
  taps: number[];
  /** Taps taken back, and meadows started over (they cost stars). */
  takeBacks: number;
  /** Day of the daily challenge this meadow is. */
  challenge?: string;
}

export interface DuckSave {
  difficulty: Difficulty;
  meadowsDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentMeadow | null;
  /** The next meadow, made in advance (in the background) for this difficulty, with the tiers of `gen`. */
  next: { difficulty: Difficulty; level: DuckLevel; gen: number } | null;
}

export function loadDucks(): DuckSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    meadowsDone: isCount(data.meadowsDone) ? data.meadowsDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
    next: isNext(data.next) ? data.next : null,
  };
}

export function saveDucks(save: DuckSave): void {
  writeGame(GAME_ID, save);
}

/** Each take-back (one tap undone, or the meadow started over) costs a star: 3, 2, then 1. */
export function starsFor(takeBacks: number): number {
  return Math.max(1, 3 - takeBacks);
}

/** Where every family stands after the taps (GONE once at the pond), or null if a tap does nothing. */
export function placesAfter(level: DuckLevel, taps: readonly number[]): number[] | null {
  const tracks = tracksOf(level.families, level.cols, level.rows);
  let places = level.families.map(() => 0);
  for (const f of taps) {
    if (!Number.isInteger(f) || f < 0 || f >= places.length) return null;
    const next = afterTap(tracks, places, f, level.cols * level.rows);
    if (!next) return null;
    places = next;
  }
  return places;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isNext(value: unknown): value is DuckSave['next'] {
  if (typeof value !== 'object' || value === null) return false;
  const next = value as Record<string, unknown>;
  return next.gen === DUCK_GEN && isDifficulty(next.difficulty) && isDuckLevel(next.level);
}

function isCurrent(value: unknown): value is CurrentMeadow {
  if (typeof value !== 'object' || value === null) return false;
  const meadow = value as Record<string, unknown>;
  if (!isDuckLevel(meadow.level) || !Array.isArray(meadow.taps)) return false;
  const places = placesAfter(meadow.level, meadow.taps as number[]);
  return (
    places !== null &&
    places.some((place) => place !== GONE) &&
    isCount(meadow.number) &&
    isDifficulty(meadow.difficulty) &&
    isCount(meadow.takeBacks) &&
    (meadow.challenge === undefined || isDayKey(meadow.challenge))
  );
}
