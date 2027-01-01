import type { ItemId } from '../data/items';
import { BELT_STEPS, type MachineId } from '../data/machines';
import type { Room } from '../data/rooms';
import { MOVES, exitCell, isFloor, isMachine, opposite, recipeOf, type Direction, type Piece } from '../logic/layout';
import type { CarriedItem, PieceStatus } from '../logic/simulation';

// Everything drawn in a room, on a canvas whose unit is one cell. Vector shapes only, no image file.

type Ctx = CanvasRenderingContext2D;

const LIGHTS = { active: '#6ee7a0', waiting: '#ffc857', blocked: '#ff6b6b' };

/** What goes in is orange, what comes out is green, everywhere in the game. */
const WAY_IN = '#ffb938';
const WAY_OUT = '#6ee7a0';

const MACHINE_COLORS: Record<MachineId, { body: string; dark: string; light: string }> = {
  drill: { body: '#d98a3d', dark: '#8f5522', light: '#f3b26b' },
  smelter: { body: '#a8505e', dark: '#69303c', light: '#cf7a86' },
  press: { body: '#4f7fc4', dark: '#2c4c80', light: '#86aee6' },
  drawer: { body: '#8761b8', dark: '#513678', light: '#b394dc' },
  assembler: { body: '#3a9a8d', dark: '#1f5f57', light: '#74cbbf' },
  stabilizer: { body: '#b8a03a', dark: '#6f5f1c', light: '#e3cf72' },
};

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function disc(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Runs a drawing made for a piece going right, turned to the direction wanted around a point. */
function turned(ctx: Ctx, x: number, y: number, dir: Direction, draw: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((dir - 1) * Math.PI) / 2);
  draw();
  ctx.restore();
}

/** The hull around the room, then its floor. */
export function drawRoom(ctx: Ctx, room: Room): void {
  const cells: [number, number][] = [];
  for (let y = 0; y < room.height; y++) for (let x = 0; x < room.width; x++) if (isFloor(room, { x, y })) cells.push([x, y]);
  for (const [grow, color] of [[0.3, '#0a1020'], [0.25, '#7c8aa8'], [0.17, '#4b5876'], [0.05, '#121a2e']] as [number, string][]) {
    // Thick strokes around every cell: they melt into one outline with round corners.
    ctx.strokeStyle = color;
    ctx.lineWidth = grow * 2;
    ctx.lineJoin = 'round';
    for (const [x, y] of cells) ctx.strokeRect(x, y, 1, 1);
  }
  for (const [x, y] of cells) {
    ctx.fillStyle = (x + y) % 2 === 0 ? '#26324e' : '#222d47';
    ctx.fillRect(x, y, 1, 1);
    ctx.strokeStyle = 'rgb(160 185 230 / 0.09)';
    ctx.lineWidth = 0.03;
    ctx.strokeRect(x + 0.015, y + 0.015, 0.97, 0.97);
  }
}

/** `enters` holds the ways the items come in: a belt fed from one side only is drawn as a bend. */
export function drawBelt(ctx: Ctx, piece: Piece, enters: Direction[], time: number): void {
  drawBeltBody(ctx, piece, enters);
  drawBeltArrows(ctx, piece, enters, time);
}

/** The way a belt's items mostly come in: another than its own direction makes it a bend. */
function startOf(piece: Piece, enters: Direction[]): Direction {
  return enters.length === 1 ? enters[0] : piece.dir;
}

export function drawBeltBody(ctx: Ctx, piece: Piece, enters: Direction[]): void {
  const start = startOf(piece, enters);
  const cx = piece.x + 0.5;
  const cy = piece.y + 0.5;
  const ways = new Set<Direction>([piece.dir, opposite(start), ...enters.map(opposite)]);
  for (const [width, color] of [[0.78, '#0e1526'], [0.66, '#46557a'], [0.54, '#2e3a59']] as [number, string][]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const way of ways) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + MOVES[way][0] * 0.5, cy + MOVES[way][1] * 0.5);
    }
    ctx.stroke();
    if (start !== piece.dir || ways.size > 2) box(ctx, cx - width / 2, cy - width / 2, width, width, 0.1, color);
  }
}

/** Two chevrons run along the belt at the speed of the items. */
export function drawBeltArrows(ctx: Ctx, piece: Piece, enters: Direction[], time: number): void {
  const start = startOf(piece, enters);
  ctx.strokeStyle = '#58c7d6';
  ctx.lineWidth = 0.07;
  ctx.lineCap = 'round';
  for (const offset of [0, 0.5]) {
    const share = (time + offset) % 1;
    const at = pointOnBelt(piece, start, share);
    ctx.globalAlpha = 0.65 * Math.min(1, share * 5, (1 - share) * 5);
    turned(ctx, at.x, at.y, share < 0.5 ? start : piece.dir, () => {
      ctx.beginPath();
      ctx.moveTo(-0.07, -0.14);
      ctx.lineTo(0.07, 0);
      ctx.lineTo(-0.07, 0.14);
      ctx.stroke();
    });
  }
  ctx.globalAlpha = 1;
}

/** Where an item is on a belt: from the side it came in, through the middle, to the side it leaves by. */
function pointOnBelt(piece: Piece, from: Direction, share: number): { x: number; y: number } {
  const [dx, dy] = share < 0.5 ? MOVES[from] : MOVES[piece.dir];
  return { x: piece.x + 0.5 + dx * (share - 0.5), y: piece.y + 0.5 + dy * (share - 0.5) };
}

/** A belt where an item that melts would arrive too late: red, with a drop. */
export function drawMelting(ctx: Ctx, piece: Piece): void {
  box(ctx, piece.x + 0.06, piece.y + 0.06, 0.88, 0.88, 0.14, 'rgb(255 70 70 / 0.38)');
  const x = piece.x + 0.78;
  const y = piece.y + 0.24;
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.moveTo(x, y - 0.13);
  ctx.quadraticCurveTo(x + 0.1, y + 0.02, x, y + 0.08);
  ctx.quadraticCurveTo(x - 0.1, y + 0.02, x, y - 0.13);
  ctx.fill();
}

/** An unstable item stopped on a belt: a red line to the belt beside that stops it. */
export function drawStall(ctx: Ctx, piece: Piece, by: Piece): void {
  const x = piece.x + 0.5;
  const y = piece.y + 0.5;
  ctx.strokeStyle = LIGHTS.blocked;
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.roundRect(piece.x + 0.06, piece.y + 0.06, 0.88, 0.88, 0.16);
  ctx.stroke();
  ctx.lineWidth = 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (by !== piece) {
    ctx.moveTo(x, y);
    ctx.lineTo(by.x + 0.5, by.y + 0.5);
  }
  ctx.stroke();
  disc(ctx, by.x + 0.5, by.y + 0.5, 0.1, LIGHTS.blocked);
}

/** Two belts one over the other. */
export function drawCrossing(ctx: Ctx, piece: Piece, time: number): void {
  drawBelt(ctx, { ...piece, dir: 2 }, [], time);
  box(ctx, piece.x, piece.y + 0.06, 1, 0.88, 0, 'rgb(0 0 0 / 0.35)');
  drawBelt(ctx, { ...piece, dir: 1 }, [], time);
}

/** The belts of a splitter, drawn under its items; its dome comes after them. */
export function drawSplitterBase(ctx: Ctx, piece: Piece, time: number): void {
  const left = ((piece.dir + 3) % 4) as Direction;
  drawBelt(ctx, piece, [piece.dir, left, opposite(left)], time);
}

export function drawSplitterDome(ctx: Ctx, piece: Piece): void {
  const cx = piece.x + 0.5;
  const cy = piece.y + 0.5;
  disc(ctx, cx, cy, 0.36, '#0e1526');
  disc(ctx, cx, cy, 0.31, '#d9b44a');
  for (const turn of [0, 1, 3]) {
    turned(ctx, cx, cy, ((piece.dir + turn) % 4) as Direction, () => polygon(ctx, [[0.1, -0.09], [0.25, 0], [0.1, 0.09]], '#3a2c08'));
  }
}

/** `ahead` is the part of the next step already elapsed, so items glide between two steps. */
export function drawCarried(ctx: Ctx, piece: Piece, carried: CarriedItem, ahead: number): void {
  // Straight through a crossing, whatever its own direction.
  const way = piece.type === 'crossing' ? { ...piece, dir: carried.from } : piece;
  const at = pointOnBelt(way, carried.from, Math.min(1, (carried.progress + ahead) / BELT_STEPS));
  drawItem(ctx, carried.item, at.x, at.y, 0.46);
}

export function drawItem(ctx: Ctx, item: ItemId, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.09;
  ctx.strokeStyle = '#0b1120';
  ITEM_ART[item](ctx);
  ctx.restore();
}

function ore(ctx: Ctx, body: string, light: string, dark: string): void {
  polygon(ctx, [[-0.45, 0.1], [-0.28, -0.36], [0.12, -0.45], [0.46, -0.1], [0.36, 0.34], [-0.15, 0.45]], body);
  ctx.stroke();
  polygon(ctx, [[-0.28, -0.3], [0.1, -0.38], [0.02, -0.02], [-0.36, 0.08]], light);
  polygon(ctx, [[0.1, 0.05], [0.34, -0.06], [0.28, 0.27]], dark);
}

function ingot(ctx: Ctx, body: string, light: string): void {
  polygon(ctx, [[-0.5, 0.32], [-0.3, -0.3], [0.3, -0.3], [0.5, 0.32]], body);
  ctx.stroke();
  polygon(ctx, [[-0.24, -0.22], [0.24, -0.22], [0.3, 0], [-0.3, 0]], light);
}

/** Each in a square of side 1 around the origin, the outline colour already set. */
const ITEM_ART: Record<ItemId, (ctx: Ctx) => void> = {
  ferrite: (ctx) => ore(ctx, '#b4633f', '#e39a6a', '#7f3f28'),
  ferriteIngot: (ctx) => ingot(ctx, '#b9c6da', '#eef4ff'),
  cuprine: (ctx) => ore(ctx, '#2f9e94', '#7fe0cf', '#1b645f'),
  cuprineIngot: (ctx) => ingot(ctx, '#e08a3c', '#ffc98d'),
  plate: (ctx) => {
    box(ctx, -0.42, -0.42, 0.84, 0.84, 0.1, '#8fa3c4');
    ctx.stroke();
    polygon(ctx, [[-0.36, -0.36], [0.2, -0.36], [-0.36, 0.2]], '#bccbe3');
    for (const [x, y] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) disc(ctx, x, y, 0.07, '#40506f');
  },
  wire: (ctx) => {
    box(ctx, -0.44, -0.34, 0.88, 0.68, 0.3, '#e08a3c');
    ctx.stroke();
    ctx.strokeStyle = '#8f4d17';
    ctx.lineWidth = 0.08;
    for (const x of [-0.2, 0, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(x - 0.05, -0.3);
      ctx.lineTo(x + 0.05, 0.3);
      ctx.stroke();
    }
  },
  rod: (ctx) => {
    ctx.rotate(-0.7);
    for (const y of [-0.24, 0.06]) {
      box(ctx, -0.5, y, 1, 0.2, 0.09, '#cfd9ea');
      ctx.stroke();
    }
  },
  circuit: (ctx) => {
    box(ctx, -0.44, -0.36, 0.88, 0.72, 0.08, '#2f9e5b');
    ctx.stroke();
    box(ctx, -0.17, -0.16, 0.34, 0.32, 0.04, '#10271a');
    for (const [x, y] of [[-0.32, -0.23], [-0.32, 0.17], [0.27, -0.23], [0.27, 0.17]]) box(ctx, x, y, 0.08, 0.08, 0.02, '#ffe08a');
  },
  motor: (ctx) => {
    box(ctx, 0.2, -0.09, 0.32, 0.18, 0.03, '#dfe7f5');
    ctx.stroke();
    box(ctx, -0.48, -0.35, 0.74, 0.7, 0.12, '#f0c33c');
    ctx.stroke();
    for (const x of [-0.32, -0.14, 0.04]) box(ctx, x, -0.25, 0.08, 0.5, 0.03, '#9a7410');
  },
  ice: (ctx) => {
    polygon(ctx, [[-0.42, -0.2], [-0.1, -0.44], [0.4, -0.3], [0.44, 0.2], [0.1, 0.44], [-0.38, 0.3]], '#a9e4ff');
    ctx.stroke();
    polygon(ctx, [[-0.3, -0.16], [-0.08, -0.32], [0.2, -0.24], [-0.04, -0.04]], '#ffffff');
    polygon(ctx, [[0.08, 0.06], [0.34, -0.06], [0.32, 0.18], [0.08, 0.32]], '#6cc3ec');
  },
  voltite: (ctx) => {
    ore(ctx, '#6d48c4', '#ab8cf5', '#41267f');
    polygon(ctx, [[0.02, -0.32], [-0.14, 0.04], [0.02, 0.04], [-0.06, 0.32], [0.18, -0.06], [0.02, -0.06], [0.1, -0.32]], '#ffe14d');
  },
  crystal: (ctx) => {
    polygon(ctx, [[0, -0.5], [0.3, -0.12], [0.18, 0.46], [-0.18, 0.46], [-0.3, -0.12]], '#c77dff');
    ctx.stroke();
    polygon(ctx, [[0, -0.42], [0.12, -0.1], [0, 0.4], [-0.12, -0.1]], '#f0d4ff');
    polygon(ctx, [[0.12, -0.1], [0.24, -0.1], [0.14, 0.38], [0, 0.4]], '#8e44c9');
  },
  coldCell: (ctx) => {
    box(ctx, -0.22, -0.48, 0.44, 0.12, 0.03, '#dfe7f5');
    ctx.stroke();
    box(ctx, -0.3, -0.38, 0.6, 0.86, 0.12, '#3f8fd8');
    ctx.stroke();
    box(ctx, -0.3, -0.06, 0.6, 0.2, 0, '#c9efff');
    box(ctx, -0.2, -0.3, 0.1, 0.2, 0.04, '#9fd3ff');
  },
  battery: (ctx) => {
    box(ctx, -0.12, -0.48, 0.24, 0.1, 0.03, '#dfe7f5');
    ctx.stroke();
    box(ctx, -0.32, -0.4, 0.64, 0.88, 0.1, '#3b3f52');
    ctx.stroke();
    box(ctx, -0.24, 0.1, 0.48, 0.3, 0.04, '#6ee7a0');
    polygon(ctx, [[0.04, -0.32], [-0.12, -0.04], [0.02, -0.04], [-0.04, 0.12], [0.14, -0.12], [0, -0.12], [0.08, -0.32]], '#ffe14d');
  },
  processor: (ctx) => {
    ctx.fillStyle = '#d7b44a';
    for (const along of [-0.24, -0.08, 0.08, 0.24]) {
      ctx.fillRect(along - 0.03, -0.5, 0.06, 1);
      ctx.fillRect(-0.5, along - 0.03, 1, 0.06);
    }
    box(ctx, -0.36, -0.36, 0.72, 0.72, 0.08, '#1f2a3f');
    ctx.stroke();
    box(ctx, -0.16, -0.16, 0.32, 0.32, 0.04, '#d7b44a');
  },
  thruster: (ctx) => {
    polygon(ctx, [[-0.5, -0.12], [-0.2, -0.22], [-0.2, 0.22], [-0.5, 0.12]], '#ff9a3c');
    polygon(ctx, [[-0.38, -0.06], [-0.2, -0.12], [-0.2, 0.12], [-0.38, 0.06]], '#ffe08a');
    polygon(ctx, [[-0.22, -0.3], [0.2, -0.24], [0.48, 0], [0.2, 0.24], [-0.22, 0.3]], '#c5d0e4');
    ctx.stroke();
    box(ctx, 0.02, -0.12, 0.2, 0.24, 0.1, '#4f7fc4');
  },
};

function polygon(ctx: Ctx, points: [number, number][], fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** A machine: `spin` turns while it works, `progress` fills the ring around its heart. */
export function drawMachine(ctx: Ctx, piece: Piece, status: PieceStatus | null, progress: number, spin: number): void {
  drawMachineBody(ctx, piece);
  drawMachineHeart(ctx, piece, status, progress, spin);
}

/** All that does not move: the case, the ways in and the way out. */
export function drawMachineBody(ctx: Ctx, piece: Piece): void {
  if (!isMachine(piece.type)) return;
  const colors = MACHINE_COLORS[piece.type];
  const { x, y } = piece;
  const cx = x + 1;
  const cy = y + 1;
  box(ctx, x + 0.06, y + 0.1, 1.88, 1.86, 0.26, 'rgb(0 0 0 / 0.4)');
  box(ctx, x + 0.06, y + 0.06, 1.88, 1.84, 0.26, colors.dark);
  box(ctx, x + 0.12, y + 0.1, 1.76, 1.68, 0.22, colors.body);
  disc(ctx, cx, cy, 0.62, colors.dark);
  if (Object.keys(recipeOf(piece)?.inputs ?? {}).length > 0) drawWaysIn(ctx, piece);
  drawExit(ctx, piece);
}

export function drawMachineHeart(ctx: Ctx, piece: Piece, status: PieceStatus | null, progress: number, spin: number): void {
  if (!isMachine(piece.type)) return;
  const colors = MACHINE_COLORS[piece.type];
  const cx = piece.x + 1;
  const cy = piece.y + 1;
  const active = status?.kind === 'active';
  if (piece.type === 'drill') {
    disc(ctx, cx, cy, 0.54, '#1b2338');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    for (let blade = 0; blade < 3; blade++) {
      ctx.rotate((Math.PI * 2) / 3);
      polygon(ctx, [[0.05, -0.12], [0.48, -0.16], [0.42, 0.14], [0.05, 0.12]], '#c5d0e4');
      polygon(ctx, [[0.05, 0], [0.45, 0], [0.42, 0.14], [0.05, 0.12]], '#8492b0');
    }
    ctx.restore();
    disc(ctx, cx, cy, 0.15, colors.light);
  } else if (piece.type === 'smelter') {
    const heat = active ? 0.75 + 0.25 * Math.sin(spin * 1.3) : 0;
    disc(ctx, cx, cy, 0.52, '#24121b');
    ctx.globalAlpha = heat;
    disc(ctx, cx, cy, 0.5, '#ff7a3c');
    disc(ctx, cx, cy + 0.06, 0.32, '#ffd27a');
    ctx.globalAlpha = 1;
    for (const bar of [-0.22, 0, 0.22]) box(ctx, cx + bar - 0.035, cy - 0.47, 0.07, 0.94, 0.03, '#1c0f17');
  } else drawHeart(ctx, piece.type, cx, cy, active ? spin : 0);
  if (progress > 0) {
    ctx.strokeStyle = LIGHTS.active;
    ctx.lineWidth = 0.08;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 0.58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
  }
}

/** The moving part in the middle of the press, the wire drawer and the assembler. */
function drawHeart(ctx: Ctx, type: MachineId, cx: number, cy: number, spin: number): void {
  disc(ctx, cx, cy, 0.54, '#161e33');
  if (type === 'press') {
    // Two jaws closing on a plate.
    const gap = 0.1 + 0.1 * (1 + Math.cos(spin));
    box(ctx, cx - 0.3, cy - gap - 0.2, 0.6, 0.2, 0.04, '#c5d0e4');
    box(ctx, cx - 0.3, cy + gap, 0.6, 0.2, 0.04, '#8492b0');
    box(ctx, cx - 0.24, cy - 0.04, 0.48, 0.08, 0.02, '#ffc857');
  } else if (type === 'stabilizer') {
    // A crystal held still between two rings that turn.
    ctx.strokeStyle = '#e3cf72';
    ctx.lineWidth = 0.06;
    for (const [radius, way] of [[0.42, 1], [0.32, -1.6]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, spin * 0.6 * way, spin * 0.6 * way + Math.PI * 1.3);
      ctx.stroke();
    }
    drawItem(ctx, 'crystal', cx, cy, 0.42);
  } else if (type === 'drawer') {
    // A reel, its thread wound around.
    disc(ctx, cx, cy, 0.4, '#e08a3c');
    ctx.strokeStyle = '#8f4d17';
    ctx.lineWidth = 0.05;
    for (const radius of [0.32, 0.24]) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    box(ctx, -0.38, -0.05, 0.76, 0.1, 0.04, '#e9dcf8');
    ctx.restore();
    disc(ctx, cx, cy, 0.14, '#e9dcf8');
  } else {
    // Two gears that mesh.
    for (const [x, y, radius, way] of [[-0.16, 0.1, 0.27, 1], [0.21, -0.16, 0.2, -1.35]]) {
      ctx.save();
      ctx.translate(cx + x, cy + y);
      ctx.rotate(spin * 0.5 * way);
      for (let tooth = 0; tooth < 4; tooth++) {
        ctx.rotate(Math.PI / 4);
        box(ctx, -radius - 0.05, -0.05, radius * 2 + 0.1, 0.1, 0.02, way > 0 ? '#d5f3ee' : '#ffc857');
      }
      ctx.restore();
      disc(ctx, cx + x, cy + y, radius * 0.8, way > 0 ? '#d5f3ee' : '#ffc857');
      disc(ctx, cx + x, cy + y, radius * 0.35, '#161e33');
    }
  }
}

/** On the heart of a machine that stands idle, what is wrong: the item it lacks, or a bar when its exit is full. */
export function drawStatus(ctx: Ctx, piece: Piece, status: PieceStatus): void {
  if (status.kind === 'active') return;
  if (!isMachine(piece.type)) {
    // A hatch whose hold is full.
    disc(ctx, piece.x + 0.8, piece.y + 0.2, 0.22, '#0e1526');
    disc(ctx, piece.x + 0.8, piece.y + 0.2, 0.17, LIGHTS.blocked);
    return;
  }
  const x = piece.x + 1;
  const y = piece.y + 1;
  disc(ctx, x, y, 0.5, '#0e1526');
  disc(ctx, x, y, 0.42, LIGHTS[status.kind]);
  if (status.kind === 'waiting') {
    ctx.globalAlpha = 0.85;
    drawItem(ctx, status.missing, x, y, 0.52);
    ctx.globalAlpha = 1;
  } else {
    box(ctx, x - 0.24, y - 0.075, 0.48, 0.15, 0.04, '#3b0d12');
  }
}

/** One small arrow into the machine per cell of the three sides that take items. */
function drawWaysIn(ctx: Ctx, piece: Piece): void {
  for (const side of [0, 1, 2, 3] as Direction[]) {
    if (side === piece.dir) continue;
    turned(ctx, piece.x + 1, piece.y + 1, side, () => {
      for (const along of [-0.5, 0.5]) polygon(ctx, [[0.95, along - 0.17], [0.95, along + 0.17], [0.69, along]], WAY_IN);
    });
  }
}

/** Words beside the chosen machine: what goes in at the back, what comes out in front. */
export function drawWayLabels(ctx: Ctx, room: Room, piece: Piece): void {
  const recipe = recipeOf(piece);
  if (!recipe) return;
  const { inputs, output } = recipe;
  const [dx, dy] = MOVES[piece.dir];
  const exit = exitCell(piece);
  drawTag(ctx, room, 'Sortie', [output], exit.x + 0.5 + dx * 0.75, exit.y + 0.5 + dy * 0.35, WAY_OUT);
  const items = Object.keys(inputs) as ItemId[];
  if (items.length > 0) drawTag(ctx, room, 'Entrée', items, piece.x + 1 - dx * 2.25, piece.y + 1 - dy * 1.85, WAY_IN);
}

function drawTag(ctx: Ctx, room: Room, text: string, items: ItemId[], x: number, y: number, color: string): void {
  const width = 1.5 + items.length * 0.5;
  // Kept inside the room, whatever the machine's place.
  const left = Math.min(room.width - width, Math.max(0, x - width / 2));
  const middle = Math.min(room.height - 0.3, Math.max(0.3, y));
  box(ctx, left, middle - 0.3, width, 0.6, 0.3, '#0e1526');
  box(ctx, left + 0.05, middle - 0.25, width - 0.1, 0.5, 0.25, color);
  items.forEach((item, i) => drawItem(ctx, item, left + 0.4 + i * 0.5, middle, 0.38));
  ctx.fillStyle = '#0e1526';
  ctx.font = '700 0.34px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, left + 0.17 + items.length * 0.5, middle + 0.02);
}

/** The spout a machine's items come out of: the only one, wide, green, out of the body. */
function drawExit(ctx: Ctx, piece: Piece): void {
  const exit = exitCell(piece);
  const [dx, dy] = MOVES[piece.dir];
  const x = exit.x + 0.5 - dx * 0.5;
  const y = exit.y + 0.5 - dy * 0.5;
  turned(ctx, x, y, piece.dir, () => {
    polygon(ctx, [[-0.34, -0.4], [0.04, -0.4], [0.34, 0], [0.04, 0.4], [-0.34, 0.4]], '#0e1526');
    polygon(ctx, [[-0.27, -0.32], [0, -0.32], [0.24, 0], [0, 0.32], [-0.27, 0.32]], WAY_OUT);
  });
  const recipe = recipeOf(piece);
  if (recipe) drawItem(ctx, recipe.output, x - dx * 0.06, y - dy * 0.06, 0.34);
}

/**
 * A hatch is a door in the hull to the hold behind it: its frame hugs the sides of the room. Both docks wear the colour
 * of the hold; the arrow alone tells the way, out of the wall into the room or from the room into the wall.
 */
export function drawHatch(ctx: Ctx, room: Room, piece: Piece): void {
  const incoming = piece.type === 'hatchIn';
  const color = '#b391f7';
  const cx = piece.x + 0.5;
  const cy = piece.y + 0.5;
  box(ctx, piece.x + 0.05, piece.y + 0.05, 0.9, 0.9, 0.14, '#0e1526');
  box(ctx, piece.x + 0.1, piece.y + 0.1, 0.8, 0.8, 0.11, color);
  box(ctx, piece.x + 0.19, piece.y + 0.19, 0.62, 0.62, 0.08, '#18213a');
  // In a corner, the wall the items go through: ahead of the shipping dock, behind the arrival dock.
  const through = incoming ? opposite(piece.dir) : piece.dir;
  const outside = (dir: number): boolean => !isFloor(room, { x: piece.x + MOVES[dir][0], y: piece.y + MOVES[dir][1] });
  const wall = outside(through) ? through : MOVES.findIndex((_, dir) => outside(dir));
  if (wall >= 0) turned(ctx, cx, cy, wall as Direction, () => box(ctx, 0.46, -0.36, 0.2, 0.72, 0.05, color));
  if (incoming) {
    if (piece.item) drawItem(ctx, piece.item, cx, cy, 0.44);
    turned(ctx, cx, cy, piece.dir, () => polygon(ctx, [[0.36, -0.17], [0.54, 0], [0.36, 0.17]], '#efe6ff'));
  } else {
    // A wide arrow into the wall: what comes in goes on to the hold.
    turned(ctx, cx, cy, (wall >= 0 ? wall : 1) as Direction, () => polygon(ctx, [[-0.26, -0.09], [0.02, -0.09], [0.02, -0.22], [0.27, 0], [0.02, 0.22], [0.02, 0.09], [-0.26, 0.09]], '#efe6ff'));
  }
}
