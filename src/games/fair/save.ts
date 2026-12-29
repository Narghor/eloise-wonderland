import { readGame, writeGame } from '../../save';
import { GAINS_PER_LEVEL, SYMBOLS, STAND_IDS, TALENT_IDS, UPGRADE_IDS, type StandId, type TalentId } from './config';
import { FAIR_VERSION, type FairState, type JournalEntry, type JournalKind, type Season } from './logic/state';
import { cellCount, ticketAverage, type Lot, type Ticket, type TicketDraw, type Wagon } from './logic/tickets';
import type { TrioCell } from './logic/trio';

// -----------------------------------------------
// THE 'fair' BLOCK OF THE SITE SAVE, ITS BACKUP, EXPORT AND IMPORT
// -----------------------------------------------
// Read defensively: anything unknown or broken is dropped, never trusted. FAIR_VERSION goes up with each change of
// shape, with its migration in `readFair`. Every save also writes a backup under its own key: if the site save is
// lost or unreadable, the game comes back from it.
//
// Version 1 to 2: the robot no longer works while the game is closed. Its stock not yet collected is paid at its
// average (the player keeps what it had earned), the night shift talent becomes the lynx eye, the last tick goes.

const GAME_ID = 'fair';
const BACKUP_KEY = 'mini-jeux.fair.backup';
const FILE_APP = 'grattelune';
/** The game was called Gratte-Manège first: its exported files are still read. */
const OLD_FILE_APPS = ['gratte-manege'];

export interface Loaded {
  state: FairState;
  /** The site save had no readable game: it came back from the backup. */
  fromBackup: boolean;
}

/** The saved game, from the site save or else from the backup; null when there is neither (a new player). */
export function loadFair(): Loaded | null {
  const main = readFair(readGame(GAME_ID));
  if (main) return { state: main, fromBackup: false };
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    const backup = raw === null ? null : readFair(JSON.parse(raw));
    if (backup) return { state: backup, fromBackup: true };
  } catch {
    // An unreadable backup is no backup.
  }
  return null;
}

/** Saves the game and its backup. False when the browser refused (storage full or blocked). */
export function saveFair(state: FairState): boolean {
  try {
    writeGame(GAME_ID, state);
    localStorage.setItem(BACKUP_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportFair(state: FairState): void {
  download(`grattelune-sauvegarde-${today()}.json`, { app: FILE_APP, exportedAt: new Date().toISOString(), state });
}

/** The game in a file exported by exportFair. Throws an Error with a player-facing message. */
export async function importFair(file: File): Promise<FairState> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("Ce fichier n'est pas une sauvegarde lisible.");
  }
  const data = asRecord(parsed);
  const known = data.app === FILE_APP || OLD_FILE_APPS.includes(String(data.app));
  if (!known) throw new Error("Ce fichier n'est pas une sauvegarde de Grattelune.");
  const state = readFair(data.state);
  if (!state) throw new Error('Cette sauvegarde est abîmée ou vient d’une version plus récente.');
  return state;
}

/** The journal, with readable dates, to compare with the simulator. */
export function exportJournal(state: FairState): void {
  const entries = state.journal.map((entry) => ({
    date: new Date(entry.t).toISOString(),
    kind: entry.kind,
    text: entry.text,
    ...(entry.playMs !== undefined ? { playMinutes: Math.round(entry.playMs / 6000) / 10 } : {}),
  }));
  download(`grattelune-journal-${today()}.json`, {
    app: FILE_APP,
    exportedAt: new Date().toISOString(),
    season: state.season.number,
    starsEarned: state.starsEarned,
    talents: state.talents,
    stats: state.stats,
    playMinutes: Math.round(state.stats.playMs / 6000) / 10,
    entries,
  });
}

function download(name: string, content: unknown): void {
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// -----------------------------------------------
// DEFENSIVE READING
// -----------------------------------------------

/** A saved game, or null when it cannot be read (missing, broken, or from a newer version of the game). */
export function readFair(raw: unknown): FairState | null {
  const data = asRecord(raw);
  const version = data.version;
  if (!isCount(version) || version < 1 || version > FAIR_VERSION) return null;
  const season = readSeason(data.season);
  if (!season || typeof data.createdAt !== 'number') return null;
  const stats = asRecord(data.stats);
  const current = readTicket(data.current);
  const talentIds = asArray(data.talents).map((id) => (version < 2 && id === 'nightShift' ? 'lynx' : id));
  return {
    version: FAIR_VERSION,
    createdAt: data.createdAt,
    coins: count(data.coins) + (version < 2 ? robotStockOfVersion1(asRecord(data.season)) : 0),
    season,
    golden: asArray(data.golden).flatMap((t) => {
      const ticket = readTicket(t);
      return ticket && ticket.golden ? [ticket] : [];
    }),
    current,
    stars: count(data.stars),
    starsEarned: count(data.starsEarned),
    talents: unique(talentIds.filter((id): id is TalentId => isOneOf(id, TALENT_IDS))),
    nextTicketId: Math.max(1, count(data.nextTicketId)),
    journal: asArray(data.journal).flatMap(readJournalEntry),
    stats: { handTickets: count(stats.handTickets), goldenTickets: count(stats.goldenTickets), bestWin: count(stats.bestWin), playMs: count(stats.playMs) },
    seen: unique(asArray(data.seen).filter((key): key is string => typeof key === 'string')),
  };
}

function readSeason(raw: unknown): Season | null {
  const data = asRecord(raw);
  if (!isCount(data.number) || data.number < 1 || typeof data.startedAt !== 'number') return null;
  const stands = unique(asArray(data.stands).filter((id): id is StandId => isOneOf(id, STAND_IDS)));
  if (!stands.includes('trio')) stands.unshift('trio');
  const savedUpgrades = asRecord(data.upgrades);
  const upgrades = { scraper: 0, luck: 0, gains: 0, robots: 0 };
  for (const id of UPGRADE_IDS) upgrades[id] = count(savedUpgrades[id]);
  const robotData = asRecord(data.robot);
  // Version 1 had a stock instead of a progress: the robot stays, its ticket under way starts over.
  const robot =
    isOneOf(robotData.stand, STAND_IDS) && stands.includes(robotData.stand)
      ? { stand: robotData.stand, progress: isAmount(robotData.progress) ? Math.min(1, robotData.progress) : 0 }
      : null;
  return {
    number: data.number,
    startedAt: data.startedAt,
    stands,
    upgrades,
    robot,
    gauge: isAmount(data.gauge) ? Math.min(1, data.gauge) : 0,
    spent: count(data.spent),
    earned: count(data.earned),
    streak: count(data.streak),
  };
}

function readTicket(raw: unknown): Ticket | null {
  const data = asRecord(raw);
  if (!isCount(data.id) || !isOneOf(data.stand, STAND_IDS)) return null;
  const stand = data.stand;
  const draw = readDraw(stand, data.draw);
  if (!draw) return null;
  const cells = cellCount(stand);
  const opened = asArray(data.opened);
  const placed = asArray(data.placed);
  const ticket: Ticket = {
    id: data.id,
    stand,
    golden: data.golden === true,
    times: typeof data.times === 'number' && data.times > 0 ? data.times : 1,
    draw,
    sparkAt: isCount(data.sparkAt) && data.sparkAt < cells ? data.sparkAt : null,
    placed: Array.from({ length: cells }, (_, i) => (isTrioCell(placed[i]) ? placed[i] : null)),
    opened: Array.from({ length: cells }, (_, i) => opened[i] === true),
    openedCount: 0,
    cashed: data.cashed === true,
    thrown: data.thrown === true,
    trapped: data.trapped === true,
  };
  ticket.openedCount = Math.min(cells, Math.max(count(data.openedCount), ticket.opened.filter(Boolean).length));
  return ticket;
}

function readDraw(stand: StandId, raw: unknown): TicketDraw | null {
  const data = asRecord(raw);
  if (stand === 'trio' && data.kind === 'trio') {
    const symbols = asArray(data.symbols).filter(isTrioCell);
    if (symbols.length !== cellCount('trio') || !isCount(data.payout)) return null;
    const winner = isOneOf(data.winner, SYMBOLS) ? data.winner : null;
    return { kind: 'trio', symbols, winner, payout: winner ? data.payout : 0, teases: data.teases === true };
  }
  if (stand === 'mult' && data.kind === 'mult') {
    const lots = asArray(data.lots).filter((lot): lot is Lot => lot === 'trap' || isCount(lot));
    if (lots.length !== cellCount('mult') - 1 || !isCount(data.multiplier) || !isCount(data.payout)) return null;
    return { kind: 'mult', lots, multiplier: data.multiplier, payout: data.payout };
  }
  if (stand === 'train' && data.kind === 'train') {
    const wagons = asArray(data.wagons).filter((w): w is Wagon => w === 'ghost' || isCount(w));
    if (wagons.length !== cellCount('train')) return null;
    return { kind: 'train', wagons, secondChance: data.secondChance === true };
  }
  return null;
}

const JOURNAL_KINDS: JournalKind[] = ['visit', 'stand', 'robot', 'talent', 'season'];

function readJournalEntry(raw: unknown): JournalEntry[] {
  const data = asRecord(raw);
  if (typeof data.t !== 'number' || !isOneOf(data.kind, JOURNAL_KINDS) || typeof data.text !== 'string') return [];
  const entry: JournalEntry = { t: data.t, kind: data.kind, text: data.text };
  if (isCount(data.playMs)) entry.playMs = data.playMs;
  return [entry];
}

/** Version 1: confettis of the robot's stock not yet collected, at the average of its stand. */
function robotStockOfVersion1(season: Record<string, unknown>): number {
  const robot = asRecord(season.robot);
  if (!isOneOf(robot.stand, STAND_IDS) || !isAmount(robot.stock)) return 0;
  const upgrades = asRecord(season.upgrades);
  const luck = count(upgrades.luck);
  const gainsTimes = 1 + GAINS_PER_LEVEL * count(upgrades.gains);
  return Math.max(0, Math.round(Math.floor(robot.stock) * ticketAverage(robot.stand, luck).careful * gainsTimes));
}

function isTrioCell(value: unknown): value is TrioCell {
  return value === 'trap' || isOneOf(value, SYMBOLS);
}

function unique<T>(list: T[]): T[] {
  const result: T[] = [];
  for (const item of list) {
    if (!result.includes(item)) result.push(item);
  }
  return result;
}

function count(value: unknown): number {
  return isCount(value) ? value : 0;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function isOneOf<T extends string>(value: unknown, ids: readonly T[]): value is T {
  return typeof value === 'string' && (ids as readonly string[]).includes(value);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

/** A finite number of zero or more, fractions allowed (the robot's stock, the gauge). */
function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
