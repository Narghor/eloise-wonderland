import { readGame, writeGame } from '../../save';
import { HIVE_PRESETS, isHiveLevel, isHiveSettings, neighbours, newHiveState, setPile, type HiveLevel, type HiveSettings, type HiveState } from './hiveLogic';

const GAME_ID = 'hive';

/**
 * The rules a hive is played with. Hives begun with the older rules (1 to 3: levels with a goal,
 * honey, stars) are dropped: Flo agreed, 20/12/2026, along with the count of golden hives.
 */
const RULES = 4;

export interface CurrentHive {
  settings: HiveSettings;
  level: HiveLevel;
  /** Piles set, in order: [offered pile, cell]. The hive is rebuilt by setting them again. */
  moves: [number, number][];
  /** Tiles flown so far, for the menu (the hive itself replays from the moves). */
  score: number;
  rules: typeof RULES;
}

export interface HiveSave {
  /** The settings shown in the menu, for the next hive. */
  settings: HiveSettings;
  /** Best score (tiles flown) by setting, keyed by settingsKey. */
  records: Record<string, number>;
  current: CurrentHive | null;
}

export function loadHive(): HiveSave {
  const raw = readGame(GAME_ID);
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const records: Record<string, number> = {};
  if (typeof data.records === 'object' && data.records !== null) {
    for (const [key, value] of Object.entries(data.records)) if (/^\d+-\d+$/.test(key) && isCount(value)) records[key] = value;
  }
  return {
    settings: isHiveSettings(data.settings) ? { ...data.settings } : { ...HIVE_PRESETS[1].settings },
    records,
    current: isCurrent(data.current) ? data.current : null,
  };
}

export function saveHive(save: HiveSave): void {
  writeGame(GAME_ID, save);
}

export function newCurrent(settings: HiveSettings, level: HiveLevel): CurrentHive {
  return { settings: { ...settings }, level, moves: [], score: 0, rules: RULES };
}

/** The hive as the saved moves left it. */
export function replayHive(current: CurrentHive): HiveState {
  const around = neighbours(current.level);
  const state = newHiveState(current.level);
  for (const [offer, cell] of current.moves) setPile(current.level, state, around, offer, cell);
  return state;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCurrent(value: unknown): value is CurrentHive {
  if (typeof value !== 'object' || value === null) return false;
  const current = value as Record<string, unknown>;
  return (
    current.rules === RULES &&
    isHiveSettings(current.settings) &&
    isHiveLevel(current.level) &&
    isCount(current.score) &&
    Array.isArray(current.moves) &&
    current.moves.every((move) => Array.isArray(move) && move.length === 2 && move.every(isCount))
  );
}
