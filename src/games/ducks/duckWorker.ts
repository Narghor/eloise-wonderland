// Makes the next meadow in the background: a tricky one takes a few seconds to find.
import { DUCK_TIERS, generateDucks, type DuckLevel } from './duckLogic';
import type { Difficulty } from '../../difficulty';

export interface NextRequest {
  difficulty: Difficulty;
  seed: number;
}

export interface NextMeadow {
  difficulty: Difficulty;
  level: DuckLevel;
}

self.onmessage = (event: MessageEvent<NextRequest>) => {
  const { difficulty, seed } = event.data;
  const answer: NextMeadow = { difficulty, level: generateDucks(DUCK_TIERS[difficulty], seed) };
  self.postMessage(answer);
};
