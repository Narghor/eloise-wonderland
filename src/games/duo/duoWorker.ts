// Makes the next grid in the background: an Expert grid is the hardest of many tries (about half a second on PC).
import { DUO_TIERS, generateDuo, type DuoPuzzle } from './duoLogic';
import type { Difficulty } from '../../difficulty';

export interface NextRequest {
  difficulty: Difficulty;
  seed: number;
}

export interface NextGrid {
  difficulty: Difficulty;
  puzzle: DuoPuzzle;
}

self.onmessage = (event: MessageEvent<NextRequest>) => {
  const { difficulty, seed } = event.data;
  const answer: NextGrid = { difficulty, puzzle: generateDuo(DUO_TIERS[difficulty], seed) };
  self.postMessage(answer);
};
