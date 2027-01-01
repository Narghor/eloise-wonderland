// Ids are stored in the save: never renamed nor reused, new ones go at the end.
export type RoomId = 'square' | 'long' | 'ell' | 'tee' | 'wide' | 'cross' | 'u' | 'ring';

/** A corner of the rectangle that is outside the ship. It keeps its size when the room grows. */
interface Cut {
  corner: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  width: number;
  height: number;
}

interface RoomPlan {
  /** Its name until the player gives it one. */
  name: string;
  /** Before it grows: each size adds a column on the right and a row at the bottom. */
  width: number;
  height: number;
  /** How many times it may grow. */
  sizes: number;
  cuts: Cut[];
  /** Cells outside the ship within the room, at a fixed place from the top left: their edges are hull too. */
  holes?: { x: number; y: number; width: number; height: number }[];
}

// A room opens small, a little short of what the power of its time can fill, and grows a step at a time: space is a
// goal as much as power is (tools/factory-sim.mjs counts both).
const PLANS: Record<RoomId, RoomPlan> = {
  square: { name: 'Salle carrée', width: 6, height: 6, sizes: 4, cuts: [] },
  long: { name: 'Salle longue', width: 4, height: 7, sizes: 4, cuts: [] },
  ell: { name: 'Salle en L', width: 5, height: 6, sizes: 4, cuts: [{ corner: 'bottomRight', width: 2, height: 2 }] },
  tee: { name: 'Salle en T', width: 6, height: 5, sizes: 4, cuts: [{ corner: 'bottomLeft', width: 2, height: 2 }, { corner: 'bottomRight', width: 2, height: 2 }] },
  wide: { name: 'Salle large', width: 7, height: 4, sizes: 3, cuts: [] },
  u: { name: 'Salle en U', width: 7, height: 6, sizes: 4, cuts: [], holes: [{ x: 2, y: 0, width: 2, height: 3 }] },
  cross: {
    name: 'Salle en croix', width: 6, height: 6, sizes: 4,
    cuts: [{ corner: 'topLeft', width: 2, height: 2 }, { corner: 'topRight', width: 2, height: 2 }, { corner: 'bottomLeft', width: 2, height: 2 }, { corner: 'bottomRight', width: 2, height: 2 }],
  },
  ring: { name: 'Salle anneau', width: 8, height: 8, sizes: 3, cuts: [], holes: [{ x: 3, y: 3, width: 2, height: 2 }] },
};

/** A room at one of its sizes. */
export interface Room {
  id: RoomId;
  size: number;
  width: number;
  height: number;
  /** One string per row: '#' is floor, '.' is outside the ship. */
  shape: string[];
}

export const ROOM_IDS = Object.keys(PLANS) as RoomId[];

export function roomName(id: RoomId): string {
  return PLANS[id].name;
}

/** How many times a room may grow. */
export function roomSizes(id: RoomId): number {
  return PLANS[id].sizes;
}

const shapes = new Map<string, Room>();

export function roomAt(id: RoomId, size: number): Room {
  const key = `${id}:${size}`;
  const known = shapes.get(key);
  if (known) return known;
  const plan = PLANS[id];
  const width = plan.width + size;
  const height = plan.height + size;
  const outside = (x: number, y: number): boolean => plan.cuts.some(({ corner, width: w, height: h }) => {
    const left = corner === 'topLeft' || corner === 'bottomLeft';
    const top = corner === 'topLeft' || corner === 'topRight';
    return (left ? x < w : x >= width - w) && (top ? y < h : y >= height - h);
  }) || (plan.holes ?? []).some((hole) => x >= hole.x && x < hole.x + hole.width && y >= hole.y && y < hole.y + hole.height);
  const shape = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => (outside(x, y) ? '.' : '#')).join(''));
  const room = { id, size, width, height, shape };
  shapes.set(key, room);
  return room;
}

/** Floor cells of a room at a size. */
export function floorCells(room: Room): number {
  return room.shape.reduce((sum, row) => sum + [...row].filter((cell) => cell === '#').length, 0);
}

export const FIRST_ROOM = roomAt('square', 0);

/** The longest name a player may give a room. */
export const ROOM_NAME_LENGTH = 18;
