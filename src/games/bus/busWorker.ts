import { BUS_TIERS, generateBus, PATIENT_ATTEMPTS } from './busLogic';
import type { SavedLevel } from './busSave';

// -----------------------------------------------
// BUS BAZAR: THE NEXT LEVEL, MADE IN THE BACKGROUND
// -----------------------------------------------
// Picking a hard level means trying many: done here, while the player plays, so nobody waits.

export interface NextRequest {
  difficulty: number;
  seed: number;
}

export interface NextLevel {
  difficulty: number;
  level: SavedLevel;
}

const scope = self as unknown as Worker;

scope.onmessage = (event: MessageEvent<NextRequest>) => {
  const { difficulty, seed } = event.data;
  const { level, scale } = generateBus(BUS_TIERS[difficulty], seed, PATIENT_ATTEMPTS);
  const ready: NextLevel = {
    difficulty,
    level: { modelId: level.picture.modelId, scale, plan: level.plan, roadCap: level.roadCap, queues: level.queues },
  };
  scope.postMessage(ready);
};
