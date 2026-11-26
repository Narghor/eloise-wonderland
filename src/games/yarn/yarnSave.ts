import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isPoints, isYarnLevel, type Point, type YarnLevel } from './yarnLogic';

const GAME_ID = 'yarn';

export interface CurrentBasket {
  number: number;
  difficulty: Difficulty;
  level: YarnLevel;
  /** Where each ball is now, in [0, 1] across the board. */
  balls: Point[];
  /** Balls moved so far. */
  moves: number;
}

export interface YarnSave {
  difficulty: Difficulty;
  basketsDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  current: CurrentBasket | null;
}

export function loadYarn(): YarnSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    basketsDone: isCount(data.basketsDone) ? data.basketsDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    current: isCurrent(data.current) ? data.current : null,
  };
}

export function saveYarn(save: YarnSave): void {
  writeGame(GAME_ID, save);
}

/** Few moves earn the stars: up to one and a half per ball for 3, two and a half for 2. */
export function starLimits(balls: number): [number, number] {
  return [Math.ceil(balls * 1.5), Math.ceil(balls * 2.5)];
}

export function starsFor(moves: number, balls: number): number {
  const [three, two] = starLimits(balls);
  return moves <= three ? 3 : moves <= two ? 2 : 1;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentBasket {
  if (typeof value !== 'object' || value === null) return false;
  const basket = value as Record<string, unknown>;
  return (
    isYarnLevel(basket.level) &&
    isCount(basket.number) &&
    isDifficulty(basket.difficulty) &&
    isCount(basket.moves) &&
    isPoints(basket.balls, basket.level.start.length)
  );
}
