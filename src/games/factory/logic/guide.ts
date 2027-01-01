import { leadsTo, type Piece } from './layout';
import { isDone, type FactoryState } from './progress';

// The guide of a new game: a few minutes that go through every place that matters (a contract, a new machine, the
// docks and the hold, the reactor, a new ore), each step done by the player's own gesture. Then the idle game begins.
// Each step passed is kept in the milestones, so the guide never goes back, and a game saved before it has none.

export type GuideStep = 'build' | 'contract' | 'press' | 'placePress' | 'hold' | 'reactor' | 'cuprine';

const STEPS: GuideStep[] = ['build', 'contract', 'press', 'placePress', 'hold', 'reactor', 'cuprine'];

/** Whether a step is done in the game as it stands. The hold is seen once its tab was opened (see seeHold). */
function isPassed(state: FactoryState, step: GuideStep): boolean {
  switch (step) {
    case 'build': return firstChain(state.rooms[0]?.pieces ?? []) || state.milestones.contract1 !== undefined;
    case 'contract': return state.milestones.contract1 !== undefined;
    case 'press': return isDone(state, 'press');
    case 'placePress': return state.rooms.some((room) => pressAtWork(room.pieces));
    case 'hold': return false;
    case 'reactor': return isDone(state, 'reactor:1');
    case 'cuprine': return isDone(state, 'cuprine');
  }
}

/** The step to do now, null once the guide is over or in a game that never had it. Read only. */
export function guideStep(state: FactoryState): GuideStep | null {
  if (state.milestones.guide === undefined || state.milestones.guideDone !== undefined) return null;
  return STEPS.find((step) => state.milestones[`guide:${step}`] === undefined) ?? null;
}

/** Marks the steps the game has passed. Returns true when the guide just ended. */
export function advanceGuide(state: FactoryState, now: number): boolean {
  for (let step = guideStep(state); step && isPassed(state, step); step = guideStep(state)) state.milestones[`guide:${step}`] = now;
  if (state.milestones.guide === undefined || state.milestones.guideDone !== undefined || guideStep(state) !== null) return false;
  state.milestones.guideDone = now;
  return true;
}

/** The hold tab was opened: its step is passed when it is the one to do. */
export function seeHold(state: FactoryState, now: number): void {
  if (guideStep(state) === 'hold') state.milestones['guide:hold'] = now;
}

/** Drill, smelter and shipping dock joined in that order. */
export function firstChain(pieces: Piece[]): boolean {
  return pieces.some((piece) => piece.type === 'drill' && leadsTo(pieces, piece, 'smelter'))
    && pieces.some((piece) => piece.type === 'smelter' && leadsTo(pieces, piece, 'hatchOut'));
}

/** A press fed with ingots, from the hold or from a smelter, that sends its plates to the hold. */
export function pressAtWork(pieces: Piece[]): boolean {
  return pieces.some((piece) => piece.type === 'press' && leadsTo(pieces, piece, 'hatchOut'))
    && pieces.some((piece) => (piece.type === 'hatchIn' || piece.type === 'smelter') && leadsTo(pieces, piece, 'press'));
}
