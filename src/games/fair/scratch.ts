// -----------------------------------------------
// THE SCRAPER: a foil canvas over a grid of cells
// -----------------------------------------------
// The foil is painted once, then every stroke erases it ("destination-out"). How much of each cell is scratched
// is counted on a logical grid of SUB x SUB squares per cell, never read back from the pixels. A cell scratched
// past `revealShare` loses the rest of its foil by itself.

/** Logical squares per side of one cell. */
const SUB = 10;

export interface ScratchSetup {
  canvas: HTMLCanvasElement;
  cols: number;
  rows: number;
  revealShare: number;
  brushRadius: number;
  /** Paints the foil, in CSS pixels, before any stroke. */
  paintFoil: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  /** The scraper reaches a cell for the first time: the cell must show its content now. */
  onCellTouched: (cell: number) => void;
  /** A cell is scratched enough: its foil starts to fade. */
  onCellOpened: (cell: number) => void;
  /** Frames the foil of this cell takes to fade once opened. */
  fadeFrames: (cell: number) => number;
  /** A piece of stroke, ending at this point of the screen, of this length in CSS pixels. */
  onStroke: (clientX: number, clientY: number, length: number) => void;
  onStrokeEnd: () => void;
}

interface Point {
  x: number;
  y: number;
}

interface Fade {
  cell: number;
  framesLeft: number;
}

export class ScratchCover {
  private readonly setup: ScratchSetup;
  private readonly ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private readonly scratched: Uint8Array;
  private readonly scratchedPerCell: number[];
  private readonly touched: boolean[];
  private readonly opened: boolean[];
  private pointerId: number | null = null;
  private last: Point | null = null;
  private box: DOMRect | null = null;
  private fades: Fade[] = [];
  private fadeFrame = 0;
  private readonly resizeWatch: ResizeObserver;

  constructor(setup: ScratchSetup) {
    this.setup = setup;
    this.ctx = setup.canvas.getContext('2d');
    const cellCount = setup.cols * setup.rows;
    this.scratched = new Uint8Array(cellCount * SUB * SUB);
    this.scratchedPerCell = new Array(cellCount).fill(0);
    this.touched = new Array(cellCount).fill(false);
    this.opened = new Array(cellCount).fill(false);
    const canvas = setup.canvas;
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    this.resizeWatch = new ResizeObserver(() => this.layout());
    this.resizeWatch.observe(canvas);
  }

  destroy(): void {
    this.resizeWatch.disconnect();
    cancelAnimationFrame(this.fadeFrame);
    const canvas = this.setup.canvas;
    canvas.removeEventListener('pointerdown', this.onDown);
    canvas.removeEventListener('pointermove', this.onMove);
    canvas.removeEventListener('pointerup', this.onUp);
    canvas.removeEventListener('pointercancel', this.onUp);
  }

  /**
   * Sizes the canvas to its box at the screen's pixel density and paints the foil again; what was already
   * scratched is erased again square by square.
   */
  private layout(): void {
    const canvas = this.setup.canvas;
    const ctx = this.ctx;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!ctx || width === 0 || height === 0) return;
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    this.setup.paintFoil(ctx, width, height);
    // Erasing takes the paint's alpha: a see-through colour left by the foil would erase only part of it.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    this.eraseScratchedSquares();
  }

  private eraseScratchedSquares(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const across = this.setup.cols * SUB;
    const squareW = this.width / across;
    const squareH = this.height / (this.setup.rows * SUB);
    for (let index = 0; index < this.scratched.length; index++) {
      if (this.scratched[index] === 0) continue;
      const x = (index % across) * squareW;
      const y = Math.floor(index / across) * squareH;
      ctx.fillRect(x - 1, y - 1, squareW + 2, squareH + 2);
    }
    for (let cell = 0; cell < this.opened.length; cell++) {
      if (this.opened[cell]) this.eraseCell(cell, 1);
    }
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.setup.canvas.setPointerCapture(event.pointerId);
    this.box = this.setup.canvas.getBoundingClientRect();
    const point = this.toCanvas(event);
    this.last = point;
    this.strokeTo(point, point, event.clientX, event.clientY);
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId || this.last === null) return;
    // Coalesced events: every position the finger went through since the last frame, for a continuous stroke.
    const events = event.getCoalescedEvents?.() ?? [];
    const steps = events.length > 0 ? events : [event];
    for (const step of steps) {
      const point = this.toCanvas(step);
      this.strokeTo(this.last, point, step.clientX, step.clientY);
      this.last = point;
    }
  };

  private readonly onUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.last = null;
    this.setup.onStrokeEnd();
  };

  private toCanvas(event: PointerEvent): Point {
    const box = this.box ?? this.setup.canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  private strokeTo(from: Point, to: Point, clientX: number, clientY: number): void {
    const ctx = this.ctx;
    if (!ctx || this.width === 0) return;
    const radius = this.setup.brushRadius;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    // The cells about to be uncovered get their content first, before the foil leaves them.
    const samples = Math.max(1, Math.ceil(length / (radius / 2)));
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      this.touchAround(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x === from.x && to.y === from.y ? to.x + 0.01 : to.x, to.y);
    ctx.stroke();
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      this.markAround(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    }
    this.setup.onStroke(clientX, clientY, length);
  }

  /** Every cell the scraper's disc overlaps, even by a corner, is touched. */
  private touchAround(x: number, y: number): void {
    const radius = this.setup.brushRadius;
    const cellW = this.width / this.setup.cols;
    const cellH = this.height / this.setup.rows;
    const firstCol = clamp(Math.floor((x - radius) / cellW), 0, this.setup.cols - 1);
    const lastCol = clamp(Math.floor((x + radius) / cellW), 0, this.setup.cols - 1);
    const firstRow = clamp(Math.floor((y - radius) / cellH), 0, this.setup.rows - 1);
    const lastRow = clamp(Math.floor((y + radius) / cellH), 0, this.setup.rows - 1);
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const cell = row * this.setup.cols + col;
        if (this.touched[cell]) continue;
        this.touched[cell] = true;
        this.setup.onCellTouched(cell);
      }
    }
  }

  /** Marks the logical squares whose centre lies under the scraper's disc. */
  private markAround(x: number, y: number): void {
    const radius = this.setup.brushRadius;
    const across = this.setup.cols * SUB;
    const down = this.setup.rows * SUB;
    const squareW = this.width / across;
    const squareH = this.height / down;
    const firstX = clamp(Math.floor((x - radius) / squareW), 0, across - 1);
    const lastX = clamp(Math.floor((x + radius) / squareW), 0, across - 1);
    const firstY = clamp(Math.floor((y - radius) / squareH), 0, down - 1);
    const lastY = clamp(Math.floor((y + radius) / squareH), 0, down - 1);
    for (let gy = firstY; gy <= lastY; gy++) {
      for (let gx = firstX; gx <= lastX; gx++) {
        const dx = (gx + 0.5) * squareW - x;
        const dy = (gy + 0.5) * squareH - y;
        if (dx * dx + dy * dy > radius * radius) continue;
        const index = gy * across + gx;
        if (this.scratched[index] === 1) continue;
        this.scratched[index] = 1;
        const cell = Math.floor(gy / SUB) * this.setup.cols + Math.floor(gx / SUB);
        this.scratchedPerCell[cell]++;
        if (!this.opened[cell] && this.scratchedPerCell[cell] >= this.setup.revealShare * SUB * SUB) this.open(cell);
      }
    }
  }

  private open(cell: number): void {
    this.opened[cell] = true;
    this.fades.push({ cell, framesLeft: Math.max(1, this.setup.fadeFrames(cell)) });
    if (this.fadeFrame === 0) this.fadeFrame = requestAnimationFrame(this.fadeStep);
    this.setup.onCellOpened(cell);
  }

  private readonly fadeStep = (): void => {
    for (const fade of this.fades) {
      fade.framesLeft--;
      // Erasing 1/(n+1) of what is left, n frames before the end, fades the foil evenly; the last frame erases all.
      this.eraseCell(fade.cell, 1 / (Math.max(0, fade.framesLeft) + 1));
    }
    this.fades = this.fades.filter((fade) => fade.framesLeft > 0);
    this.fadeFrame = this.fades.length > 0 ? requestAnimationFrame(this.fadeStep) : 0;
  };

  private eraseCell(cell: number, alpha: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const cellW = this.width / this.setup.cols;
    const cellH = this.height / this.setup.rows;
    const col = cell % this.setup.cols;
    const row = Math.floor(cell / this.setup.cols);
    ctx.globalAlpha = alpha;
    ctx.fillRect(col * cellW - 0.5, row * cellH - 0.5, cellW + 1, cellH + 1);
    ctx.globalAlpha = 1;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
