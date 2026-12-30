import type { Room } from '../data/rooms';
import { cellsOf, exitsOf, isFloor, isMachine, meltingPieces, opposite, sameCell, sizeOf, type Cell, type Direction, type Piece } from '../logic/layout';
import type { RoomSimulation } from '../logic/simulation';
import {
  drawBelt, drawBeltArrows, drawBeltBody, drawCarried, drawCrossing, drawHatch, drawMachine, drawMachineBody, drawMachineHeart, drawMelting, drawRoom, drawSplitterBase, drawSplitterDome, drawStall, drawStatus,
  drawWayLabels,
} from './pieceArt';

/** Room left around the floor, in cells: the hull, and a margin away from the phone's back gesture. */
const HULL = 0.38;
/** Pixels kept free on both sides of the room for the back gesture of Android. */
const SIDE_MARGIN = 10;
const MAX_CELL = 64;

/** What the editor shows on top of the room before the finger lifts. */
export interface Preview {
  pieces: Piece[];
  /** Pieces of the room not to draw where they stand: they are being moved. */
  hidden: ReadonlySet<number>;
  /** Pieces that will go away. */
  doomed: ReadonlySet<number>;
  valid: boolean;
  /** Lights up its row and column, so the cell aimed at can be read around the finger. */
  aim: Cell | null;
  /** Selection rectangle, both corners included. */
  area: { from: Cell; to: Cell } | null;
}

export class RoomView {
  readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  /** The empty room, drawn once per size. */
  private readonly floor = document.createElement('canvas');
  /** What does not move, drawn once per layout: the belts under the items, the machines over them. */
  private readonly under = document.createElement('canvas');
  private readonly over = document.createElement('canvas');
  private readonly resizeWatch: ResizeObserver;
  /** The belts' ways in, worked out once per layout. */
  private entries = new Map<Piece, Direction[]>();
  /** Belts an item that melts does not reach, worked out once per layout. */
  private melting = new Set<number>();
  private layersFor: Piece[] | null = null;
  private layersHidden = '';
  private cell = 40;
  private left = 0;
  private top = 0;
  private ratio = 1;

  constructor(private readonly room: Room, holder: HTMLElement) {
    this.canvas.className = 'factory-room';
    holder.append(this.canvas);
    this.resizeWatch = new ResizeObserver(() => this.layout(holder));
    this.resizeWatch.observe(holder);
  }

  destroy(): void {
    this.resizeWatch.disconnect();
    for (const canvas of [this.floor, this.under, this.over]) canvas.width = canvas.height = 0;
  }

  /** Size of a cell in CSS pixels. */
  get cellSize(): number {
    return this.cell;
  }

  /** Where a block of cells stands on the canvas, in CSS pixels. */
  cellBox(x: number, y: number, size: number): { left: number; top: number; size: number } {
    return { left: this.left + x * this.cell, top: this.top + y * this.cell, size: size * this.cell };
  }

  /** A point of the page in cells, decimals included. */
  toCells(clientX: number, clientY: number): Cell {
    const frame = this.canvas.getBoundingClientRect();
    return { x: (clientX - frame.left - this.left) / this.cell, y: (clientY - frame.top - this.top) / this.cell };
  }

  /** `seconds` drives what moves by itself, `ahead` is the part of the next step already elapsed. */
  draw(pieces: Piece[], simulation: RoomSimulation, selected: ReadonlySet<number>, preview: Preview | null, seconds: number, ahead: number): void {
    const { ctx, room } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawLayers(pieces, preview?.hidden ?? null);
    ctx.drawImage(this.under, 0, 0);
    const scale = this.cell * this.ratio;
    ctx.setTransform(scale, 0, 0, scale, this.left * this.ratio, this.top * this.ratio);

    const shown = preview ? pieces.filter((piece) => !preview.hidden.has(piece.id)) : pieces;
    const belts = shown.filter((piece) => piece.type === 'belt');
    for (const belt of belts) drawBeltArrows(ctx, belt, this.entries.get(belt) ?? [], seconds);
    for (const piece of shown) if (piece.type === 'belt' || piece.type === 'crossing') for (const carried of simulation.carriedBy(piece.id)) drawCarried(ctx, piece, carried, ahead);
    for (const { piece, by } of simulation.stalls()) drawStall(ctx, piece, by);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.over, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, this.left * this.ratio, this.top * this.ratio);
    for (const piece of shown) {
      if (isMachine(piece.type)) drawMachineHeart(ctx, piece, simulation.statusOf(piece), simulation.progressOf(piece), this.spin(piece, simulation, seconds));
    }
    for (const piece of shown) {
      const status = simulation.statusOf(piece);
      if (status) drawStatus(ctx, piece, status);
      if (selected.has(piece.id)) this.outline(piece, '#ffffff');
      if (preview?.doomed.has(piece.id)) this.tint(piece, 'rgb(255 80 80 / 0.5)');
    }
    if (preview) this.drawPreview(preview, pieces);
    else if (selected.size === 1) for (const piece of shown) if (selected.has(piece.id)) drawWayLabels(ctx, room, piece);
  }

  private drawLayers(pieces: Piece[], hidden: ReadonlySet<number> | null): void {
    const hiddenKey = hidden ? [...hidden].join() : '';
    if (this.layersFor === pieces && this.layersHidden === hiddenKey) return;
    if (this.layersFor !== pieces) {
      this.entries = new Map(pieces.filter((piece) => piece.type === 'belt').map((belt) => [belt, entriesOf(belt, pieces)]));
      this.melting = meltingPieces(pieces);
    }
    this.layersFor = pieces;
    this.layersHidden = hiddenKey;
    const shown = hidden ? pieces.filter((piece) => !hidden.has(piece.id)) : pieces;
    const scale = this.cell * this.ratio;
    const [under, over] = [this.under, this.over].map((canvas) => {
      const layer = canvas.getContext('2d')!;
      layer.setTransform(1, 0, 0, 1, 0, 0);
      layer.clearRect(0, 0, canvas.width, canvas.height);
      return layer;
    });
    under.drawImage(this.floor, 0, 0);
    for (const layer of [under, over]) layer.setTransform(scale, 0, 0, scale, this.left * this.ratio, this.top * this.ratio);
    for (const piece of shown) {
      if (piece.type === 'belt') drawBeltBody(under, piece, this.entries.get(piece) ?? []);
      else if (piece.type === 'crossing') drawCrossing(under, piece, 0.25);
      else if (piece.type === 'splitter') {
        drawSplitterBase(under, piece, 0.25);
        drawSplitterDome(over, piece);
      } else if (isMachine(piece.type)) drawMachineBody(over, piece);
      else drawHatch(over, this.room, piece);
      if (this.melting.has(piece.id)) drawMelting(under, piece);
    }
  }

  private spin(piece: Piece, simulation: RoomSimulation, seconds: number): number {
    return simulation.statusOf(piece)?.kind === 'active' ? seconds * 4 : 0;
  }

  private drawPreview(preview: Preview, pieces: Piece[]): void {
    const { ctx, room } = this;
    // Red from the moment it is drawn: the belts where an item would melt.
    const placed = new Set(preview.pieces.map((piece) => piece.id));
    const melting = meltingPieces([...pieces.filter((piece) => !placed.has(piece.id) && !preview.hidden.has(piece.id) && !preview.doomed.has(piece.id)), ...preview.pieces]);
    if (preview.aim) {
      ctx.fillStyle = 'rgb(150 215 255 / 0.12)';
      for (let i = 0; i < Math.max(room.width, room.height); i++) {
        if (isFloor(room, { x: i, y: preview.aim.y })) ctx.fillRect(i, preview.aim.y, 1, 1);
        if (isFloor(room, { x: preview.aim.x, y: i })) ctx.fillRect(preview.aim.x, i, 1, 1);
      }
    }
    ctx.globalAlpha = 0.85;
    for (const piece of preview.pieces) {
      if (piece.type === 'belt') drawBelt(ctx, piece, entriesOf(piece, preview.pieces), 0.25);
      else if (isMachine(piece.type)) drawMachine(ctx, piece, null, 0, 0);
      else if (piece.type === 'crossing') drawCrossing(ctx, piece, 0.25);
      else if (piece.type === 'splitter') {
        drawSplitterBase(ctx, piece, 0.25);
        drawSplitterDome(ctx, piece);
      } else drawHatch(ctx, room, piece);
    }
    ctx.globalAlpha = 1;
    for (const piece of preview.pieces) if (melting.has(piece.id)) drawMelting(ctx, piece);
    for (const piece of preview.pieces) {
      this.tint(piece, preview.valid ? 'rgb(110 231 160 / 0.28)' : 'rgb(255 80 80 / 0.45)');
      if (piece.type !== 'belt') this.outline(piece, preview.valid ? '#6ee7a0' : '#ff6b6b');
    }
    if (preview.area) {
      const { from, to } = preview.area;
      const x = Math.min(from.x, to.x);
      const y = Math.min(from.y, to.y);
      const w = Math.abs(from.x - to.x) + 1;
      const h = Math.abs(from.y - to.y) + 1;
      ctx.fillStyle = 'rgb(255 255 255 / 0.14)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.06;
      ctx.strokeRect(x, y, w, h);
    }
  }

  private outline(piece: Piece, color: string): void {
    const size = sizeOf(piece.type);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.08;
    this.ctx.beginPath();
    this.ctx.roundRect(piece.x + 0.03, piece.y + 0.03, size - 0.06, size - 0.06, 0.2);
    this.ctx.stroke();
  }

  private tint(piece: Piece, color: string): void {
    this.ctx.fillStyle = color;
    for (const cell of cellsOf(piece)) this.ctx.fillRect(cell.x, cell.y, 1, 1);
  }

  private layout(holder: HTMLElement): void {
    const width = holder.clientWidth;
    const height = holder.clientHeight;
    if (width === 0 || height === 0) return;
    const { room } = this;
    this.cell = Math.min(MAX_CELL, (width - SIDE_MARGIN * 2) / (room.width + HULL * 2), height / (room.height + HULL * 2));
    this.left = (width - room.width * this.cell) / 2;
    // Spare height goes above the room: the thumb stays close to it.
    this.top = HULL * this.cell + (height - (room.height + HULL * 2) * this.cell) * 0.8;
    this.ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const canvas of [this.canvas, this.floor, this.under, this.over]) {
      canvas.width = Math.round(width * this.ratio);
      canvas.height = Math.round(height * this.ratio);
    }
    const floor = this.floor.getContext('2d')!;
    const scale = this.cell * this.ratio;
    floor.setTransform(scale, 0, 0, scale, this.left * this.ratio, this.top * this.ratio);
    drawRoom(floor, room);
    this.layersFor = null;
  }
}

/** The ways the items come onto a belt from the pieces around it. */
function entriesOf(belt: Piece, pieces: Piece[]): Direction[] {
  const entries: Direction[] = [];
  for (const source of pieces) {
    if (Math.abs(source.x - belt.x) > 2 || Math.abs(source.y - belt.y) > 2) continue;
    for (const { dir, cell } of exitsOf(source)) if (sameCell(cell, belt) && opposite(dir) !== belt.dir && !entries.includes(dir)) entries.push(dir);
  }
  return entries;
}
