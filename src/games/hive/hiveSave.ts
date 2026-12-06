import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isHiveLevel, neighbours, newHiveState, setPile, type HiveLevel, type HiveRules, type HiveState } from './hiveLogic';

const GAME_ID = 'hive';

export interface CurrentHive {
  number: number;
  difficulty: Difficulty;
  level: HiveLevel;
  /** Piles set, in order: [offered pile, cell]. The hive is rebuilt by setting them again. */
  moves: [number, number][];
  /** The rules the hive was begun with; missing in hives begun before rules 2 (they replay with rules 1). */
  rules?: HiveRules;
}

export interface HiveSave {
  difficulty: Difficulty;
  hivesDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentHive | null;
}

export function loadHive(): HiveSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    hivesDone: isCount(data.hivesDone) ? data.hivesDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
  };
}

export function saveHive(save: HiveSave): void {
  writeGame(GAME_ID, save);
}

/** The hive as the saved moves left it. */
export function replayHive(current: CurrentHive): HiveState {
  const around = neighbours(current.level);
  const state = newHiveState(current.level);
  for (const [offer, cell] of current.moves) setPile(current.level, state, around, offer, cell, rulesOf(current));
  return state;
}

/** The rules a hive is played with. */
export function rulesOf(current: CurrentHive): HiveRules {
  return current.rules === 2 || current.rules === 3 ? current.rules : 1;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentHive {
  if (typeof value !== 'object' || value === null) return false;
  const current = value as Record<string, unknown>;
  return (
    isHiveLevel(current.level) &&
    isCount(current.number) &&
    isDifficulty(current.difficulty) &&
    Array.isArray(current.moves) &&
    current.moves.every((move) => Array.isArray(move) && move.length === 2 && move.every(isCount)) &&
    (current.rules === undefined || current.rules === 1 || current.rules === 2 || current.rules === 3)
  );
}
