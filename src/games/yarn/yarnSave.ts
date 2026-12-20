import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { isPoints, isYarnLevel, type Point, type YarnLevel } from './yarnLogic';

const GAME_ID = 'yarn';

export interface CurrentBasket {
  number: number;
  difficulty: Difficulty;
  level: YarnLevel;
  /** Where each ball is now, in [0, 1] across the board. */
  balls: Point[];
  /** Seconds spent untangling, counted from the first ball touched, only while the basket is on screen. */
  seconds: number;
  /** Day of the daily challenge this basket is. */
  challenge?: string;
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
    current: isCurrent(data.current) ? withClock(data.current) : null,
  };
}

export function saveYarn(save: YarnSave): void {
  writeGame(GAME_ID, save);
}

/** Quick hands earn the stars: seconds allowed for 3 stars, then for 2, by the number of balls. */
export function starLimits(balls: number): [number, number] {
  return [30 + balls * 12, 60 + balls * 25];
}

export function starsFor(seconds: number, balls: number): number {
  const [three, two] = starLimits(balls);
  return seconds <= three ? 3 : seconds <= two ? 2 : 1;
}

/** 75 -> "1:15". */
export function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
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
    (basket.challenge === undefined || isDayKey(basket.challenge)) &&
    isPoints(basket.balls, basket.level.start.length)
  );
}

/** Baskets saved when moves were counted get a clock starting at zero. */
function withClock(basket: CurrentBasket): CurrentBasket {
  const seconds = (basket as unknown as Record<string, unknown>).seconds;
  const { moves: _moves, ...rest } = basket as CurrentBasket & { moves?: unknown };
  return { ...rest, seconds: typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 ? seconds : 0 };
}
