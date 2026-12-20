import { readGame, writeGame } from '../../save';
import { isDifficulty, type Difficulty } from '../../difficulty';
import { isDayKey } from '../../daily/daily';
import { BUS_SKINS, isBusSkin, type BusSkin } from './busArt';
import { EMPTY, ROAD, buildPicture, cutRoad, type BusLevel, type BusPicture, type FlowState, type QueuedBus, type RoadBus } from './busLogic';
import { busModel } from './busPatterns';
import { isRoadPlan, type RoadPlan } from './busRoad';

const GAME_ID = 'bus';

/** A level as saved: the picture is rebuilt from its pixel model (a drawing or a pattern). */
export interface SavedLevel {
  modelId: string;
  scale: number;
  plan: RoadPlan;
  roadCap: number;
  queues: QueuedBus[][];
}

export interface SavedState {
  /** One character per cell: '0'-'9' the colour of the person there, '.' nobody, '#' the road. */
  cells: string;
  queues: QueuedBus[][];
  road: RoadBus[];
  roadCap: number;
  idle: number;
  nextId: number;
}

export interface CurrentRide {
  number: number;
  difficulty: Difficulty;
  level: SavedLevel;
  state: SavedState;
  /** Traffic jams so far (lives lost). */
  jams: number;
  /** Day of the daily challenge this level is. */
  challenge?: string;
}

export interface BusSave {
  difficulty: Difficulty;
  ridesDone: number;
  /** Best grade per difficulty, 0 when never finished. */
  bestStars: number[];
  /** Buses go twice as fast. */
  fast: boolean;
  /** The look of the buses, among the ones won. */
  skin: BusSkin;
  current: CurrentRide | null;
  /** The next level, made in advance (in the background) for this difficulty. */
  next: { difficulty: Difficulty; level: SavedLevel } | null;
}

export function loadBus(): BusSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const best = Array.isArray(data.bestStars) ? data.bestStars : [];
  return {
    difficulty: isDifficulty(data.difficulty) ? data.difficulty : 0,
    ridesDone: isCount(data.ridesDone) ? data.ridesDone : 0,
    bestStars: [0, 1, 2, 3, 4].map((index) => ([0, 1, 2, 3].includes(best[index]) ? (best[index] as number) : 0)),
    fast: data.fast === true,
    skin: isBusSkin(data.skin) ? data.skin : 'classic',
    current: isCurrent(data.current) ? data.current : null,
    next: isNext(data.next) ? data.next : null,
  };
}

export function saveBus(save: BusSave): void {
  writeGame(GAME_ID, save);
}

/** Skins are won by finishing levels. */
export function skinWon(save: BusSave, skin: BusSkin): boolean {
  return save.ridesDone >= (BUS_SKINS.find((entry) => entry.id === skin)?.unlock ?? Infinity);
}

/** The skin the buses wear: the chosen one, if it is won. */
export function activeSkin(save: BusSave): BusSkin {
  return skinWon(save, save.skin) ? save.skin : 'classic';
}

export function levelOf(saved: SavedLevel): BusLevel {
  const picture = cutRoad(buildPicture(busModel(saved.modelId)!, saved.scale), saved.plan);
  return { picture, queues: saved.queues, roadCap: saved.roadCap, plan: saved.plan };
}

export function savedLevel(level: BusLevel, scale: number): SavedLevel {
  return { modelId: level.picture.modelId, scale, plan: level.plan, roadCap: level.roadCap, queues: level.queues };
}

export function stateOf(saved: SavedState): FlowState {
  return {
    cells: [...saved.cells].map((char) => (char === '.' ? EMPTY : char === '#' ? ROAD : char.charCodeAt(0) - 48)),
    queues: saved.queues.map((queue) => queue.map((bus) => ({ ...bus }))),
    road: saved.road.map((bus) => ({ ...bus })),
    roadCap: saved.roadCap,
    idle: saved.idle,
    nextId: saved.nextId,
  };
}

export function savedState(state: FlowState): SavedState {
  return {
    cells: state.cells.map((cell) => (cell === EMPTY ? '.' : cell === ROAD ? '#' : String.fromCharCode(48 + cell))).join(''),
    queues: state.queues.map((queue) => queue.map((bus) => ({ ...bus }))),
    road: state.road.map((bus) => ({ ...bus })),
    roadCap: state.roadCap,
    idle: state.idle,
    nextId: state.nextId,
  };
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isQueues(value: unknown, colors: number): value is QueuedBus[][] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (queue) =>
        Array.isArray(queue) &&
        queue.every(
          (bus) =>
            typeof bus === 'object' &&
            bus !== null &&
            isCount(bus.color) &&
            bus.color < colors &&
            isCount(bus.seats) &&
            bus.seats > 0 &&
            (bus.hidden === undefined || typeof bus.hidden === 'boolean'),
        ),
    )
  );
}

/** A saved level that can be rebuilt: its picture, or null. */
function pictureOfLevel(value: unknown): BusPicture | null {
  if (typeof value !== 'object' || value === null) return null;
  const level = value as Record<string, unknown>;
  if (typeof level.modelId !== 'string') return null;
  const model = busModel(level.modelId);
  if (!model || !isCount(level.scale) || (level.scale as number) < 1 || (level.scale as number) > 4) return null;
  const picture = buildPicture(model, level.scale as number);
  const ok =
    isRoadPlan(level.plan, picture.width, picture.height) && isCount(level.roadCap) && isQueues(level.queues, picture.colors.length);
  return ok ? picture : null;
}

function isNext(value: unknown): value is BusSave['next'] {
  if (typeof value !== 'object' || value === null) return false;
  const next = value as Record<string, unknown>;
  return isDifficulty(next.difficulty) && pictureOfLevel(next.level) !== null;
}

function isCurrent(value: unknown): value is CurrentRide {
  if (typeof value !== 'object' || value === null) return false;
  const ride = value as Record<string, unknown>;
  const state = ride.state as Record<string, unknown> | undefined;
  const picture = pictureOfLevel(ride.level);
  if (!picture || !state) return false;
  const colors = picture.colors.length;
  return (
    isCount(ride.number) &&
    isDifficulty(ride.difficulty) &&
    isCount(ride.jams) &&
    (ride.challenge === undefined || isDayKey(ride.challenge)) &&
    typeof state.cells === 'string' &&
    state.cells.length === picture.cells.length &&
    [...state.cells].every((char) => char === '.' || char === '#' || (char.charCodeAt(0) - 48 >= 0 && char.charCodeAt(0) - 48 < colors)) &&
    isQueues(state.queues, colors) &&
    Array.isArray(state.road) &&
    state.road.every((bus) => typeof bus === 'object' && bus !== null && isCount(bus.id) && isCount(bus.color) && bus.color < colors && isCount(bus.left) && isCount(bus.pos)) &&
    isCount(state.roadCap) &&
    isCount(state.idle) &&
    isCount(state.nextId)
  );
}
