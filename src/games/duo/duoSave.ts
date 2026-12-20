import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { DUO_GEN, type DuoPuzzle, type Token } from './duoLogic';

const GAME_ID = 'duo';

export interface CurrentDuo {
  number: number;
  difficulty: Difficulty;
  size: number;
  /** The one solution, row-major: 0 Eloise, 1 the companion. */
  solution: Token[];
  /** The starting tokens, fixed. */
  givens: boolean[];
  /** Tokens put by the player; only right ones are ever kept. */
  placed: boolean[];
  /** Tokens refused since the grid (re)started. */
  mistakes: number;
  /** Day of the daily challenge this grid is. */
  challenge?: string;
}

/** How tokens are put: touching a cell turns it (default), or a pencil is picked first. */
export type DuoMode = 'tap' | 'pencil';

export interface DuoSave {
  difficulty: Difficulty;
  mode: DuoMode;
  gridsDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentDuo | null;
  /** The next grid, made in advance (in the background) for this difficulty, with the tiers of `gen`. */
  next: { difficulty: Difficulty; puzzle: DuoPuzzle; gen: number } | null;
}

export function loadDuo(): DuoSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    mode: data.mode === 'pencil' ? 'pencil' : 'tap',
    gridsDone: isCount(data.gridsDone) ? data.gridsDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
    next: isNext(data.next) ? data.next : null,
  };
}

export function saveDuo(save: DuoSave): void {
  writeGame(GAME_ID, save);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentDuo {
  if (!isGrid(value)) return false;
  const duo = value as unknown as Record<string, unknown>;
  return (
    isCount(duo.number) &&
    isDifficulty(duo.difficulty) &&
    isCount(duo.mistakes) &&
    isFlags(duo.placed, value.size ** 2) &&
    (duo.challenge === undefined || isDayKey(duo.challenge))
  );
}

function isNext(value: unknown): value is DuoSave['next'] {
  if (typeof value !== 'object' || value === null) return false;
  const next = value as Record<string, unknown>;
  return next.gen === DUO_GEN && isDifficulty(next.difficulty) && isGrid(next.puzzle) && typeof (next.puzzle as Record<string, unknown>).hardness === 'number';
}

/** A size, a solution and its given cells, all of the right length. */
function isGrid(value: unknown): value is Pick<DuoPuzzle, 'size' | 'solution' | 'givens'> {
  if (typeof value !== 'object' || value === null) return false;
  const grid = value as Record<string, unknown>;
  const size = grid.size;
  if (!Number.isInteger(size) || (size as number) < 4 || (size as number) > 12 || (size as number) % 2 !== 0) return false;
  const cells = (size as number) ** 2;
  return Array.isArray(grid.solution) && grid.solution.length === cells && grid.solution.every((token) => token === 0 || token === 1) && isFlags(grid.givens, cells);
}

function isFlags(list: unknown, cells: number): list is boolean[] {
  return Array.isArray(list) && list.length === cells && list.every((flag) => typeof flag === 'boolean');
}
