import { STEPS_PER_SECOND } from '../data/machines';
import { OFFLINE_HOURS } from '../data/progress';
import type { FactoryState } from './progress';
import type { RoomSimulation } from './simulation';

export const STEP_MS = 1000 / STEPS_PER_SECOND;
const OFFLINE_MS = OFFLINE_HOURS * 3_600_000;

/** Steps to play to reach `now`. Time beyond the cap is dropped, and so is a clock gone backwards. */
export function stepsDue(state: FactoryState, now: number): number {
  if (now < state.playedUntil) state.playedUntil = now;
  if (now - state.playedUntil > OFFLINE_MS) state.playedUntil = now - OFFLINE_MS;
  return Math.floor((now - state.playedUntil) / STEP_MS);
}

/** Plays steps that are due; `playedUntil` moves with them, so stopping anywhere loses nothing. */
export function playSteps(state: FactoryState, simulation: RoomSimulation, count: number): void {
  for (let i = 0; i < count; i++) simulation.step();
  state.playedUntil += count * STEP_MS;
}
