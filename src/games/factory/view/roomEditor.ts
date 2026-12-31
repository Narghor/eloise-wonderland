import { MACHINES, type RecipeId } from '../data/machines';
import type { Room } from '../data/rooms';
import { beltsOf, extendPath, singleBelt, startPath, type BeltPath } from '../logic/beltPath';
import { History } from '../logic/history';
import {
  MOVES, beltLine, cellsOf, exitCell, facingFloor, facingInward, isFloor, isMachine, nextId, pieceAt, refusal, sameCell, sendsToFloor, sizeOf,
  withPieces, withoutPieces, type Cell, type Direction, type Piece, type PieceType,
} from '../logic/layout';
import type { ItemId } from '../data/items';
import type { Preview, RoomView } from './roomView';

export type Tool = 'belt' | 'select' | 'erase';
export type PlaceableType = Exclude<PieceType, 'belt'>;

/** What a finger is doing between touching and lifting. Positions are in cells. */
type Gesture =
  | { kind: 'press'; piece: Piece | null }
  /** `nudge` is the way the finger leans while it stays in its first cell. */
  | { kind: 'trace'; path: BeltPath; aim: Cell; nudge: Direction; source: Piece | null }
  | { kind: 'move'; originals: Piece[]; placed: Piece[]; problem: string | null; isNew: boolean }
  | { kind: 'area'; from: Cell; to: Cell }
  | { kind: 'erase'; ids: Set<number>; last: Cell };

export interface EditorHost {
  readonly room: Room;
  readonly view: RoomView;
  /** The layout, the tool, the selection or the undo list changed. */
  changed(layoutChanged: boolean): void;
  toast(text: string): void;
  /** A piece fresh from the palette, with what it makes or carries. */
  newPiece(type: PlaceableType, id: number): Piece;
  /** Why no more of this piece may be set, or null. */
  refusesNew(type: PlaceableType): string | null;
}

/** Pixels before a touch becomes a drag. */
const DRAG_START = 8;
/** How far above the finger a moved piece is shown, in cells. */
const PIECE_LIFT = 1.4;
const BELT_LIFT = 1.2;
/** The finger must go this far past the middle of a cell to leave it (0.5 is its edge): no trembling between two cells. */
const CELL_HOLD = 0.62;
/** A piece dropped a little off goes to the nearest place that fits, within this many cells. */
const SNAP = 1;
const SNAP_TO_HULL = 2.3;

const NOTHING: ReadonlySet<number> = new Set();

export class RoomEditor {
  /** Off while the ship catches up with the time away: touches on the room do nothing then. */
  enabled = true;
  tool: Tool = 'belt';
  selected: ReadonlySet<number> = NOTHING;
  /** Belts traced above the finger rather than under it: both are being tried out. */
  liftBelts = false;
  /** The belt a touch just set: touched again it turns, but it is not chosen, so no buttons cover the room. */
  private fresh: number | null = null;
  private gesture: Gesture | null = null;
  private pointerId: number | null = null;
  /** Where the finger came down, in page pixels then in cells. */
  private downAt = { x: 0, y: 0 };
  private start: Cell = { x: 0, y: 0 };
  /** Touch hides what is under it, a mouse does not: only touch lifts the preview. */
  private lifts = false;

  constructor(private readonly host: EditorHost, public pieces: Piece[], readonly history = new History()) {
    const { canvas } = host.view;
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.cancel);
  }

  /** A palette button: dragged, its piece follows the finger into the room; touched, it lands on a free spot. */
  addSource(button: HTMLElement, type: PlaceableType): void {
    button.addEventListener('pointerdown', (event) => {
      if (this.pointerId !== null) return;
      const refused = this.host.refusesNew(type);
      if (refused) {
        this.host.toast(refused);
        return;
      }
      this.begin(event, button);
      const at = this.host.view.toCells(event.clientX, event.clientY);
      const piece = this.host.newPiece(type, nextId(this.pieces));
      this.gesture = { kind: 'press', piece };
      this.start = at;
    });
    button.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.pointerId || !this.gesture) return;
      if (this.gesture.kind === 'press' && this.gesture.piece && this.hasDragged(event)) {
        this.select([]);
        this.gesture = { kind: 'move', originals: [this.gesture.piece], placed: [], problem: null, isNew: true };
      }
      this.follow(event);
    });
    button.addEventListener('pointerup', (event) => {
      if (event.pointerId !== this.pointerId) return;
      if (this.gesture?.kind === 'press' && this.gesture.piece) this.placeAnywhere(this.gesture.piece);
      else this.finish();
      this.end();
    });
    button.addEventListener('pointercancel', this.cancel);
  }

  get selection(): Piece[] {
    return this.pieces.filter((piece) => this.selected.has(piece.id));
  }

  setTool(tool: Tool): void {
    this.cancel();
    this.fresh = null;
    this.tool = tool;
    this.select([]);
  }

  choose(piece: Piece): void {
    this.select([piece.id]);
  }

  /** A touch outside the room lets go of what is chosen. */
  letGo(): void {
    this.fresh = null;
    if (this.selected.size > 0) this.select([]);
  }

  undo(): void {
    this.cancel();
    this.fresh = null;
    this.show(this.history.undo(this.pieces));
  }

  redo(): void {
    this.cancel();
    this.fresh = null;
    this.show(this.history.redo(this.pieces));
  }

  turnSelected(): void {
    const [piece] = this.selection;
    if (piece) this.turn(piece);
  }

  private turn(piece: Piece): void {
    const next = { ...piece, dir: ((piece.dir + 1) % 4) as Direction };
    this.commit(withPieces(this.pieces, [isMachine(piece.type) || piece.type === 'hatchIn' ? facingFloor(this.host.room, next) : next]));
  }

  storeSelected(): void {
    this.commit(withoutPieces(this.pieces, this.selected));
  }

  /** The whole line of the selected belt. */
  storeLine(): void {
    const [piece] = this.selection;
    if (piece) this.commit(withoutPieces(this.pieces, new Set(beltLine(this.pieces, piece).map((belt) => belt.id))));
  }

  setRecipe(recipe: RecipeId): void {
    const [piece] = this.selection;
    if (piece && isMachine(piece.type)) this.commit(withPieces(this.pieces, [{ ...piece, recipe }]));
  }

  setHatchItem(item: ItemId): void {
    const [piece] = this.selection;
    if (piece?.type === 'hatchIn') this.commit(withPieces(this.pieces, [{ ...piece, item }]));
  }

  preview(): Preview | null {
    const { gesture } = this;
    if (!gesture || gesture.kind === 'press') return null;
    const preview: Preview = { pieces: [], hidden: NOTHING, doomed: NOTHING, valid: true, aim: null, area: null };
    if (gesture.kind === 'trace') {
      const belts = this.tracedBelts(gesture);
      preview.pieces = belts;
      preview.aim = gesture.path.cells[gesture.path.cells.length - 1];
      // Belts whose direction the new line changes.
      preview.hidden = new Set(belts.map((belt) => belt.id));
    } else if (gesture.kind === 'move') {
      preview.pieces = gesture.placed;
      preview.valid = gesture.problem === null;
      preview.hidden = new Set(gesture.originals.map((piece) => piece.id));
      const covered = gesture.placed.flatMap(cellsOf);
      preview.doomed = new Set(this.pieces.filter((piece) => piece.type === 'belt' && covered.some((cell) => sameCell(cell, piece))).map((piece) => piece.id));
      if (gesture.placed.length === 1) preview.aim = gesture.placed[0];
    } else if (gesture.kind === 'area') preview.area = { from: gesture.from, to: gesture.to };
    else preview.doomed = gesture.ids;
    return preview;
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) {
      // A second finger: neither gesture was meant.
      this.cancel();
      return;
    }
    if (!this.enabled || event.button !== 0) return;
    this.begin(event, this.host.view.canvas);
    this.start = this.host.view.toCells(event.clientX, event.clientY);
    const cell = floorCell(this.start);
    const piece = pieceAt(this.pieces, cell);
    this.gesture = this.tool === 'erase' ? { kind: 'erase', ids: new Set(piece ? [piece.id] : []), last: cell } : { kind: 'press', piece };
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId || !this.gesture) return;
    if (this.gesture.kind === 'press') {
      if (!this.hasDragged(event)) return;
      this.gesture = this.dragFrom(this.gesture.piece);
      if (!this.gesture) return;
    }
    // Every position since the last frame, so a quick stroke skips no cell.
    const between = event.getCoalescedEvents?.() ?? [];
    for (const step of between.length > 0 ? between : [event]) this.follow(step);
  };

  private readonly onUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    if (this.gesture?.kind === 'press') this.touch(this.gesture.piece, floorCell(this.start));
    else this.finish();
    this.end();
  };

  private readonly cancel = (): void => {
    this.end();
  };

  private begin(event: PointerEvent, target: HTMLElement): void {
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.lifts = event.pointerType === 'touch';
    this.downAt = { x: event.clientX, y: event.clientY };
    target.setPointerCapture(event.pointerId);
  }

  private end(): void {
    this.gesture = null;
    this.pointerId = null;
  }

  private hasDragged(event: PointerEvent): boolean {
    return Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y) >= DRAG_START;
  }

  /** What dragging from here does: the selected pieces move, a machine or a hatch pulls a belt out of its exit. */
  private dragFrom(piece: Piece | null): Gesture | null {
    const { room } = this.host;
    if (this.tool === 'select') {
      if (piece && this.selected.has(piece.id)) return this.moving(this.selection);
      this.select([]);
      const cell = floorCell(this.start);
      return { kind: 'area', from: cell, to: cell };
    }
    if (piece && piece.type !== 'belt') {
      // A crossing or a splitter has several ways out: a belt cannot guess which one is meant.
      if (this.selected.has(piece.id) || !(isMachine(piece.type) || piece.type === 'hatchIn')) return this.moving([piece]);
      const exit = exitCell(piece);
      const taken = pieceAt(this.pieces, exit);
      if (!isFloor(room, exit) || (taken && taken.type !== 'belt')) {
        this.host.toast('Pas de place pour un tapis à sa sortie. Pour la changer de côté : touche cette pièce, puis « Tourner ».');
        return null;
      }
      this.select([]);
      return { kind: 'trace', path: startPath(exit, piece.dir), aim: exit, nudge: piece.dir, source: piece };
    }
    const cell = floorCell(this.start);
    if (!isFloor(room, cell)) return null;
    this.select([]);
    return { kind: 'trace', path: startPath(cell, null), aim: cell, nudge: 1, source: null };
  }

  private moving(originals: Piece[]): Gesture {
    return { kind: 'move', originals, placed: originals, problem: null, isNew: false };
  }

  private follow(event: PointerEvent): void {
    const { gesture } = this;
    if (!gesture) return;
    const at = this.host.view.toCells(event.clientX, event.clientY);
    if (gesture.kind === 'trace') {
      const point = { x: at.x, y: at.y - (this.liftBelts ? this.liftAt(at, BELT_LIFT) : 0) };
      this.traceTo(gesture, point);
    } else if (gesture.kind === 'move') this.moveTo(gesture, at);
    else if (gesture.kind === 'area') gesture.to = clampToRoom(this.host.room, floorCell(at));
    else if (gesture.kind === 'erase') this.eraseTo(gesture, floorCell(at));
  }

  /**
   * A touch without a drag. With the belt tool, a free cell gets one belt, which turns when touched again; while a
   * piece is chosen, touching elsewhere only lets go of it.
   */
  private touch(piece: Piece | null, cell: Cell): void {
    const { room } = this.host;
    const fresh = this.fresh;
    this.fresh = null;
    if (piece) {
      if (this.tool === 'belt' && piece.type === 'belt' && (this.selected.has(piece.id) || piece.id === fresh)) {
        this.turn(piece);
        if (piece.id === fresh) this.fresh = fresh;
      } else this.select([piece.id]);
      return;
    }
    if (this.tool !== 'belt' || this.selected.size > 0 || !isFloor(room, cell)) {
      this.select([]);
      return;
    }
    const belt = singleBelt(room, this.pieces, cell, null);
    this.commit(withPieces(this.pieces, [belt]));
    this.fresh = belt.id;
  }

  private tracedBelts(gesture: Extract<Gesture, { kind: 'trace' }>): Piece[] {
    const { path } = gesture;
    const [first] = path.cells;
    const aloneOnFreeCell = path.cells.length === 1 && path.end === null && path.startDir === null && !pieceAt(this.pieces, first);
    return aloneOnFreeCell ? [singleBelt(this.host.room, this.pieces, first, gesture.nudge)] : beltsOf(this.pieces, path);
  }

  /** The lift grows with the first cell of the drag, so nothing jumps when it starts. */
  private liftAt(at: Cell, lift: number): number {
    if (!this.lifts) return 0;
    return lift * Math.min(1, Math.hypot(at.x - this.start.x, at.y - this.start.y));
  }

  private traceTo(gesture: Extract<Gesture, { kind: 'trace' }>, point: Cell): void {
    const { aim } = gesture;
    const dx = point.x - this.start.x;
    const dy = point.y - this.start.y;
    gesture.nudge = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : dy >= 0 ? 2 : 0;
    const stays = Math.abs(point.x - aim.x - 0.5) < CELL_HOLD && Math.abs(point.y - aim.y - 0.5) < CELL_HOLD;
    if (stays) return;
    gesture.aim = floorCell(point);
    if (gesture.source && cellsOf(gesture.source).some((cell) => sameCell(cell, gesture.aim))) {
      // Still over the machine the line comes out of: never led around back into it.
      gesture.path = { ...gesture.path, cells: gesture.path.cells.slice(0, 1), end: null };
      return;
    }
    const hadEnd = gesture.path.end !== null;
    gesture.path = extendPath(this.host.room, this.pieces, gesture.path, gesture.aim);
    // A tick in the fingertips when the line reaches a machine or a hatch.
    if (gesture.path.end && !hadEnd) navigator.vibrate?.(12);
  }

  private moveTo(gesture: Extract<Gesture, { kind: 'move' }>, at: Cell): void {
    const { room } = this.host;
    if (gesture.isNew) {
      const [piece] = gesture.originals;
      const half = sizeOf(piece.type) / 2;
      const lift = this.lifts ? PIECE_LIFT : 0;
      this.setDown(gesture, [{ ...piece, x: Math.round(at.x - half), y: Math.round(at.y - half - lift) }]);
      return;
    }
    const dx = Math.round(at.x - this.start.x);
    const dy = Math.round(at.y - this.start.y - this.liftAt(at, PIECE_LIFT));
    const moved = gesture.originals.map((piece) => ({ ...piece, x: piece.x + dx, y: piece.y + dy }));
    if (dx === 0 && dy === 0) {
      gesture.placed = gesture.originals;
      gesture.problem = null;
    } else this.setDown(gesture, moved, room);
  }

  /** Shows the pieces where they are asked for, or at the nearest place that fits. */
  private setDown(gesture: Extract<Gesture, { kind: 'move' }>, wanted: Piece[], room = this.host.room): void {
    const others = withoutPieces(this.pieces, new Set(wanted.map((piece) => piece.id)));
    const single = wanted.length === 1 ? wanted[0] : null;
    const hugsHull = single !== null && (single.type === 'hatchIn' || single.type === 'hatchOut' || (isMachine(single.type) && MACHINES[single.type].onHull));
    const isHatch = single?.type === 'hatchIn' || single?.type === 'hatchOut';
    for (const [dx, dy] of nearby(hugsHull ? SNAP_TO_HULL : SNAP)) {
      let placed = wanted.map((piece) => ({ ...piece, x: piece.x + dx, y: piece.y + dy }));
      if (refusal(room, others, placed) !== null) continue;
      if (hugsHull && (gesture.isNew || isHatch)) placed = [facingInward(room, placed[0])];
      gesture.placed = placed;
      gesture.problem = null;
      return;
    }
    gesture.placed = wanted;
    gesture.problem = refusal(room, others, wanted);
  }

  private eraseTo(gesture: Extract<Gesture, { kind: 'erase' }>, cell: Cell): void {
    const steps = Math.max(1, Math.abs(cell.x - gesture.last.x), Math.abs(cell.y - gesture.last.y));
    for (let i = 1; i <= steps; i++) {
      const at = {
        x: Math.round(gesture.last.x + ((cell.x - gesture.last.x) * i) / steps),
        y: Math.round(gesture.last.y + ((cell.y - gesture.last.y) * i) / steps),
      };
      const piece = pieceAt(this.pieces, at);
      if (piece) gesture.ids.add(piece.id);
    }
    gesture.last = cell;
  }

  /** The finger lifts: what the preview showed becomes the layout. */
  private finish(): void {
    const { gesture } = this;
    this.fresh = null;
    if (gesture?.kind === 'trace') this.commit(withPieces(this.pieces, this.tracedBelts(gesture)));
    else if (gesture?.kind === 'move') {
      if (gesture.problem === null && gesture.placed.length > 0) {
        const ids = gesture.placed.map((piece) => piece.id);
        this.commit(withPieces(this.pieces, gesture.placed));
        this.select(ids);
      } else if (gesture.problem !== null) this.host.toast(gesture.problem);
    } else if (gesture?.kind === 'area') this.selectArea(gesture.from, gesture.to);
    else if (gesture?.kind === 'erase' && gesture.ids.size > 0) this.commit(withoutPieces(this.pieces, gesture.ids));
  }

  private selectArea(from: Cell, to: Cell): void {
    const inside = (cell: Cell): boolean =>
      cell.x >= Math.min(from.x, to.x) && cell.x <= Math.max(from.x, to.x) && cell.y >= Math.min(from.y, to.y) && cell.y <= Math.max(from.y, to.y);
    this.select(this.pieces.filter((piece) => cellsOf(piece).some(inside)).map((piece) => piece.id));
  }

  /** The free spot with the most room around it, so belts can still reach the piece. */
  private placeAnywhere(piece: Piece): void {
    const { room } = this.host;
    let best: Piece | null = null;
    let bestSpace = -1;
    for (let y = 0; y < room.height; y++) {
      for (let x = 0; x < room.width; x++) {
        const placed = facingInward(room, { ...piece, x, y });
        const cells = cellsOf(placed);
        if (refusal(room, this.pieces, [placed]) !== null || cells.some((cell) => pieceAt(this.pieces, cell))) continue;
        if (!sendsToFloor(room, placed)) continue;
        const space = cells.reduce((sum, cell) => sum + MOVES.filter(([dx, dy]) => {
          const beside = { x: cell.x + dx, y: cell.y + dy };
          return isFloor(room, beside) && !pieceAt(this.pieces, beside);
        }).length, 0);
        if (space <= bestSpace) continue;
        best = placed;
        bestSpace = space;
      }
    }
    if (!best) {
      this.host.toast('Aucune place libre pour cette pièce.');
      return;
    }
    this.commit(withPieces(this.pieces, [best]));
    this.select([best.id]);
  }

  private commit(pieces: Piece[]): void {
    const unchanged = pieces.length === this.pieces.length && pieces.every((piece) => this.pieces.includes(piece));
    if (unchanged) return;
    this.history.remember(this.pieces);
    this.show(pieces);
  }

  private show(pieces: Piece[]): void {
    this.pieces = pieces;
    this.selected = new Set(pieces.filter((piece) => this.selected.has(piece.id)).map((piece) => piece.id));
    this.host.changed(true);
  }

  private select(ids: number[]): void {
    this.selected = new Set(ids);
    this.host.changed(false);
  }
}

function floorCell(at: Cell): Cell {
  return { x: Math.floor(at.x), y: Math.floor(at.y) };
}

function clampToRoom(room: Room, cell: Cell): Cell {
  return { x: Math.min(room.width - 1, Math.max(0, cell.x)), y: Math.min(room.height - 1, Math.max(0, cell.y)) };
}

/** Whole cell offsets within a distance, nearest first. */
function nearby(distance: number): [number, number][] {
  const reach = Math.floor(distance);
  const offsets: [number, number][] = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) if (Math.hypot(x, y) <= distance) offsets.push([x, y]);
  return offsets.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}
