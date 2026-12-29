import type { ItemId } from '../data/items';
import { BELT_STEPS, MACHINES, type MachineId } from '../data/machines';
import type { Room } from '../data/rooms';
import { MOVES, exitCell, isFloor, isMachine, opposite, type Direction, type Piece } from '../logic/layout';
import type { CarriedItem, MachineStatus } from '../logic/simulation';

// Everything drawn in a room, on a canvas whose unit is one cell. Vector shapes only, no image file.

type Ctx = CanvasRenderingContext2D;

const LIGHTS = { active: '#6ee7a0', waiting: '#ffc857', blocked: '#ff6b6b' };

/** What goes in is orange, what comes out is green, everywhere in the game. */
const WAY_IN = '#ffb938';
const WAY_OUT = '#6ee7a0';

const MACHINE_COLORS: Record<MachineId, { body: string; dark: string; light: string }> = {
  drill: { body: '#d98a3d', dark: '#8f5522', light: '#f3b26b' },
  smelter: { body: '#a8505e', dark: '#69303c', light: '#cf7a86' },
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
  const bend = enters.length === 1 && enters[0] !== piece.dir ? enters[0] : null;
  const start = bend ?? piece.dir;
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
    if (bend !== null || ways.size > 2) box(ctx, cx - width / 2, cy - width / 2, width, width, 0.1, color);
  }
  // Two chevrons run along the belt at the speed of the items.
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

/** `ahead` is the part of the next step already elapsed, so items glide between two steps. */
export function drawCarried(ctx: Ctx, piece: Piece, carried: CarriedItem, ahead: number): void {
  const at = pointOnBelt(piece, carried.from, Math.min(1, (carried.progress + ahead) / BELT_STEPS));
  drawItem(ctx, carried.item, at.x, at.y, 0.46);
}

export function drawItem(ctx: Ctx, item: ItemId, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.09;
  ctx.strokeStyle = '#0b1120';
  if (item === 'ferrite') {
    polygon(ctx, [[-0.45, 0.1], [-0.28, -0.36], [0.12, -0.45], [0.46, -0.1], [0.36, 0.34], [-0.15, 0.45]], '#b4633f');
    ctx.stroke();
    polygon(ctx, [[-0.28, -0.3], [0.1, -0.38], [0.02, -0.02], [-0.36, 0.08]], '#e39a6a');
    polygon(ctx, [[0.1, 0.05], [0.34, -0.06], [0.28, 0.27]], '#7f3f28');
  } else {
    polygon(ctx, [[-0.5, 0.32], [-0.3, -0.3], [0.3, -0.3], [0.5, 0.32]], '#b9c6da');
    ctx.stroke();
    polygon(ctx, [[-0.24, -0.22], [0.24, -0.22], [0.3, 0], [-0.3, 0]], '#eef4ff');
  }
  ctx.restore();
}

function polygon(ctx: Ctx, points: [number, number][], fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** A machine: `spin` turns while it works, `progress` fills the ring around its heart. */
export function drawMachine(ctx: Ctx, piece: Piece, status: MachineStatus | null, progress: number, spin: number): void {
  if (!isMachine(piece.type)) return;
  const colors = MACHINE_COLORS[piece.type];
  const { x, y } = piece;
  const cx = x + 1;
  const cy = y + 1;
  const active = status?.kind === 'active';
  box(ctx, x + 0.06, y + 0.1, 1.88, 1.86, 0.26, 'rgb(0 0 0 / 0.4)');
  box(ctx, x + 0.06, y + 0.06, 1.88, 1.84, 0.26, colors.dark);
  box(ctx, x + 0.12, y + 0.1, 1.76, 1.68, 0.22, colors.body);
  disc(ctx, cx, cy, 0.62, colors.dark);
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
  } else {
    const heat = active ? 0.75 + 0.25 * Math.sin(spin * 1.3) : 0;
    disc(ctx, cx, cy, 0.52, '#24121b');
    ctx.globalAlpha = heat;
    disc(ctx, cx, cy, 0.5, '#ff7a3c');
    disc(ctx, cx, cy + 0.06, 0.32, '#ffd27a');
    ctx.globalAlpha = 1;
    for (const bar of [-0.22, 0, 0.22]) box(ctx, cx + bar - 0.035, cy - 0.47, 0.07, 0.94, 0.03, '#1c0f17');
  }
  if (progress > 0) {
    ctx.strokeStyle = LIGHTS.active;
    ctx.lineWidth = 0.08;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 0.58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
  }
  if (Object.keys(MACHINES[piece.type].recipe.inputs).length > 0) drawWaysIn(ctx, piece);
  drawExit(ctx, piece);
}

/** On the heart of a machine that stands idle, what is wrong: the item it lacks, or a bar when its exit is full. */
export function drawStatus(ctx: Ctx, piece: Piece, status: MachineStatus): void {
  if (status.kind === 'active') return;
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
  if (!isMachine(piece.type)) return;
  const { inputs, output } = MACHINES[piece.type].recipe;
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
  turned(ctx, exit.x + 0.5 - dx * 0.5, exit.y + 0.5 - dy * 0.5, piece.dir, () => {
    polygon(ctx, [[-0.34, -0.4], [0.04, -0.4], [0.34, 0], [0.04, 0.4], [-0.34, 0.4]], '#0e1526');
    polygon(ctx, [[-0.27, -0.32], [0, -0.32], [0.24, 0], [0, 0.32], [-0.27, 0.32]], WAY_OUT);
    polygon(ctx, [[-0.14, -0.17], [0.08, 0], [-0.14, 0.17]], '#0e1526');
  });
}

/** A hatch is a door in the hull: its frame hugs the sides of the room. */
export function drawHatch(ctx: Ctx, room: Room, piece: Piece): void {
  const incoming = piece.type === 'hatchIn';
  const color = incoming ? '#4fb286' : '#5b8def';
  const cx = piece.x + 0.5;
  const cy = piece.y + 0.5;
  box(ctx, piece.x + 0.05, piece.y + 0.05, 0.9, 0.9, 0.14, '#0e1526');
  box(ctx, piece.x + 0.1, piece.y + 0.1, 0.8, 0.8, 0.11, color);
  box(ctx, piece.x + 0.19, piece.y + 0.19, 0.62, 0.62, 0.08, '#18213a');
  const wall = MOVES.findIndex(([dx, dy]) => !isFloor(room, { x: piece.x + dx, y: piece.y + dy }));
  if (wall >= 0) turned(ctx, cx, cy, wall as Direction, () => box(ctx, 0.46, -0.36, 0.2, 0.72, 0.05, color));
  if (incoming) {
    if (piece.item) drawItem(ctx, piece.item, cx, cy, 0.44);
    turned(ctx, cx, cy, piece.dir, () => polygon(ctx, [[0.36, -0.17], [0.54, 0], [0.36, 0.17]], '#d8ffe9'));
  } else {
    // A tray with an arrow going down into it: stored.
    polygon(ctx, [[cx - 0.16, cy - 0.04], [cx + 0.16, cy - 0.04], [cx, cy + 0.12]], '#dbe7ff');
    box(ctx, cx - 0.05, cy - 0.22, 0.1, 0.2, 0.02, '#dbe7ff');
    box(ctx, cx - 0.22, cy + 0.17, 0.44, 0.07, 0.03, '#dbe7ff');
  }
}
