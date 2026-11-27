import type { Difficulty } from '../../difficulty';
import { mulberry32, shuffled } from '../../random';

// -----------------------------------------------
// VIS À VIS: THE RULES
// -----------------------------------------------
// Plates stacked on a board, held by coloured screws. A screw comes out when no plate above it
// covers it. It goes into the open box of its colour, else into the reserve. Three screws fill a
// box, which leaves; the next box of the queue takes its place and pulls the screws of its colour
// out of the reserve. A plate without screws falls. Reserve full and no screw left for an open box:
// the level is lost.
// A level is drawn from a removal order that respects the plates; its boxes follow that order,
// a little shuffled. Playing the order itself always wins: every level has an answer.

export const BOARD_WIDTH = 300;
export const BOARD_HEIGHT = 320;
/** Two open boxes side by side. */
export const OPEN_BOXES = 2;
export const SCREW_RADIUS = 11;
const SCREW_GAP = 30;

export type PlateShape = 'bar' | 'rect' | 'round';

export interface Plate {
  shape: PlateShape;
  x: number;
  y: number;
  /** Length of a bar, width of a rectangle, diameter of a round plate. */
  w: number;
  /** Thickness of a bar, height of a rectangle. */
  h: number;
  /** Degrees. */
  angle: number;
  /** Look of the plate (screwsArt.ts). */
  tint: number;
}

export interface Screw {
  plate: number;
  x: number;
  y: number;
  color: number;
}

export interface ScrewsLevel {
  plates: Plate[];
  screws: Screw[];
  /** Colour of every box, in the order they come. */
  boxes: number[];
  reserve: number;
}

export interface ScrewsTier {
  boxes: number;
  colors: number;
  reserve: number;
  /** Share of games a hasty player (an open box's colour first, else any screw) should lose. */
  hastyLoss: number;
}

export const SCREWS_TIERS: Record<Difficulty, ScrewsTier> = {
  0: { boxes: 5, colors: 4, reserve: 5, hastyLoss: 0 },
  1: { boxes: 7, colors: 5, reserve: 5, hastyLoss: 0.1 },
  2: { boxes: 9, colors: 6, reserve: 5, hastyLoss: 0.3 },
  3: { boxes: 11, colors: 7, reserve: 5, hastyLoss: 0.45 },
  4: { boxes: 13, colors: 8, reserve: 4, hastyLoss: 0.55 },
};

// -----------------------------------------------
// GEOMETRY
// -----------------------------------------------

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** A point given in the plate's own frame, on the board. */
function toBoard(plate: Plate, lx: number, ly: number): { x: number; y: number } {
  const a = rad(plate.angle);
  return { x: plate.x + lx * Math.cos(a) - ly * Math.sin(a), y: plate.y + lx * Math.sin(a) + ly * Math.cos(a) };
}

/** Whether the plate lies over the point, `margin` around it included. */
export function plateCovers(plate: Plate, x: number, y: number, margin = SCREW_RADIUS * 0.75): boolean {
  const a = -rad(plate.angle);
  const dx = x - plate.x;
  const dy = y - plate.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  if (plate.shape === 'round') return Math.hypot(lx, ly) <= plate.w / 2 + margin;
  if (plate.shape === 'bar') {
    const half = plate.w / 2 - plate.h / 2;
    const along = Math.max(-half, Math.min(half, lx));
    return Math.hypot(lx - along, ly) <= plate.h / 2 + margin;
  }
  return Math.abs(lx) <= plate.w / 2 + margin && Math.abs(ly) <= plate.h / 2 + margin;
}

/** Where screws may go on a plate, in its own frame. */
function screwSpots(plate: Plate, random: () => number): [number, number][] {
  const inset = 17;
  if (plate.shape === 'bar') {
    const end = plate.w / 2 - plate.h / 2;
    return plate.w > 170 ? [[-end, 0], [end, 0], [0, 0]] : [[-end, 0], [end, 0]];
  }
  if (plate.shape === 'round') {
    const ring = plate.w / 2 - inset;
    const turn = Math.floor(random() * 3) * 40;
    return [0, 120, 240].map((d) => [ring * Math.cos(rad(d + turn)), ring * Math.sin(rad(d + turn))]);
  }
  const x = plate.w / 2 - inset;
  const y = plate.h / 2 - inset;
  return [[-x, -y], [x, -y], [x, y], [-x, y]];
}

/** Every outline point of the plate stays on the board. */
function fitsBoard(plate: Plate): boolean {
  const pad = 6;
  const probes: [number, number][] =
    plate.shape === 'round'
      ? [0, 90, 180, 270].map((d) => [(plate.w / 2) * Math.cos(rad(d)), (plate.w / 2) * Math.sin(rad(d))])
      : [[-plate.w / 2, -plate.h / 2], [plate.w / 2, -plate.h / 2], [plate.w / 2, plate.h / 2], [-plate.w / 2, plate.h / 2]];
  return probes.every(([lx, ly]) => {
    const p = toBoard(plate, lx, ly);
    return p.x >= pad && p.y >= pad && p.x <= BOARD_WIDTH - pad && p.y <= BOARD_HEIGHT - pad;
  });
}

function drawPlate(random: () => number, tint: number): Plate {
  const pick = random();
  const x = 40 + random() * (BOARD_WIDTH - 80);
  const y = 40 + random() * (BOARD_HEIGHT - 80);
  if (pick < 0.45) return { shape: 'bar', x, y, w: 120 + random() * 140, h: 40 + random() * 10, angle: random() * 180 - 90, tint };
  if (pick < 0.8) return { shape: 'rect', x, y, w: 80 + random() * 70, h: 70 + random() * 60, angle: random() * 50 - 25, tint };
  return { shape: 'round', x, y, w: 92 + random() * 40, h: 0, angle: 0, tint };
}

// -----------------------------------------------
// PLAYING
// -----------------------------------------------

export interface ScrewsState {
  /** Where each screw is: on the board, in the reserve, or in a box. */
  place: ('board' | 'reserve' | 'box')[];
  plateScrews: number[];
  /** Box index open in each slot, or -1 once the queue is empty. */
  open: number[];
  /** Screws in each open box. */
  filled: number[];
  /** Which screws sit in each open box, in seat order. */
  seats: number[][];
  nextBox: number;
  boxesDone: number;
  reserve: (number | null)[];
  /** Most screws the reserve held at once. */
  peak: number;
}

export type ScrewEvent =
  | { kind: 'toBox'; screw: number; slot: number; seat: number }
  | { kind: 'toReserve'; screw: number; seat: number }
  | { kind: 'plateFalls'; plate: number }
  | { kind: 'boxLeaves'; slot: number }
  | { kind: 'boxArrives'; slot: number; box: number }
  | { kind: 'reserveToBox'; screw: number; from: number; slot: number; seat: number };

export function newScrewsState(level: ScrewsLevel): ScrewsState {
  const plateScrews = level.plates.map(() => 0);
  for (const screw of level.screws) plateScrews[screw.plate]++;
  const open = Array.from({ length: OPEN_BOXES }, (_, slot) => (slot < level.boxes.length ? slot : -1));
  return {
    place: level.screws.map(() => 'board'),
    plateScrews,
    open,
    filled: open.map(() => 0),
    seats: open.map(() => []),
    nextBox: Math.min(OPEN_BOXES, level.boxes.length),
    boxesDone: 0,
    reserve: Array(level.reserve).fill(null),
    peak: 0,
  };
}

export function isFree(level: ScrewsLevel, state: ScrewsState, screw: number): boolean {
  const { plate, x, y } = level.screws[screw];
  if (state.place[screw] !== 'board') return false;
  for (let above = plate + 1; above < level.plates.length; above++) {
    if (state.plateScrews[above] > 0 && plateCovers(level.plates[above], x, y)) return false;
  }
  return true;
}

function openSlotFor(level: ScrewsLevel, state: ScrewsState, color: number): number {
  return state.open.findIndex((box, slot) => box >= 0 && level.boxes[box] === color && state.filled[slot] < 3);
}

/** Takes a free screw out; returns what happened, in order, for the screen to show. */
export function takeScrew(level: ScrewsLevel, state: ScrewsState, screw: number): ScrewEvent[] {
  if (!isFree(level, state, screw)) return [];
  const events: ScrewEvent[] = [];
  const { plate, color } = level.screws[screw];
  const slot = openSlotFor(level, state, color);
  if (slot >= 0) {
    state.place[screw] = 'box';
    state.seats[slot].push(screw);
    events.push({ kind: 'toBox', screw, slot, seat: state.filled[slot]++ });
  } else {
    const seat = state.reserve.indexOf(null);
    if (seat < 0) return [];
    state.place[screw] = 'reserve';
    state.reserve[seat] = screw;
    state.peak = Math.max(state.peak, state.reserve.filter((s) => s !== null).length);
    events.push({ kind: 'toReserve', screw, seat });
  }
  if (--state.plateScrews[plate] === 0) events.push({ kind: 'plateFalls', plate });
  if (slot >= 0) closeFullBoxes(level, state, events);
  return events;
}

function closeFullBoxes(level: ScrewsLevel, state: ScrewsState, events: ScrewEvent[]): void {
  for (let changed = true; changed; ) {
    changed = false;
    state.open.forEach((box, slot) => {
      if (box < 0 || state.filled[slot] < 3) return;
      changed = true;
      state.boxesDone++;
      events.push({ kind: 'boxLeaves', slot });
      const next = state.nextBox < level.boxes.length ? state.nextBox++ : -1;
      state.open[slot] = next;
      state.filled[slot] = 0;
      state.seats[slot] = [];
      if (next < 0) return;
      events.push({ kind: 'boxArrives', slot, box: next });
      state.reserve.forEach((waiting, from) => {
        if (waiting === null || level.screws[waiting].color !== level.boxes[next] || state.filled[slot] >= 3) return;
        state.reserve[from] = null;
        state.place[waiting] = 'box';
        state.seats[slot].push(waiting);
        events.push({ kind: 'reserveToBox', screw: waiting, from, slot, seat: state.filled[slot]++ });
      });
    });
  }
}

export function freeScrews(level: ScrewsLevel, state: ScrewsState): number[] {
  return level.screws.map((_, i) => i).filter((i) => isFree(level, state, i));
}

export function outcome(level: ScrewsLevel, state: ScrewsState): 'playing' | 'won' | 'lost' {
  if (state.boxesDone === level.boxes.length) return 'won';
  if (state.reserve.includes(null)) return 'playing';
  const free = freeScrews(level, state);
  return free.some((screw) => openSlotFor(level, state, level.screws[screw].color) >= 0) ? 'playing' : 'lost';
}

/** Stars from the fullest the reserve ever got. */
export function screwStars(peak: number): number {
  return peak <= 2 ? 3 : peak <= 3 ? 2 : 1;
}

// -----------------------------------------------
// GENERATOR
// -----------------------------------------------

function layout(tier: ScrewsTier, random: () => number): { plates: Plate[]; spots: Omit<Screw, 'color'>[] } | null {
  const target = tier.boxes * 3;
  const plates: Plate[] = [];
  const spots: Omit<Screw, 'color'>[] = [];
  for (let tries = 0; spots.length < target && tries < 400; tries++) {
    const plate = drawPlate(random, plates.length);
    if (!fitsBoard(plate)) continue;
    const mine = screwSpots(plate, random)
      .map(([lx, ly]) => toBoard(plate, lx, ly))
      .filter((p) => spots.every((other) => Math.hypot(other.x - p.x, other.y - p.y) >= SCREW_GAP));
    if (mine.length < 2) continue;
    // Each new plate must lie over something already there: the stack stays a stack.
    if (plates.length > 0 && !spots.some((s) => plateCovers(plate, s.x, s.y))) continue;
    const index = plates.length;
    plates.push(plate);
    for (const p of mine) spots.push({ plate: index, ...p });
  }
  if (spots.length < target) return null;
  // Too many screws: drop some from plates that keep at least two.
  while (spots.length > target) {
    const counts = plates.map((_, p) => spots.filter((s) => s.plate === p).length);
    const choices = spots.map((s, i) => (counts[s.plate] > 2 ? i : -1)).filter((i) => i >= 0);
    if (choices.length === 0) return null;
    spots.splice(choices[Math.floor(random() * choices.length)], 1);
  }
  return { plates, spots };
}

/** A removal order that respects the plates. */
function removalOrder(plates: Plate[], spots: Omit<Screw, 'color'>[], random: () => number): number[] {
  const left = plates.map((_, p) => spots.filter((s) => s.plate === p).length);
  const gone = spots.map(() => false);
  const order: number[] = [];
  while (order.length < spots.length) {
    const free = spots
      .map((_, i) => i)
      .filter((i) => {
        if (gone[i]) return false;
        const s = spots[i];
        for (let above = s.plate + 1; above < plates.length; above++) if (left[above] > 0 && plateCovers(plates[above], s.x, s.y)) return false;
        return true;
      });
    const i = free[Math.floor(random() * free.length)];
    gone[i] = true;
    order.push(i);
    left[spots[i].plate]--;
  }
  return order;
}

/** Plays a level with a policy; true when won. */
function plays(level: ScrewsLevel, choose: (free: number[], state: ScrewsState) => number): boolean {
  const state = newScrewsState(level);
  for (let guard = 0; guard < level.screws.length + 2; guard++) {
    const status = outcome(level, state);
    if (status !== 'playing') return status === 'won';
    const free = freeScrews(level, state);
    if (free.length === 0) return false;
    if (takeScrew(level, state, choose(free, state)).length === 0) return false;
  }
  return outcome(level, state) === 'won';
}

/** Share of games lost by a hasty player: an open box's colour first, else any free screw. */
export function hastyLossRate(level: ScrewsLevel, games: number, random: () => number): number {
  let lost = 0;
  for (let game = 0; game < games; game++) {
    const won = plays(level, (free, state) => {
      const fitting = free.filter((s) => openSlotFor(level, state, level.screws[s].color) >= 0);
      const pool = fitting.length > 0 ? fitting : free;
      return pool[Math.floor(random() * pool.length)];
    });
    if (!won) lost++;
  }
  return lost / games;
}

function colorBoxes(tier: ScrewsTier, random: () => number): number[] {
  const palette = shuffled([0, 1, 2, 3, 4, 5, 6, 7], random).slice(0, tier.colors);
  const boxes = [...palette];
  while (boxes.length < tier.boxes) boxes.push(palette[Math.floor(random() * palette.length)]);
  return shuffled(boxes, random).slice(0, tier.boxes);
}

/** How much the boxes may differ from the removal order: [swaps, farthest swap]. */
const SHUFFLES: readonly [number, number][] = [[0, 1], [4, 4], [8, 4], [14, 5], [22, 6], [32, 7], [45, 8], [60, 10]];

/** One level: an answer is certain; its shuffle is chosen so a hasty player loses about as often as the tier wants. */
export function generateScrews(tier: ScrewsTier, seed: number): ScrewsLevel {
  const random = mulberry32(seed);
  let best: ScrewsLevel | null = null;
  let bestGap = Infinity;
  for (let attempt = 0; attempt < 40 && bestGap > 0.06; attempt++) {
    const built = layout(tier, random);
    if (!built) continue;
    const order = removalOrder(built.plates, built.spots, random);
    const boxes = colorBoxes(tier, random);
    for (const [swaps, reach] of SHUFFLES) {
      const shuffledOrder = [...order];
      for (let k = 0; k < swaps; k++) {
        const i = Math.floor(random() * (order.length - 1));
        const j = Math.min(order.length - 1, i + 1 + Math.floor(random() * reach));
        [shuffledOrder[i], shuffledOrder[j]] = [shuffledOrder[j], shuffledOrder[i]];
      }
      const colors: number[] = [];
      shuffledOrder.forEach((spot, k) => (colors[spot] = boxes[Math.floor(k / 3)]));
      const level: ScrewsLevel = {
        plates: built.plates,
        screws: built.spots.map((s, i) => ({ ...s, color: colors[i] })),
        boxes,
        reserve: tier.reserve,
      };
      // The removal order must win: that is the level's answer.
      let step = 0;
      if (!plays(level, () => order[step++])) continue;
      const gap = Math.abs(hastyLossRate(level, 40, random) - tier.hastyLoss);
      if (gap < bestGap) {
        best = level;
        bestGap = gap;
      }
    }
  }
  return best!;
}

export function isScrewsLevel(value: unknown): value is ScrewsLevel {
  if (typeof value !== 'object' || value === null) return false;
  const level = value as Record<string, unknown>;
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  return (
    Array.isArray(level.plates) &&
    level.plates.every((p) => typeof p === 'object' && p !== null && ['bar', 'rect', 'round'].includes((p as Plate).shape) && num((p as Plate).x) && num((p as Plate).y) && num((p as Plate).w) && num((p as Plate).h) && num((p as Plate).angle) && Number.isInteger((p as Plate).tint)) &&
    Array.isArray(level.screws) &&
    level.screws.every((s) => typeof s === 'object' && s !== null && Number.isInteger((s as Screw).plate) && num((s as Screw).x) && num((s as Screw).y) && Number.isInteger((s as Screw).color)) &&
    Array.isArray(level.boxes) &&
    level.boxes.every(Number.isInteger) &&
    Number.isInteger(level.reserve)
  );
}
