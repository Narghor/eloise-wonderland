import { mulberry32 } from '../../random';
import { PIXEL_MODELS } from '../../pictures/pixelModels';
import type { PixelModel } from '../../pictures/pixelModel';
import { buildRoad, planOf, roadCells, type Road, type RoadPlan, type RoadShape, type RoadSpot } from './busRoad';
import { isPattern, PATTERN_KINDS, patternId, patternModel } from './busPatterns';
import { BUS_MODELS } from './busModels';

// -----------------------------------------------
// BUS BAZAR: THE RULES, WITHOUT ANY SCREEN
// -----------------------------------------------
// A picture is made of a crowd of little people, one per pixel, each of a colour. A road loops by
// it, sometimes all around it, sometimes into it through notches. Buses wait in a few columns below;
// touched, the front bus of a column drives onto the road and goes round and round. Facing each line
// it passes, it takes the first person of that line if they wear its colour, and the next ones too as long
// as they wear it and it has seats. The crowd falls down to fill every hole, like sand. Its number is the seats left: at 0 it drives away. The road holds only a few buses;
// three buses of a colour on the road merge into one. A full road where nobody boards for a whole
// lap is a traffic jam.

export const EMPTY = -1;
/** A cell the road runs over (a notch): nobody stands there, and nobody can be seen across it. */
export const ROAD = -2;

/** The picture to clear: one person per cell, a colour index, EMPTY or ROAD. */
export interface BusPicture {
  modelId: string;
  name: string;
  width: number;
  height: number;
  colors: string[];
  cells: number[];
}

export interface QueuedBus {
  color: number;
  seats: number;
  /** A mystery bus: its colour shows only once it is at the front of its column. */
  hidden?: boolean;
}

export interface RoadBus {
  id: number;
  color: number;
  /** Seats still free. */
  left: number;
  /** Place on the road loop, 0 is where buses come in. */
  pos: number;
}

export interface BusLevel {
  /** The crowd, the road already cut out of it. */
  picture: BusPicture;
  /** Columns of buses waiting, the front first. */
  queues: QueuedBus[][];
  /** Buses the road holds at once at the start. */
  roadCap: number;
  plan: RoadPlan;
}

export interface FlowState {
  cells: number[];
  queues: QueuedBus[][];
  road: RoadBus[];
  roadCap: number;
  /** Ticks since someone last boarded: a full lap of nothing on a full road is a jam. */
  idle: number;
  nextId: number;
}

export type FlowEvent =
  /** `moves`: the people above falling down, from cell to cell. `rank`: 0 for the first to board at this place, then 1, 2… */
  | { kind: 'board'; bus: number; cell: number; color: number; moves: [number, number][]; rank: number }
  | { kind: 'full'; bus: number }
  | { kind: 'merge'; into: number; from: number[] };

export type LaunchRefusal = 'empty' | 'roadFull' | 'entryBusy';

/** Buses keep this many road places between them. */
export const SPACING = 4;

// -----------------------------------------------
// THE ROAD
// -----------------------------------------------

export function roadOf(level: { picture: { width: number; height: number }; plan: RoadPlan }): Road {
  return buildRoad(level.plan, level.picture.width, level.picture.height);
}

/** One step into the crowd for each way of looking (up, left, right, down): column and row moves. */
const STEPS: readonly [number, number][] = [
  [0, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
];

/** The first person facing this road place, or -1. The road itself (a notch) blocks the view. */
export function firstInLine(cells: readonly number[], width: number, height: number, spot: RoadSpot): number {
  if (spot.look < 0) return -1;
  const [dx, dy] = STEPS[spot.look];
  let col = dx === 0 ? spot.line : spot.from;
  let row = dx === 0 ? spot.from : spot.line;
  while (col >= 0 && col < width && row >= 0 && row < height) {
    const cell = cells[row * width + col];
    if (cell === ROAD) return -1;
    if (cell !== EMPTY) return row * width + col;
    col += dx;
    row += dy;
  }
  return -1;
}

/**
 * The person at `cell` boards: everyone above them in their column slides down, all the way, onto
 * the bottom of the picture or the top of a notch. Nobody ever has a free place under them. Returns
 * the moves, from and to, lowest first.
 */
function fall(cells: number[], width: number, cell: number): [number, number][] {
  cells[cell] = EMPTY;
  const moves: [number, number][] = [];
  let hole = cell;
  for (let above = cell - width; above >= 0 && cells[above] !== ROAD; above -= width) {
    if (cells[above] === EMPTY) continue;
    cells[hole] = cells[above];
    cells[above] = EMPTY;
    moves.push([above, hole]);
    hole -= width;
  }
  return moves;
}

/** The picture with the road cut out of it. */
export function cutRoad(picture: BusPicture, plan: RoadPlan): BusPicture {
  const cells = [...picture.cells];
  for (const cell of roadCells(plan, picture.width, picture.height)) cells[cell] = ROAD;
  return { ...picture, cells };
}

// -----------------------------------------------
// PLAY
// -----------------------------------------------

export function startState(level: BusLevel): FlowState {
  return {
    cells: [...level.picture.cells],
    queues: level.queues.map((queue) => queue.map((bus) => ({ ...bus }))),
    road: [],
    roadCap: level.roadCap,
    idle: 0,
    nextId: 1,
  };
}

export function launchRefusal(level: BusLevel, state: FlowState, column: number): LaunchRefusal | null {
  if (!state.queues[column] || state.queues[column].length === 0) return 'empty';
  if (state.road.length >= state.roadCap) return 'roadFull';
  const length = roadOf(level).spots.length;
  if (state.road.some((bus) => bus.pos < SPACING || bus.pos > length - SPACING)) return 'entryBusy';
  return null;
}

/** The front bus of the column drives onto the road; a third bus of a colour merges the three. */
export function launch(_level: BusLevel, state: FlowState, column: number): FlowEvent[] {
  const queued = state.queues[column].shift()!;
  const bus: RoadBus = { id: state.nextId++, color: queued.color, left: queued.seats, pos: 0 };
  state.road.push(bus);
  state.idle = 0;
  const same = state.road.filter((other) => other.color === bus.color);
  if (same.length < 3) return [];
  const [into, ...rest] = same;
  into.left = same.reduce((sum, other) => sum + other.left, 0);
  state.road = state.road.filter((other) => !rest.includes(other));
  return [{ kind: 'merge', into: into.id, from: rest.map((other) => other.id) }];
}

/** Every bus moves one place and takes the people it faces while they wear its colour and it has seats. */
export function step(level: BusLevel, state: FlowState): FlowEvent[] {
  const { width, height } = level.picture;
  const road = roadOf(level);
  const spots = road.spots;
  const events: FlowEvent[] = [];
  let boarded = false;
  for (const bus of state.road) {
    bus.pos = (bus.pos + 1) % spots.length;
    const spot = spots[bus.pos];
    for (let rank = 0; bus.left > 0; rank++) {
      const cell = firstInLine(state.cells, width, height, spot);
      if (cell < 0 || state.cells[cell] !== bus.color) break;
      const moves = fall(state.cells, width, cell);
      bus.left--;
      boarded = true;
      events.push({ kind: 'board', bus: bus.id, cell, color: bus.color, moves, rank });
    }
    if (bus.left <= 0) events.push({ kind: 'full', bus: bus.id });
  }
  if (events.some((event) => event.kind === 'full')) state.road = state.road.filter((bus) => bus.left > 0);
  state.idle = boarded ? 0 : state.idle + 1;
  return events;
}

export function peopleLeft(state: FlowState): number {
  let count = 0;
  for (const cell of state.cells) if (cell >= 0) count++;
  return count;
}

export function isCleared(state: FlowState): boolean {
  return state.cells.every((cell) => cell < 0);
}

/** The road is full and nobody boarded for a whole lap: nothing will ever move again. */
export function isJammed(level: BusLevel, state: FlowState): boolean {
  return state.road.length >= state.roadCap && state.idle >= roadOf(level).spots.length;
}

// -----------------------------------------------
// PICTURES
// -----------------------------------------------

/** The background of the pictures becomes a crowd too: the first of these bright colours (VIVID indexes) the drawing leaves free. */
const BACKGROUND_ORDER = [6, 5, 7, 8, 9, 4, 3, 2, 0];

function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function distance(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/** The crowd's bright colours: hue (or 'white' / 'dark') and the paint. */
const VIVID: readonly { hue: number | 'white' | 'dark'; hex: string }[] = [
  { hue: 'white', hex: '#ffffff' },
  { hue: 'dark', hex: '#3d2c5c' },
  { hue: 352, hex: '#ff3d5a' },
  { hue: 28, hex: '#ff9419' },
  { hue: 50, hex: '#ffd60a' },
  { hue: 130, hex: '#3ed16a' },
  { hue: 178, hex: '#1fc8c0' },
  { hue: 215, hex: '#3a86ff' },
  { hue: 272, hex: '#9a4dff' },
  { hue: 320, hex: '#ff66c4' },
];

function hsl(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

/** How far a model colour is from a bright colour: hue first, white and dark by lightness. */
function vividCost(hex: string, vivid: (typeof VIVID)[number]): number {
  const { h, s, l } = hsl(hex);
  // Very light tones (cream, ivory) read as white whatever their tint.
  if (vivid.hue === 'white') return l > 0.88 ? 0 : s < 0.15 && l > 0.55 ? 10 : 400;
  if (l > 0.88) return 350;
  if (vivid.hue === 'dark') return l < 0.25 ? 0 : s < 0.15 && l <= 0.55 ? 10 : 400;
  if (s < 0.12) return 300;
  const gap = Math.abs(h - vivid.hue);
  return Math.min(gap, 360 - gap);
}

/**
 * Each model colour gets a bright colour of its own, the most colourful ones choosing first, so the
 * crowd is always vivid even when the drawing is in soft tones.
 */
function vividColors(sources: readonly string[]): number[] {
  const order = sources.map((_, i) => i).sort((a, b) => hsl(sources[b]).s - hsl(sources[a]).s);
  const taken = new Map<number, number>();
  const chosen = new Array<number>(sources.length);
  for (const i of order) {
    const ranked = VIVID.map((_, v) => v).sort((a, b) => vividCost(sources[i], VIVID[a]) - vividCost(sources[i], VIVID[b]));
    chosen[i] = ranked.find((v) => !taken.has(v)) ?? ranked[0];
    taken.set(chosen[i], i);
  }
  return chosen;
}

/** A pixel model blown up: each pixel becomes `scale` x `scale` people, in bright colours. Patterns keep their own colours. */
export function buildPicture(model: PixelModel, scale: number): BusPicture {
  const size = model.rows.length;
  const width = size * scale;
  const cells = new Array<number>(width * width);
  if (isPattern(model)) {
    for (let row = 0; row < width; row++) {
      for (let col = 0; col < width; col++) cells[row * width + col] = Number(model.rows[Math.floor(row / scale)][Math.floor(col / scale)]);
    }
    return { modelId: model.id, name: model.name, width, height: width, colors: [...model.colors], cells };
  }
  // Colours too alike in the drawing become one, then each gets its bright paint.
  const sources: string[] = [];
  const sourceOf = (hex: string): number => {
    const near = sources.findIndex((color) => distance(color, hex) < 70);
    if (near >= 0) return near;
    sources.push(hex);
    return sources.length - 1;
  };
  const map = model.colors.map(sourceOf);
  const vivid = vividColors(sources);
  // The background crowd wears a bright colour the drawing does not use, so nothing looks washed out.
  const hasBackground = model.rows.some((row) => row.includes('.'));
  const background = sources.length;
  if (hasBackground) vivid.push(BACKGROUND_ORDER.find((v) => !vivid.includes(v)) ?? 0);
  const used = [...new Set(vivid)];
  const colors = used.map((v) => VIVID[v].hex);
  const indexOf = (source: number) => used.indexOf(vivid[source]);
  for (let row = 0; row < width; row++) {
    for (let col = 0; col < width; col++) {
      const char = model.rows[Math.floor(row / scale)][Math.floor(col / scale)];
      cells[row * width + col] = indexOf(char === '.' ? background : map[Number(char)]);
    }
  }
  return { modelId: model.id, name: model.name, width, height: width, colors, cells };
}

// -----------------------------------------------
// GENERATOR
// -----------------------------------------------

export interface BusTier {
  modelSize: number;
  scale: number;
  roadCap: number;
  columns: number;
  /** Buses for the whole picture, about. */
  buses: number;
  /** The level is kept only if launching the front of a random column wins at most this many of 6 games. */
  maxNaiveWins: number;
  /** 0: buses come in the colours people face; 1: in any colour still needed (harder to order). */
  blind: number;
  /** The road shapes a level of this tier picks from. */
  shapes: readonly RoadShape[];
  /** Pictures with fewer colours (background included) are left out: few colours make it easy. */
  minColors: number;
  /** Share of the waiting buses (not the front ones) that are mystery buses. */
  mystery: number;
  /** Jams the careful player (wiseJams) must suffer for the level to be kept; the most found otherwise. */
  minWiseJams?: number;
  /** The bus's own drawings (busModels.ts, some bigger) and the Expert patterns join the pictures. */
  expertArt?: boolean;
  /** The picture is drawn once per level, on its own dice like the road: the search for a hard level only changes the buses. */
  pictureFirst?: boolean;
  /** Instead of minWiseJams: shares of the levels where the careful player must suffer exactly 1, 2 and 3 jams. */
  wiseJamsMix?: readonly [number, number, number];
  /** The planning game fills the last place of the road with a bus that can fill up in one lap: fewer plans jam, so every picture gets levels. */
  planAhead?: boolean;
}

/** Road shapes. Under the picture with notches; all around it, notches from the bottom or the top; a horseshoe. */
const notch = (side: 'bottom' | 'top', center: number, width: number, depth: number) => ({ side, center, width, depth });
const UNDER_DEEP: RoadShape = { kind: 'under', notches: [notch('bottom', 0.5, 0.2, 0.6)] };
const UNDER_MIDDLE: RoadShape = { kind: 'under', notches: [notch('bottom', 0.5, 0.2, 0.45)] };
const UNDER_LEFT: RoadShape = { kind: 'under', notches: [notch('bottom', 0.32, 0.2, 0.5)] };
const UNDER_RIGHT: RoadShape = { kind: 'under', notches: [notch('bottom', 0.68, 0.2, 0.5)] };
const UNDER_TWO: RoadShape = { kind: 'under', notches: [notch('bottom', 0.27, 0.16, 0.45), notch('bottom', 0.73, 0.16, 0.45)] };
const UNDER_SHALLOW: RoadShape = { kind: 'under', notches: [notch('bottom', 0.5, 0.2, 0.3)] };
const AROUND: RoadShape = { kind: 'around', notches: [] };
const AROUND_BOTTOM: RoadShape = { kind: 'around', notches: [notch('bottom', 0.5, 0.2, 0.4)] };
const AROUND_TOP: RoadShape = { kind: 'around', notches: [notch('top', 0.5, 0.2, 0.4)] };
const AROUND_SNAKE: RoadShape = { kind: 'around', notches: [notch('top', 0.3, 0.18, 0.5), notch('bottom', 0.7, 0.18, 0.5)] };
const HORSESHOE: RoadShape = { kind: 'horseshoe', notches: [] };
const HORSESHOE_NOTCH: RoadShape = { kind: 'horseshoe', notches: [notch('bottom', 0.5, 0.2, 0.4)] };
// The Expert's own shapes.
const UNDER_CROWN: RoadShape = { kind: 'under', notches: [notch('bottom', 0.2, 0.14, 0.35), notch('bottom', 0.5, 0.14, 0.55), notch('bottom', 0.8, 0.14, 0.35)] };
const UNDER_BAY: RoadShape = { kind: 'under', notches: [notch('bottom', 0.5, 0.36, 0.35)] };
const AROUND_TWO_TOP: RoadShape = { kind: 'around', notches: [notch('top', 0.28, 0.16, 0.45), notch('top', 0.72, 0.16, 0.45)] };
const AROUND_TWO_BOTTOM: RoadShape = { kind: 'around', notches: [notch('bottom', 0.28, 0.16, 0.45), notch('bottom', 0.72, 0.16, 0.45)] };
const AROUND_SNAKE_BACK: RoadShape = { kind: 'around', notches: [notch('bottom', 0.3, 0.18, 0.5), notch('top', 0.7, 0.18, 0.5)] };
const AROUND_PINCH: RoadShape = { kind: 'around', notches: [notch('top', 0.5, 0.18, 0.36), notch('bottom', 0.5, 0.18, 0.36)] };
const AROUND_TRIDENT: RoadShape = { kind: 'around', notches: [notch('bottom', 0.2, 0.14, 0.4), notch('top', 0.5, 0.14, 0.45), notch('bottom', 0.8, 0.14, 0.4)] };
const HORSESHOE_TWO: RoadShape = { kind: 'horseshoe', notches: [notch('bottom', 0.3, 0.16, 0.45), notch('bottom', 0.7, 0.16, 0.45)] };

export const BUS_TIERS: readonly BusTier[] = [
  { modelSize: 10, scale: 2, roadCap: 5, columns: 2, buses: 14, maxNaiveWins: 6, blind: 0, shapes: [AROUND, AROUND_BOTTOM, UNDER_DEEP, HORSESHOE], minColors: 2, mystery: 0 },
  {
    modelSize: 10,
    scale: 3,
    roadCap: 4,
    columns: 2,
    buses: 18,
    maxNaiveWins: 6,
    blind: 0.3,
    shapes: [AROUND_BOTTOM, AROUND_TOP, UNDER_DEEP, UNDER_MIDDLE, UNDER_LEFT, UNDER_RIGHT, HORSESHOE, HORSESHOE_NOTCH],
    minColors: 3,
    mystery: 0,
  },
  {
    modelSize: 15,
    scale: 2,
    roadCap: 3,
    columns: 3,
    buses: 22,
    maxNaiveWins: 4,
    blind: 0.55,
    shapes: [AROUND_TOP, AROUND_SNAKE, UNDER_MIDDLE, UNDER_LEFT, UNDER_RIGHT, UNDER_TWO, HORSESHOE_NOTCH],
    minColors: 3,
    mystery: 0,
  },
  {
    modelSize: 15,
    scale: 2,
    roadCap: 2,
    columns: 3,
    buses: 24,
    maxNaiveWins: 1,
    blind: 0.5,
    shapes: [AROUND_SNAKE, AROUND_TOP, UNDER_MIDDLE, UNDER_LEFT, UNDER_RIGHT, UNDER_TWO, UNDER_SHALLOW, HORSESHOE_NOTCH],
    minColors: 5,
    mystery: 0.2,
  },
  {
    modelSize: 15,
    scale: 3,
    roadCap: 2,
    columns: 3,
    // 27 asked for, about 35 made: the planning game cuts the buses that fill the road short (planAhead).
    buses: 27,
    maxNaiveWins: 1,
    blind: 0.6,
    shapes: [
      AROUND_SNAKE,
      AROUND_TOP,
      UNDER_MIDDLE,
      UNDER_LEFT,
      UNDER_RIGHT,
      UNDER_TWO,
      UNDER_SHALLOW,
      HORSESHOE_NOTCH,
      UNDER_CROWN,
      UNDER_BAY,
      AROUND_TWO_TOP,
      AROUND_TWO_BOTTOM,
      AROUND_SNAKE_BACK,
      AROUND_PINCH,
      AROUND_TRIDENT,
      HORSESHOE_TWO,
    ],
    minColors: 6,
    mystery: 0.33,
    // Eloise found Expert a bit easy: even a careful player must get caught once, sometimes twice or three times.
    wiseJamsMix: [0.58, 0.3, 0.12],
    // Eloise plays Expert a lot and saw the same pictures again and again: more of them, each as likely.
    expertArt: true,
    pictureFirst: true,
    planAhead: true,
  },
];

/** Share of levels where the crowd makes a pattern rather than a drawing. */
const PATTERN_SHARE = 0.35;

/** Levels tried by default before settling for the hardest-looking one found. Given time (in the background), more. */
export const QUICK_ATTEMPTS = 14;
export const PATIENT_ATTEMPTS = 70;

/** Gives up on a game after this many ticks (it never lasts that long). */
const MAX_TICKS = 60000;

/** The picture of a level: a drawing blown up, or a pattern at full size. Returns the model and its scale. */
/** `pattern`: a pattern rather than a drawing (decided once per level). */
function pickPicture(tier: BusTier, pattern: boolean, random: () => number): { model: PixelModel; scale: number } {
  const size = tier.modelSize * tier.scale;
  if (pattern) {
    const kinds = Object.entries(PATTERN_KINDS).filter(([, kind]) => kind.colors[1] >= tier.minColors && (!kind.expert || tier.expertArt));
    const [name, kind] = kinds[Math.floor(random() * kinds.length)];
    const low = Math.max(kind.colors[0], Math.min(tier.minColors, kind.colors[1]));
    const colors = low + Math.floor(random() * (kind.colors[1] - low + 1));
    const model = patternModel(patternId(name, size, colors, Math.floor(random() * 9)));
    if (model) return { model, scale: 1 };
  }
  const drawings = drawingsOf(tier);
  return drawings[Math.floor(random() * drawings.length)];
}

const drawingPools = new Map<BusTier, { model: PixelModel; scale: number }[]>();

/**
 * The drawings a tier picks from, with their scale: the shared models of its size with colours enough
 * and, for the Expert, the bus's own drawings, blown up to about the same crowd whatever their size.
 */
function drawingsOf(tier: BusTier): { model: PixelModel; scale: number }[] {
  const cached = drawingPools.get(tier);
  if (cached) return cached;
  const sized = PIXEL_MODELS.filter((model) => model.rows.length === tier.modelSize);
  const colorful = sized.filter((model) => buildPicture(model, 1).colors.length >= tier.minColors);
  const pool = (colorful.length > 0 ? colorful : sized).map((model) => ({ model, scale: tier.scale }));
  if (tier.expertArt) {
    const crowd = tier.modelSize * tier.scale;
    for (const model of BUS_MODELS) pool.push({ model, scale: Math.max(1, Math.round(crowd / model.rows.length)) });
  }
  drawingPools.set(tier, pool);
  return pool;
}

/**
 * A picture, then buses made by playing it: whenever the road has room a bus is made of a colour
 * someone faces right now, and goes to a random column. That play always wins, so the level can be won.
 * Returns the level and the scale its picture was blown up by.
 */
export function generateBus(tier: BusTier, seed: number, attempts = QUICK_ATTEMPTS): { level: BusLevel; scale: number } {
  const found = findLevel(tier, seed, attempts);
  hideSome(found.level, tier.mystery, seed);
  return found;
}

/** Some waiting buses become mystery buses (never the front ones); their own dice, so the level stays the same. */
function hideSome(level: BusLevel, share: number, seed: number): void {
  if (share <= 0) return;
  const random = mulberry32(seed ^ 0x5bd1e995);
  for (const queue of level.queues) queue.forEach((bus, rank) => {
    if (rank > 0 && random() < share) bus.hidden = true;
  });
}

function findLevel(tier: BusTier, seed: number, attempts: number): { level: BusLevel; scale: number } {
  const random = mulberry32(seed);
  // The road shape, and a pattern or a drawing, are drawn once, on their own dice: the search for a hard level must not favour some shapes.
  const shape = tier.shapes[Math.floor(mulberry32(seed ^ 0x2545f491)() * tier.shapes.length)];
  const pattern = mulberry32(seed ^ 0x68e31da4)() < PATTERN_SHARE;
  // The picture too, if the tier says so: otherwise the pictures that make hard levels easily come up far more often.
  const picked = tier.pictureFirst ? pickPicture(tier, pattern, mulberry32(seed ^ 0x1b873593)) : null;
  // Short of one hard enough, the hardest found: the one random play wins least.
  let fallback: { level: BusLevel; scale: number; wins: number; off: number } | null = null;
  // The careful player's jams wanted: at least minWiseJams, or exactly a number drawn (on its own dice) from wiseJamsMix.
  const mix = tier.wiseJamsMix;
  const wanted = mix ? 1 + pickWeighted([...mix], mulberry32(seed ^ 0x27d4eb2f)) : (tier.minWiseJams ?? 0);
  const miss = (wise: number) => (mix ? Math.abs(wise - wanted) : Math.max(0, wanted - wise));
  for (let attempt = 0; attempt < attempts; attempt++) {
    const { model, scale } = picked ?? pickPicture(tier, pattern, random);
    const whole = buildPicture(model, scale);
    const plan = planOf(shape, whole.width, whole.height);
    const level = planBuses(cutRoad(whole, plan), plan, tier, random);
    if (!level) continue;
    const wins = naiveWins(level, 6, random);
    const off = miss(wanted > 0 ? wiseJams(level) : 0);
    if (wins <= tier.maxNaiveWins && off === 0) return { level, scale };
    // Short of that, the careful player's jams count first (the closest to what is wanted), then the random play's wins.
    const better = !fallback || off < fallback.off || (off === fallback.off && wins < fallback.wins);
    if (better) fallback = { level, scale, wins, off };
  }
  return fallback ?? findLevel(tier, seed + 1, attempts);
}

/** The road under the picture spends half its length away from the crowd: it never gets fewer than 3 places. */
function roadCapOf(tier: BusTier, plan: RoadPlan): number {
  return plan.kind === 'under' ? Math.max(3, tier.roadCap) : tier.roadCap;
}

function planBuses(picture: BusPicture, plan: RoadPlan, tier: BusTier, random: () => number): BusLevel | null {
  const total = picture.cells.filter((cell) => cell >= 0).length;
  const unassigned = picture.colors.map((_, color) => picture.cells.filter((cell) => cell === color).length);
  const average = total / tier.buses;
  const queues: QueuedBus[][] = Array.from({ length: tier.columns }, () => []);
  // The planning game: one column holding the bus about to be made.
  const roadCap = roadCapOf(tier, plan);
  const level: BusLevel = { picture, queues: [[]], roadCap, plan };
  const spots = roadOf(level).spots;
  const state = startState(level);
  for (let tick = 0; tick < MAX_TICKS; tick++) {
    if (isCleared(state)) {
      return { picture, queues, roadCap, plan };
    }
    if (unassigned.some((count) => count > 0)) {
      state.queues[0] = [{ color: 0, seats: 1 }];
      if (launchRefusal(level, state, 0) === null) {
        // The bus filling the last place of the road must be able to fill up and leave, or the plan often jams:
        // a colour a lone bus could take in one lap, and no more seats than that.
        const reach = tier.planAhead && state.road.length === roadCap - 1 ? lapReach(state.cells, picture, spots, unassigned) : null;
        const color = reach ? pickWeighted(reach, random) : pickColor(state, picture, spots, unassigned, tier.blind, random);
        let seats = Math.min(unassigned[color], Math.max(2, Math.round(average * (0.6 + random() * 0.8))));
        if (unassigned[color] - seats < average * 0.35) seats = unassigned[color];
        if (reach) seats = Math.min(seats, reach[color]);
        unassigned[color] -= seats;
        state.queues[0] = [{ color, seats }];
        queues[Math.floor(random() * queues.length)].push({ color, seats });
        launch(level, state, 0);
      }
      state.queues[0] = [];
    }
    step(level, state);
    if (isJammed(level, state)) return null;
  }
  return null;
}

/**
 * For each colour still needing buses, the people a lone bus of that colour, with seats to spare, would
 * take in one lap from now. Null when none would take anyone.
 */
function lapReach(cells: readonly number[], picture: BusPicture, spots: RoadSpot[], unassigned: number[]): number[] | null {
  const reach = picture.colors.map((_, color) => {
    if (unassigned[color] <= 0) return 0;
    const crowd = [...cells];
    let taken = 0;
    for (const spot of spots) {
      for (;;) {
        const cell = firstInLine(crowd, picture.width, picture.height, spot);
        if (cell < 0 || crowd[cell] !== color) break;
        fall(crowd, picture.width, cell);
        taken++;
      }
    }
    return Math.min(taken, unassigned[color]);
  });
  return reach.some((count) => count > 0) ? reach : null;
}

/** An index drawn with these weights (at least one above 0). */
function pickWeighted(weights: number[], random: () => number): number {
  let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (weights[i] > 0 && roll <= 0) return i;
  }
  return weights.findIndex((weight) => weight > 0);
}

/** A colour still needing buses, preferring the ones people face right now. */
function pickColor(state: FlowState, picture: BusPicture, spots: RoadSpot[], unassigned: number[], blind: number, random: () => number): number {
  const total = unassigned.reduce((sum, n) => sum + n, 0) || 1;
  const facing = picture.colors.map(() => 0);
  for (const spot of spots) {
    const cell = firstInLine(state.cells, picture.width, picture.height, spot);
    if (cell >= 0) facing[state.cells[cell]]++;
  }
  const seen = facing.reduce((sum, n) => sum + n, 0) || 1;
  const weights = unassigned.map((count, color) => (count > 0 ? (1 - blind) * (facing[color] / seen) + blind * (count / total) + 0.01 : 0));
  return pickWeighted(weights, random);
}

/** Games won by a player who sends the front of a random column whenever the road has room. */
export function naiveWins(level: BusLevel, games: number, random: () => number = Math.random): number {
  let wins = 0;
  for (let game = 0; game < games; game++) {
    const state = startState(level);
    for (let tick = 0; tick < MAX_TICKS; tick++) {
      if (isCleared(state)) {
        wins++;
        break;
      }
      const open = state.queues.map((_, column) => column).filter((column) => launchRefusal(level, state, column) === null);
      if (open.length > 0) launch(level, state, open[Math.floor(random() * open.length)]);
      step(level, state);
      if (isJammed(level, state)) break;
    }
  }
  return wins;
}

/**
 * Jams (0 to 3) of a careful player: it sends a bus only when the road is empty or its buses have
 * gone most of a lap without anyone boarding, and picks the front bus that most people face (or one
 * that joins a bus of its colour on the road). A jam gives the road one more place, as in the game.
 */
export function wiseJams(level: BusLevel): number {
  const state = startState(level);
  const lap = roadOf(level).spots.length;
  const { width, height } = level.picture;
  let jams = 0;
  for (let tick = 0; tick < MAX_TICKS; tick++) {
    if (isCleared(state)) return jams;
    if (state.road.length === 0 || state.idle >= lap * 0.6) {
      const facing = level.picture.colors.map(() => 0);
      for (const spot of roadOf(level).spots) {
        const cell = firstInLine(state.cells, width, height, spot);
        if (cell >= 0) facing[state.cells[cell]]++;
      }
      let best = -1;
      let bestScore = -1;
      state.queues.forEach((queue, column) => {
        if (launchRefusal(level, state, column) !== null) return;
        const color = queue[0].color;
        const score = facing[color] + (state.road.some((bus) => bus.color === color) ? 1000 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = column;
        }
      });
      if (best >= 0) launch(level, state, best);
    }
    step(level, state);
    if (isJammed(level, state)) {
      if (++jams >= 3) return jams;
      state.roadCap++;
      state.idle = 0;
    }
  }
  return 3;
}
