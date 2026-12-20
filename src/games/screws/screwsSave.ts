import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { isScrewsLevel, newScrewsState, takeScrew, type ScrewsLevel, type ScrewsState } from './screwsLogic';

const GAME_ID = 'screws';

export interface CurrentBoard {
  number: number;
  difficulty: Difficulty;
  level: ScrewsLevel;
  /** Screws taken out, in order: the board is rebuilt by playing them again. */
  taps: number[];
  /** Day of the daily challenge this board is. */
  challenge?: string;
}

export interface ScrewsSave {
  difficulty: Difficulty;
  boardsDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentBoard | null;
}

export function loadScrews(): ScrewsSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    boardsDone: isCount(data.boardsDone) ? data.boardsDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
  };
}

export function saveScrews(save: ScrewsSave): void {
  writeGame(GAME_ID, save);
}

/** The board as the saved taps left it. */
export function replay(board: CurrentBoard): ScrewsState {
  const state = newScrewsState(board.level);
  for (const screw of board.taps) takeScrew(board.level, state, screw);
  return state;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentBoard {
  if (typeof value !== 'object' || value === null) return false;
  const board = value as Record<string, unknown>;
  return (
    isScrewsLevel(board.level) &&
    isCount(board.number) &&
    isDifficulty(board.difficulty) &&
    Array.isArray(board.taps) &&
    board.taps.every((tap) => isCount(tap) && tap < (board.level as ScrewsLevel).screws.length) &&
    (board.challenge === undefined || isDayKey(board.challenge))
  );
}
