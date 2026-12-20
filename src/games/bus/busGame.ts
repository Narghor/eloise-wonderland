import { el, freeCanvas, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playHonk, playLose, playPop, playSeed, playThunk } from '../casino/fx/sound';
import { BUS_SKINS, depotBusSvg, drawRoadBus, personSprite, roundRect, type BusSkin } from './busArt';
import { BUS_HELP } from './busHelp';
import { busModel } from './busPatterns';
import { pointOn, type Road } from './busRoad';
import {
  buildPicture,
  SPACING,
  isCleared,
  isJammed,
  launch,
  launchRefusal,
  peopleLeft,
  roadOf,
  startState,
  step,
  type BusLevel,
  type FlowEvent,
  type FlowState,
} from './busLogic';
import { activeSkin, levelOf, saveBus, savedState, stateOf, type BusSave, type CurrentRide } from './busSave';

// -----------------------------------------------
// ONE LEVEL: THE CROWD, THE ROAD AND THE BUSES
// -----------------------------------------------
// Everything on the stage is placed in grid units (a person = 1) and turned into pixels at the end.

/** The third jam ends the level: it starts over. */
export const LIVES = 3;
/** Seconds for a bus to cross the width of the picture, about. */
const CROSSING_SECONDS = 1.2;
/** Buses shown in each waiting column. */
const SHOWN_IN_COLUMN = 4;

const FLIGHT_MS = 260;
const MERGE_MS = 420;
/** A person closing up takes this long for one cell, a little more for each cell further. */
const SLIDE_MS = 190;
const SLIDE_MORE_MS = 70;
/** In a file closing up, each person starts this long after the one ahead (shorter in long files). */
const RIPPLE_MS = 55;
const RIPPLE_MAX_MS = 600;
const ENTER_MS = 650;
/** People boarding at the same place go one after the other, this far apart. */
const BOARD_GAP_MS = 60;
/** A bus hops a little each time someone gets in. */
const BOUNCE_MS = 220;

interface BusActions {
  nextRide(): void;
  /** Plays the same level again from scratch. */
  restartRide(): void;
}

interface Point {
  x: number;
  y: number;
}

/** Where a bus is drawn, in grid units, and where its nose points. */
interface Pose extends Point {
  angle: number;
}

/** A person hopping from the crowd into their bus. */
interface Flier {
  color: number;
  from: Point;
  bus: number;
  start: number;
}

/** A person stepping forward into the place the one ahead left. */
interface Slider {
  from: Point;
  /** May be a little ahead: the file closes up front first, like a wave. */
  start: number;
  duration: number;
}

/** A full bus driving round to the way out, then down and away. */
interface Leaver {
  id: number;
  color: number;
  /** Where it was full: road place, and the distance along the loop. */
  pos: number;
  s: number;
  /** Road places gone by since, as the buses still on the road count them. */
  ticks: number;
  /** Distance driven since it was full. */
  driven: number;
}

/** A bit of sparkle: stars when a bus is full, confetti when the level is won. Grid units, per second. */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Pull down, grid units per second per second. */
  fall: number;
  color: string;
  size: number;
  start: number;
  life: number;
  kind: 'star' | 'paper';
  spin: number;
}

const SPARK_COLORS = ['#ffd23f', '#ff66c4', '#3fc4ff', '#6fe08f', '#ffffff', '#b98cff'];

/** A bus melting into another of its colour. */
interface Merger {
  color: number;
  from: Point;
  into: number;
  start: number;
  left: number;
}

type Piece = { kind: 'line'; x0: number; y0: number; x1: number; y1: number; len: number } | { kind: 'arc'; cx: number; cy: number; r: number; a0: number; sweep: number; len: number };

interface Layout {
  width: number;
  height: number;
  /** Pixels per grid unit. */
  cell: number;
  /** Pixels of the grid origin. */
  ox: number;
  oy: number;
  /** Grid y of the bottom of the canvas. */
  bottom: number;
  /** In grid units. */
  busLength: number;
  busWidth: number;
}

interface Theme {
  ground: [string, string];
  edge: string;
  tarmac: string;
  decor: string[];
  shape: 'flower' | 'dot' | 'flake' | 'leaf';
}

/** The scenery changes from one level to the next. */
const THEMES: readonly Theme[] = [
  { ground: ['#a6eaa9', '#72d69c'], edge: '#7d63c9', tarmac: '#e3d9ff', decor: ['#ff8fc7', '#ffe066', '#ffffff', '#b98cff'], shape: 'flower' },
  { ground: ['#fff0bf', '#ffd98a'], edge: '#3f8fd8', tarmac: '#d6ecff', decor: ['#ffffff', '#ffb38a', '#7fd6ff'], shape: 'dot' },
  { ground: ['#f3f9ff', '#cfe5ff'], edge: '#e0609e', tarmac: '#ffe0ef', decor: ['#ffffff', '#9fcaff'], shape: 'flake' },
  { ground: ['#ffdcf0', '#ffbfe1'], edge: '#2fa36b', tarmac: '#d2f5e3', decor: ['#ffffff', '#ffe066', '#8fd3ff', '#b98cff'], shape: 'dot' },
  { ground: ['#ffe4b8', '#ffc98a'], edge: '#e07a3a', tarmac: '#ffe9d4', decor: ['#ff8a3d', '#e8b100', '#c9542c'], shape: 'leaf' },
];

/** A point along open pieces; beyond either end it goes on straight. */
function walk(pieces: Piece[], d: number): Point {
  if (d < 0) {
    const first = pieces[0];
    if (first.kind === 'line') {
      const k = d / first.len;
      return { x: first.x0 + (first.x1 - first.x0) * k, y: first.y0 + (first.y1 - first.y0) * k };
    }
  }
  let rest = Math.max(0, d);
  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    const last = i === pieces.length - 1;
    if (rest > piece.len && !last) {
      rest -= piece.len;
      continue;
    }
    const t = piece.len > 0 ? rest / piece.len : 0;
    if (piece.kind === 'line') return { x: piece.x0 + (piece.x1 - piece.x0) * t, y: piece.y0 + (piece.y1 - piece.y0) * t };
    const a = piece.a0 + piece.sweep * Math.min(1, t);
    return { x: piece.cx + piece.r * Math.cos(a), y: piece.cy + piece.r * Math.sin(a) };
  }
  return { x: 0, y: 0 };
}

function length(pieces: Piece[]): number {
  return pieces.reduce((sum, piece) => sum + piece.len, 0);
}

export class BusGame {
  private readonly level: BusLevel;
  private readonly road: Road;
  /** Each road place's distance along the loop, growing all the way round. */
  private readonly placeS: number[];
  private readonly wayIn: Piece[];
  private readonly wayOut: Piece[];
  private state: FlowState;
  private readonly total: number;
  private readonly skin: BusSkin;
  private readonly theme: Theme;
  private readonly canvas = el('canvas', { class: 'bus-canvas' });
  private readonly ctx: CanvasRenderingContext2D;
  private background: HTMLCanvasElement = document.createElement('canvas');
  private crowd: HTMLCanvasElement = document.createElement('canvas');
  private sprites: HTMLCanvasElement[] = [];
  private layout!: Layout;
  private dpr = 1;
  private readonly depot = el('div', { class: 'bus-depot' });
  private readonly livesEl = el('span', { class: 'bus-lives', 'aria-label': 'Vies' });
  private readonly progressFill = el('span', { class: 'bus-progress-fill' });
  private readonly progressText = el('span', { class: 'bus-progress-text' });
  private readonly roadPill = el('span', { class: 'bus-road-pill' });
  private readonly speedButton = el('button', { class: 'bus-speed', type: 'button' });
  private readonly message = el('p', { class: 'bus-message', role: 'status' });
  private readonly endPanel = el('div', { class: 'bus-end-panel' });
  private fliers: Flier[] = [];
  private readonly sliders = new Map<number, Slider>();
  private leavers: Leaver[] = [];
  private mergers: Merger[] = [];
  private sparks: Spark[] = [];
  /** When each bus last took someone in, for its little hop. */
  private readonly boardedAt = new Map<number, number>();
  /** Buses still driving up the way in: when they were sent. */
  private readonly entering = new Map<number, number>();
  private looping = false;
  private lastFrame = 0;
  private acc = 0;
  private lastSave = 0;
  private dirty = false;
  private over = false;
  private messageTimer = 0;
  private soundAt = 0;
  private soundStep = 0;

  constructor(
    root: HTMLElement,
    private readonly save: BusSave,
    private readonly ride: CurrentRide,
    private readonly actions: BusActions,
  ) {
    this.level = levelOf(ride.level);
    this.road = roadOf(this.level);
    this.placeS = this.unwrapPlaces();
    [this.wayIn, this.wayOut] = this.gateRoads();
    this.state = stateOf(ride.state);
    this.skin = activeSkin(save);
    this.theme = THEMES[(ride.number - 1) % THEMES.length];
    this.total = this.level.picture.cells.filter((cell) => cell >= 0).length;
    this.ctx = this.canvas.getContext('2d')!;

    this.speedButton.addEventListener('click', () => {
      this.save.fast = !this.save.fast;
      saveBus(this.save);
      this.refreshHud();
    });
    root.append(
      el(
        'div',
        { class: 'bus-screen bus-play' },
        topBar(`Niveau ${ride.number} · ${ride.challenge ? 'Défi du jour' : difficultyName(ride.difficulty)}`, helpSlot(BUS_HELP, this.livesEl)),
        el(
          'div',
          { class: 'bus-hud' },
          el('span', { class: 'bus-progress' }, this.progressFill, this.progressText),
          this.roadPill,
          this.speedButton,
        ),
        el('div', { class: 'bus-stage' }, this.canvas),
        this.message,
        this.depot,
        this.endPanel,
      ),
    );
    this.fit();
    this.paintDepot();
    this.refreshHud();
    this.refreshLives();
    this.draw(performance.now());
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    armSoundUnlock();
    openHelpOnFirstVisit(BUS_HELP);
    if (this.state.road.length > 0) this.startLoop();
  }

  dispose(): void {
    this.looping = false;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.clearTimeout(this.messageTimer);
    if (!this.over) this.persist();
    freeCanvas(this.background, this.crowd, ...this.sprites);
  }

  // -----------------------------------------------
  // THE ROAD'S SHAPE
  // -----------------------------------------------

  private unwrapPlaces(): number[] {
    const out: number[] = [];
    let add = 0;
    this.road.spots.forEach((spot, k) => {
      if (k > 0 && spot.s + add < out[k - 1]) add += this.road.length;
      out.push(spot.s + add);
    });
    return out;
  }

  /** The way in (up the right lane of the station road, turning right onto the loop) and the way out (turning right off the loop, down the left lane). */
  private gateRoads(): [Piece[], Piece[]] {
    const { x, y, turn } = this.road.gate;
    const half = this.road.width / 2;
    const far = y + this.road.width * 6;
    const inLane = x + half;
    const outLane = x - half;
    const wayIn: Piece[] = [
      { kind: 'line', x0: inLane, y0: far, x1: inLane, y1: y + turn, len: far - y - turn },
      { kind: 'arc', cx: inLane + turn, cy: y + turn, r: turn, a0: Math.PI, sweep: Math.PI / 2, len: (Math.PI / 2) * turn },
    ];
    const wayOut: Piece[] = [
      { kind: 'arc', cx: outLane - turn, cy: y + turn, r: turn, a0: -Math.PI / 2, sweep: Math.PI / 2, len: (Math.PI / 2) * turn },
      { kind: 'line', x0: outLane, y0: y + turn, x1: outLane, y1: far, len: far - y - turn },
    ];
    return [wayIn, wayOut];
  }

  /** Distance along the loop of a bus between place `pos` and the next: a smooth curve through the places, so it never jerks. */
  private busS(pos: number, frac: number): number {
    const n = this.placeS.length;
    const at = (k: number) => {
      const lap = Math.floor(k / n);
      return this.placeS[k - lap * n] + lap * this.road.length;
    };
    const a = at(pos - 1);
    const b = at(pos);
    const c = at(pos + 1);
    const d = at(pos + 2);
    const m0 = (c - a) / 2;
    const m1 = (d - b) / 2;
    const t = frac;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c + (t3 - t2) * m1;
  }

  /** A bus whose middle is at distance `d` along a route: between its nose and its tail, nose first. */
  private poseOn(route: (d: number) => Point, d: number): Pose {
    const half = this.layout.busLength / 2;
    const nose = route(d + half);
    const tail = route(d - half);
    return { x: (nose.x + tail.x) / 2, y: (nose.y + tail.y) / 2, angle: Math.atan2(nose.y - tail.y, nose.x - tail.x) };
  }

  private loopAt = (s: number): Point => pointOn(this.road, s);

  /** Grid units driven per second. */
  private speed(): number {
    return this.rate() * (this.road.length / this.road.spots.length);
  }

  /** Road places per second. */
  private rate(): number {
    return (this.level.picture.width / CROSSING_SECONDS) * (this.save.fast ? 2 : 1);
  }

  // -----------------------------------------------
  // LAYOUT AND STATIC LAYERS
  // -----------------------------------------------

  private readonly onResize = (): void => {
    this.fit();
    this.draw(performance.now());
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) this.persist();
  };

  private fit(): void {
    const cols = this.level.picture.width;
    const road = this.road;
    const stageW = Math.min(window.innerWidth - 24, 520);
    const roomH = Math.max(280, window.innerHeight - 56 - 44 - 190);
    const pad = 8;
    const minX = Math.min(-0.4, road.bounds.minX);
    const maxX = Math.max(cols + 0.4, road.bounds.maxX);
    const minY = Math.min(-0.4, road.bounds.minY);
    const bottom = road.gate.y + road.width * 2.8;
    const cell = Math.max(4, Math.min((stageW - 2 * pad) / (maxX - minX), (roomH - pad) / (bottom - minY), 22));
    const width = Math.ceil((maxX - minX) * cell + 2 * pad);
    const height = Math.ceil((bottom - minY) * cell + pad);
    const spacing = road.length / road.spots.length;
    const busWidth = road.width * 0.74;
    const busLength = Math.max(busWidth * 1.6, Math.min(road.width * 2.1, SPACING * spacing * 0.85));
    this.layout = { width, height, cell, ox: pad - minX * cell, oy: pad - minY * cell, bottom, busLength, busWidth };
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    freeCanvas(...this.sprites);
    this.sprites = this.level.picture.colors.map((color) => personSprite(color, cell * this.dpr));
    this.paintBackground();
    this.paintCrowd();
  }

  private px(p: Point): Point {
    return { x: this.layout.ox + p.x * this.layout.cell, y: this.layout.oy + p.y * this.layout.cell };
  }

  private layer(): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = document.createElement('canvas');
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(this.dpr, this.dpr);
    return [canvas, ctx];
  }

  /** Ground, plaza under the crowd, the road and the way to the bus station. Drawn once per size. */
  private paintBackground(): void {
    freeCanvas(this.background);
    const [canvas, ctx] = this.layer();
    const l = this.layout;
    const c = l.cell;
    const { width: cols, height: rows } = this.level.picture;
    const ground = ctx.createLinearGradient(0, 0, 0, l.height);
    ground.addColorStop(0, this.theme.ground[0]);
    ground.addColorStop(1, this.theme.ground[1]);
    ctx.fillStyle = ground;
    roundRect(ctx, 0, 0, l.width, l.height, 22);
    ctx.fill();
    this.paintDecor(ctx);
    // The plaza the crowd stands on.
    const corner = this.px({ x: 0, y: 0 });
    const margin = Math.max(3, c * 0.22);
    ctx.fillStyle = 'rgb(60 30 90 / 0.16)';
    roundRect(ctx, corner.x - margin + 1, corner.y - margin + 3, cols * c + 2 * margin, rows * c + 2 * margin, 10);
    ctx.fill();
    ctx.fillStyle = '#fff4e6';
    roundRect(ctx, corner.x - margin, corner.y - margin, cols * c + 2 * margin, rows * c + 2 * margin, 10);
    ctx.fill();
    // The notches are ground, with the road climbing in.
    for (const notch of this.level.plan.notches) {
      const top = notch.side === 'bottom' ? rows - notch.depth : -0.5;
      const bottom = notch.side === 'bottom' ? rows + 0.5 : notch.depth;
      const at = this.px({ x: notch.col, y: top });
      ctx.fillStyle = ground;
      roundRect(ctx, at.x + 1, at.y + 1, notch.width * c - 2, (bottom - top) * c - 2, Math.min(10, (notch.width * c) / 3));
      ctx.fill();
    }
    this.paintRoad(ctx);
    this.background = canvas;
  }

  /** Little flowers, shells, snowflakes or leaves scattered on the ground. */
  private paintDecor(ctx: CanvasRenderingContext2D): void {
    const l = this.layout;
    const r = Math.max(2, l.cell * 0.18);
    for (let i = 0; i < 40; i++) {
      const x = (((i * 97) % 101) / 101) * l.width;
      const y = (((i * 61 + 17) % 103) / 103) * l.height;
      const color = this.theme.decor[i % this.theme.decor.length];
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      switch (this.theme.shape) {
        case 'flower':
          for (let p = 0; p < 5; p++) {
            const a = (p * 2 * Math.PI) / 5;
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'flake':
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          for (let p = 0; p < 3; p++) {
            const a = (p * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(a) * r * 1.3, y - Math.sin(a) * r * 1.3);
            ctx.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
            ctx.stroke();
          }
          break;
        case 'leaf':
          ctx.beginPath();
          ctx.ellipse(x, y, r * 1.4, r * 0.7, (i * 0.9) % Math.PI, 0, Math.PI * 2);
          ctx.fill();
          break;
        default:
          ctx.beginPath();
          ctx.arc(x, y, r * (0.7 + (i % 3) * 0.25), 0, Math.PI * 2);
          ctx.fill();
      }
    }
  }

  private loopPath(): Path2D {
    const path = new Path2D();
    const c = this.layout.cell;
    for (const piece of this.road.pieces) {
      if (piece.kind === 'line') {
        const a = this.px({ x: piece.x1, y: piece.y1 });
        path.lineTo(a.x, a.y);
      } else {
        const centre = this.px({ x: piece.cx, y: piece.cy });
        path.arc(centre.x, centre.y, piece.r * c, piece.a0, piece.a0 + piece.sweep, piece.sweep < 0);
      }
    }
    path.closePath();
    return path;
  }

  private openPath(pieces: Piece[]): Path2D {
    const path = new Path2D();
    const c = this.layout.cell;
    for (const piece of pieces) {
      if (piece.kind === 'line') {
        const a = this.px({ x: piece.x0, y: piece.y0 });
        const b = this.px({ x: piece.x1, y: piece.y1 });
        path.lineTo(a.x, a.y);
        path.lineTo(b.x, b.y);
      } else {
        const centre = this.px({ x: piece.cx, y: piece.cy });
        path.arc(centre.x, centre.y, piece.r * c, piece.a0, piece.a0 + piece.sweep, piece.sweep < 0);
      }
    }
    return path;
  }

  private paintRoad(ctx: CanvasRenderingContext2D): void {
    const l = this.layout;
    const c = l.cell;
    const roadW = this.road.width * c;
    const loop = this.loopPath();
    const gate = this.road.gate;
    // The station road: two lanes, straight down to the waiting buses.
    const station = new Path2D();
    const top = this.px({ x: gate.x, y: gate.y });
    station.moveTo(top.x, top.y);
    station.lineTo(top.x, l.height + 4);
    const turns = [this.openPath(this.wayIn), this.openPath(this.wayOut)];
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    // A soft shadow under the road lifts it off the ground.
    ctx.save();
    ctx.translate(0, 3);
    ctx.strokeStyle = 'rgb(50 25 80 / 0.16)';
    ctx.lineWidth = 2 * roadW + 9;
    ctx.stroke(station);
    ctx.lineWidth = roadW + 9;
    for (const turn of turns) ctx.stroke(turn);
    ctx.stroke(loop);
    ctx.restore();
    // Kerbs first under everything, then the tarmac over: the joins melt together.
    ctx.strokeStyle = this.theme.edge;
    ctx.lineWidth = 2 * roadW + 5;
    ctx.stroke(station);
    ctx.lineWidth = roadW + 5;
    for (const turn of turns) ctx.stroke(turn);
    ctx.stroke(loop);
    ctx.strokeStyle = this.theme.tarmac;
    ctx.lineWidth = 2 * roadW;
    ctx.stroke(station);
    ctx.lineWidth = roadW;
    for (const turn of turns) ctx.stroke(turn);
    ctx.stroke(loop);
    // Dashes down the middle.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, c * 0.12);
    ctx.setLineDash([Math.max(4, c * 0.7), Math.max(4, c * 0.7)]);
    ctx.stroke(loop);
    const middle = new Path2D();
    middle.moveTo(top.x, top.y + roadW / 2 + 3);
    middle.lineTo(top.x, l.height + 4);
    ctx.stroke(middle);
    ctx.setLineDash([]);
    // Arrows: which way the buses drive.
    ctx.fillStyle = 'rgb(255 255 255 / 0.85)';
    const arrow = (at: Point, angle: number, size: number) => {
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.6, -size * 0.75);
      ctx.lineTo(-size * 0.2, 0);
      ctx.lineTo(-size * 0.6, size * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const size = Math.max(3, roadW * 0.22);
    const lowY = this.px({ x: 0, y: l.bottom }).y;
    arrow({ x: top.x + roadW / 2, y: (top.y + roadW + lowY) / 2 }, -Math.PI / 2, size);
    arrow({ x: top.x - roadW / 2, y: (top.y + roadW + lowY) / 2 }, Math.PI / 2, size);
    this.paintBusStop(ctx, top.x + roadW + 4, lowY, top.y + roadW / 2 + 8);
    for (let k = 1; k <= 4; k++) {
      const s = this.road.gate.enterS + (k * this.road.length) / 5;
      const a = this.loopAt(s - 0.3);
      const b = this.loopAt(s + 0.3);
      arrow(this.px(this.loopAt(s)), Math.atan2(b.y - a.y, b.x - a.x), size * 0.8);
    }
  }

  /** A bus stop sign beside the station road. */
  /** `roof`: the sign stays below this height, clear of the road. */
  private paintBusStop(ctx: CanvasRenderingContext2D, x: number, groundY: number, roof: number): void {
    const footY = Math.min(groundY, this.layout.height - 6);
    const size = Math.max(12, Math.min(24, this.layout.cell * 1.5, (footY - roof) / 1.6));
    const sx = Math.min(x + size * 0.4, this.layout.width - size - 4);
    const topY = footY - size * 1.6;
    ctx.fillStyle = 'rgb(50 25 80 / 0.18)';
    ctx.beginPath();
    ctx.ellipse(sx + size / 2, footY, size * 0.35, size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7fa6';
    roundRect(ctx, sx + size / 2 - 1.5, topY + size * 0.8, 3, footY - topY - size * 0.8, 1.5);
    ctx.fill();
    ctx.fillStyle = '#3a86ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    roundRect(ctx, sx, topY, size, size, size * 0.25);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(size * 0.38)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BUS', sx + size / 2, topY + size / 2 + 1);
  }

  /** Every person still waiting, drawn once; people moving are drawn on their own. */
  private paintCrowd(): void {
    freeCanvas(this.crowd);
    const [canvas] = this.layer();
    this.crowd = canvas;
    this.state.cells.forEach((color, cell) => {
      if (color >= 0 && !this.sliders.has(cell)) this.stamp(cell);
    });
  }

  private cellPoint(cell: number): Point {
    const width = this.level.picture.width;
    return { x: (cell % width) + 0.5, y: Math.floor(cell / width) + 0.5 };
  }

  private stamp(cell: number): void {
    const color = this.state.cells[cell];
    if (color < 0) return;
    const ctx = this.crowd.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const width = this.level.picture.width;
    const at = this.px({ x: cell % width, y: Math.floor(cell / width) });
    ctx.drawImage(this.sprites[color], Math.round(at.x * this.dpr), Math.round(at.y * this.dpr));
  }

  private wipe(cell: number): void {
    const ctx = this.crowd.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const width = this.level.picture.width;
    const at = this.px({ x: cell % width, y: Math.floor(cell / width) });
    const size = Math.ceil(this.layout.cell * this.dpr) + 1;
    ctx.clearRect(Math.round(at.x * this.dpr), Math.round(at.y * this.dpr), size, size);
  }

  /** Where the person of a cell is drawn right now (they may be stepping forward). */
  private personAt(cell: number, now: number): Point {
    const slider = this.sliders.get(cell);
    const to = this.cellPoint(cell);
    if (!slider) return to;
    const k = Math.min(1, Math.max(0, (now - slider.start) / slider.duration));
    // Gentle start and gentle stop.
    const e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
    return { x: slider.from.x + (to.x - slider.from.x) * e, y: slider.from.y + (to.y - slider.from.y) * e };
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  /** Where every bus on the road is, and the leaving ones, by id. */
  private poses(now: number): Map<number, Pose> {
    const frac = this.looping ? Math.min(1, this.acc) : 0;
    const poses = new Map<number, Pose>();
    const inLength = length(this.wayIn);
    for (const bus of this.state.road) {
      const s = this.busS(bus.pos, frac);
      const sent = this.entering.get(bus.id);
      if (sent === undefined) {
        poses.set(bus.id, this.poseOn(this.loopAt, s));
        continue;
      }
      // Still coming up the way in: it catches up with its place on the loop.
      const k = Math.min(1, (now - sent) / ENTER_MS);
      const ease = 1 - (1 - k) ** 3;
      const onLoop = (((s - this.road.gate.enterS) % this.road.length) + this.road.length) % this.road.length;
      const route = (d: number) => (d < inLength ? walk(this.wayIn, d) : this.loopAt(this.road.gate.enterS + d - inLength));
      poses.set(bus.id, this.poseOn(route, onLoop + inLength * ease));
      if (k >= 1 && onLoop > this.layout.busLength) this.entering.delete(bus.id);
    }
    for (const leaver of this.leavers) poses.set(leaver.id, this.poseOn((d) => this.leaverRoute(leaver, d), leaver.driven));
    return poses;
  }

  /** Distance along the loop from `s` to the way out. */
  private toGate(s: number): number {
    return (((this.road.gate.leaveS - s) % this.road.length) + this.road.length) % this.road.length;
  }

  private leaverRoute(leaver: Leaver, d: number): Point {
    const toGate = this.toGate(leaver.s);
    return d < toGate ? this.loopAt(leaver.s + d) : walk(this.wayOut, d - toGate);
  }

  /** A bus that just got full (or the last ones, at the end) heads for the way out. */
  private leave(id: number, color: number, pos: number): void {
    const ticks = Math.min(1, Math.max(0, this.acc));
    this.leavers.push({ id, color, pos, s: this.busS(pos, ticks), ticks, driven: 0 });
    this.entering.delete(id);
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    const l = this.layout;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.background, 0, 0);
    // People stepping forward land in the crowd layer when they arrive.
    for (const [cell, slider] of this.sliders) {
      if (now - slider.start >= slider.duration) {
        this.sliders.delete(cell);
        this.stamp(cell);
      }
    }
    ctx.drawImage(this.crowd, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const c = l.cell;
    for (const cell of this.sliders.keys()) {
      const color = this.state.cells[cell];
      if (color < 0) continue;
      const at = this.px(this.personAt(cell, now));
      ctx.drawImage(this.sprites[color], at.x - c / 2, at.y - c / 2, c, c);
    }
    const colors = this.level.picture.colors;
    const poses = this.poses(now);
    const hop = (id: number) => {
      const at = this.boardedAt.get(id);
      if (at === undefined) return 1;
      const k = (now - at) / BOUNCE_MS;
      return k >= 1 || k < 0 ? 1 : 1 + 0.13 * Math.sin(k * Math.PI);
    };
    const drawBus = (pose: Pose, color: number, label: string, scale = 1, alpha = 1) => {
      const at = this.px(pose);
      drawRoadBus(ctx, at.x, at.y, pose.angle, l.busLength * c, l.busWidth * c, colors[color], label, scale, alpha, this.skin);
    };
    for (const leaver of this.leavers) drawBus(poses.get(leaver.id)!, leaver.color, '✓', hop(leaver.id));
    for (const bus of this.state.road) drawBus(poses.get(bus.id)!, bus.color, String(bus.left), hop(bus.id));
    this.mergers = this.mergers.filter((merger) => now - merger.start < MERGE_MS && poses.has(merger.into));
    for (const merger of this.mergers) {
      const k = (now - merger.start) / MERGE_MS;
      const target = poses.get(merger.into)!;
      const pose = { x: merger.from.x + (target.x - merger.from.x) * k, y: merger.from.y + (target.y - merger.from.y) * k, angle: target.angle };
      drawBus(pose, merger.color, String(merger.left), 1 - 0.4 * k, 1 - k);
    }
    // People hopping in, on top of everything.
    this.fliers = this.fliers.filter((flier) => now - flier.start < FLIGHT_MS && poses.has(flier.bus));
    for (const flier of this.fliers) {
      // People boarding one after the other wait their turn where they stand.
      const k = Math.max(0, (now - flier.start) / FLIGHT_MS);
      const target = poses.get(flier.bus)!;
      const at = this.px({ x: flier.from.x + (target.x - flier.from.x) * k, y: flier.from.y + (target.y - flier.from.y) * k });
      const size = c * (1 - 0.4 * k + 0.2 * Math.sin(k * Math.PI));
      ctx.drawImage(this.sprites[flier.color], at.x - size / 2, at.y - size / 2 - Math.sin(k * Math.PI) * 10, size, size);
    }
    this.drawSparks(ctx, now);
  }

  private drawSparks(ctx: CanvasRenderingContext2D, now: number): void {
    this.sparks = this.sparks.filter((spark) => now - spark.start < spark.life);
    const c = this.layout.cell;
    for (const spark of this.sparks) {
      const k = (now - spark.start) / spark.life;
      if (k < 0) continue;
      const t = (now - spark.start) / 1000;
      const at = this.px({ x: spark.x + spark.vx * t, y: spark.y + spark.vy * t + 0.5 * spark.fall * t * t });
      const size = spark.size * c * (spark.kind === 'star' ? 1 - 0.5 * k : 1);
      ctx.save();
      ctx.globalAlpha = 1 - k * k;
      ctx.translate(at.x, at.y);
      ctx.rotate(spark.spin * t);
      ctx.fillStyle = spark.color;
      if (spark.kind === 'paper') {
        // A falling paper turns over: it looks thinner, then wider.
        ctx.scale(1, Math.abs(Math.cos(t * 7 + spark.spin)) * 0.8 + 0.2);
        ctx.fillRect(-size / 2, -size / 3, size, (size * 2) / 3);
      } else {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const d = i % 2 === 0 ? size : size * 0.45;
          ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Stars bursting out of a point. */
  private burst(at: Point, colors: string[], count: number, start: number): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 2.5 + Math.random() * 3.5;
      this.sparks.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 1.5,
        fall: 6,
        color: colors[i % colors.length],
        size: 0.35 + Math.random() * 0.25,
        start,
        life: 520 + Math.random() * 260,
        kind: 'star',
        spin: (Math.random() - 0.5) * 6,
      });
    }
  }

  /** Confetti raining over the whole stage. */
  private confetti(now: number): void {
    const { width, height } = this.level.picture;
    for (let i = 0; i < 90; i++) {
      this.sparks.push({
        x: -2 + Math.random() * (width + 4),
        y: -3 - Math.random() * height * 0.5,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 3,
        fall: height * 0.6,
        color: SPARK_COLORS[i % SPARK_COLORS.length],
        size: 0.45 + Math.random() * 0.35,
        start: now + Math.random() * 500,
        life: 1800 + Math.random() * 900,
        kind: 'paper',
        spin: (Math.random() - 0.5) * 8,
      });
    }
    this.startLoop();
  }

  // -----------------------------------------------
  // THE LOOP
  // -----------------------------------------------

  private startLoop(): void {
    if (this.looping) return;
    this.looping = true;
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    if (!this.looping) return;
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.over && this.state.road.length > 0) {
      this.acc += dt * this.rate();
      let ticks = 0;
      while (this.acc >= 1 && ticks < 12 && !this.over) {
        this.acc -= 1;
        ticks++;
        this.tick(now);
      }
      if (ticks === 12) this.acc = 0;
    } else {
      this.acc = 0;
    }
    // Full buses keep the pace of the others to the way out, then drive down and away.
    const rate = this.rate();
    const speed = this.speed();
    for (const leaver of this.leavers) {
      if (leaver.driven < this.toGate(leaver.s)) {
        leaver.ticks += dt * rate;
        const whole = Math.floor(leaver.ticks);
        leaver.driven = this.busS(leaver.pos + whole, leaver.ticks - whole) - leaver.s;
      } else {
        leaver.driven += dt * speed;
      }
    }
    this.leavers = this.leavers.filter((leaver) => leaver.driven < this.toGate(leaver.s) + length(this.wayOut) + this.layout.busLength);
    if (this.dirty && now - this.lastSave > 1500) this.persist();
    this.draw(now);
    const busy = this.state.road.length > 0 || this.fliers.length > 0 || this.leavers.length > 0 || this.mergers.length > 0 || this.sliders.size > 0 || this.sparks.length > 0;
    if (busy) requestAnimationFrame(this.frame);
    else this.looping = false;
  };

  private tick(now: number): void {
    const before = new Map(this.state.road.map((bus) => [bus.id, { ...bus }]));
    const events = step(this.level, this.state);
    if (events.length > 0) this.dirty = true;
    this.handle(events, now, before);
    if (isCleared(this.state)) this.win();
    else if (isJammed(this.level, this.state)) this.jam();
  }

  private handle(events: FlowEvent[], now: number, before: Map<number, { pos: number; color: number; left: number }>): void {
    let boarded = false;
    for (const event of events) {
      if (event.kind === 'board') {
        const turn = now + event.rank * BOARD_GAP_MS;
        this.fliers.push({ color: event.color, from: this.personAt(event.cell, now), bus: event.bus, start: turn });
        // The hop comes when the person lands in the bus.
        this.boardedAt.set(event.bus, turn + FLIGHT_MS * 0.8);
        this.sliders.delete(event.cell);
        this.wipe(event.cell);
        const ripple = Math.min(RIPPLE_MS, RIPPLE_MAX_MS / Math.max(1, event.moves.length));
        event.moves.forEach(([from, to], rank) => {
          const at = this.personAt(from, now);
          const end = this.cellPoint(to);
          const cells = Math.hypot(end.x - at.x, end.y - at.y);
          this.sliders.delete(from);
          this.wipe(from);
          this.sliders.set(to, { from: at, start: now + rank * ripple, duration: SLIDE_MS + SLIDE_MORE_MS * Math.max(0, cells - 1) });
        });
        boarded = true;
      } else if (event.kind === 'full') {
        const bus = before.get(event.bus);
        if (bus) {
          this.leave(event.bus, bus.color, bus.pos + 1);
          const leaver = this.leavers[this.leavers.length - 1];
          this.burst(this.loopAt(leaver.s), ['#ffd23f', '#ffffff', this.level.picture.colors[bus.color]], 12, (this.boardedAt.get(event.bus) ?? now) + 60);
        }
        playPop();
      }
    }
    if (boarded) {
      if (now - this.soundAt > 900) this.soundStep = 0;
      if (now - this.soundAt > 65) {
        playSeed(this.soundStep++);
        this.soundAt = now;
      }
      this.refreshHud();
    }
    if (events.some((event) => event.kind === 'full')) this.refreshHud();
  }

  // -----------------------------------------------
  // THE WAITING BUSES
  // -----------------------------------------------

  private paintDepot(): void {
    const colors = this.level.picture.colors;
    this.depot.style.setProperty('--columns', String(this.state.queues.length));
    this.depot.replaceChildren(
      ...this.state.queues.map((queue, column) => {
        const stack = el('div', { class: 'bus-column' });
        if (queue.length === 0) {
          stack.append(el('span', { class: 'bus-column-empty', text: 'Vide' }));
          return stack;
        }
        queue.slice(0, SHOWN_IN_COLUMN).forEach((bus, rank) => {
          const card = el(rank === 0 ? 'button' : 'span', { class: `bus-card${rank === 0 ? ' is-front' : ''}` });
          card.innerHTML = depotBusSvg(colors[bus.color], bus.seats, this.skin, rank > 0 && bus.hidden === true);
          if (rank > 0 && bus.hidden) card.setAttribute('aria-label', 'Bus mystère');
          if (rank === 0) {
            card.setAttribute('type', 'button');
            card.setAttribute('aria-label', `Envoyer le bus de ${bus.seats} places`);
            card.addEventListener('click', () => this.onLaunch(column, card));
          }
          stack.append(card);
        });
        if (queue.length > SHOWN_IN_COLUMN) stack.append(el('span', { class: 'bus-column-more', text: `+${queue.length - SHOWN_IN_COLUMN}` }));
        return stack;
      }),
    );
  }

  /** A full bus still on its way out is passing the way in. */
  private leaverAtGate(): boolean {
    const room = SPACING * (this.road.length / this.road.spots.length);
    return this.leavers.some((leaver) => {
      if (leaver.driven >= this.toGate(leaver.s)) return false;
      const s = leaver.s + leaver.driven;
      const gap = (((s - this.road.gate.enterS) % this.road.length) + this.road.length) % this.road.length;
      return gap < room || gap > this.road.length - room;
    });
  }

  private onLaunch(column: number, card: HTMLElement): void {
    if (this.over) return;
    const refusal = launchRefusal(this.level, this.state, column) ?? (this.leaverAtGate() ? 'entryBusy' : null);
    if (refusal === 'roadFull') {
      this.refuse(card, 'La route est pleine !');
      return;
    }
    if (refusal === 'entryBusy') {
      this.refuse(card, 'Attends que l’entrée se libère…');
      return;
    }
    if (refusal) return;
    const now = performance.now();
    const poses = this.poses(now);
    const before = new Map(this.state.road.map((bus) => [bus.id, { ...bus }]));
    const newId = this.state.nextId;
    const events = launch(this.level, this.state, column);
    this.entering.set(newId, now);
    playHonk();
    for (const event of events) {
      if (event.kind !== 'merge') continue;
      playChime();
      this.say('Trois bus de la même couleur : ils fusionnent !');
      const into = this.state.road.find((bus) => bus.id === event.into);
      const target = poses.get(event.into);
      if (target) this.burst(target, ['#ffffff', '#ffd23f'], 10, now + MERGE_MS * 0.7);
      for (const id of event.from) {
        const gone = before.get(id);
        const from = poses.get(id) ?? walk(this.wayIn, 0);
        this.entering.delete(id);
        this.mergers.push({ color: into?.color ?? 0, from, into: event.into, start: now, left: gone?.left ?? 0 });
      }
    }
    this.dirty = true;
    this.persist();
    this.flyAway(card);
    this.paintDepot();
    // The next bus rolls up; a mystery bus turns round to show its colour.
    const front = this.depot.children[column]?.querySelector('.bus-card.is-front');
    front?.classList.add(this.state.queues[column][0]?.hidden ? 'is-revealing' : 'is-arriving');
    this.refreshHud();
    this.startLoop();
  }

  /** The bus just sent leaves its column with a little jump, towards the road. */
  private flyAway(card: HTMLElement): void {
    const box = card.getBoundingClientRect();
    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.classList.add('bus-card-ghost');
    Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px` });
    document.body.append(ghost);
    const flight = ghost.animate(
      [
        { transform: 'translateY(0) scale(1)', opacity: 1 },
        { transform: 'translateY(-14px) scale(1.08)', opacity: 1, offset: 0.35 },
        { transform: 'translateY(-70px) scale(0.55)', opacity: 0 },
      ],
      { duration: 420, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
    );
    flight.onfinish = () => ghost.remove();
  }

  private refuse(card: HTMLElement, text: string): void {
    playThunk();
    this.say(text, 'bad');
    card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 });
  }

  // -----------------------------------------------
  // HUD
  // -----------------------------------------------

  private refreshHud(): void {
    const left = peopleLeft(this.state);
    const done = this.total - left;
    this.progressFill.style.width = `${(100 * done) / this.total}%`;
    this.progressText.textContent = left === 0 ? 'Tout le monde est monté !' : `${left} passager${left > 1 ? 's' : ''}`;
    this.roadPill.textContent = `🚌 ${this.state.road.length}/${this.state.roadCap}`;
    this.roadPill.classList.toggle('is-full', this.state.road.length >= this.state.roadCap);
    this.speedButton.textContent = this.save.fast ? '×2 ▸▸' : '×1 ▸';
    this.speedButton.classList.toggle('is-fast', this.save.fast);
  }

  private refreshLives(): void {
    const left = Math.max(0, LIVES - this.ride.jams);
    this.livesEl.replaceChildren(...Array.from({ length: LIVES }, (_, i) => el('span', { class: i < left ? 'bus-heart' : 'bus-heart is-gone', text: '♥' })));
    this.livesEl.setAttribute('aria-label', `${left} vie${left > 1 ? 's' : ''}`);
  }

  private say(text: string, tone: 'info' | 'bad' = 'info'): void {
    this.message.textContent = text;
    this.message.classList.toggle('is-bad', tone === 'bad');
    this.message.classList.add('is-shown');
    window.clearTimeout(this.messageTimer);
    this.messageTimer = window.setTimeout(() => this.message.classList.remove('is-shown'), 2600);
  }

  // -----------------------------------------------
  // SAVING AND ENDINGS
  // -----------------------------------------------

  private persist(): void {
    this.ride.state = savedState(this.state);
    saveBus(this.save);
    this.dirty = false;
    this.lastSave = performance.now();
  }

  /** The road is full and stuck: a life, and one more place on the road. */
  private jam(): void {
    this.ride.jams++;
    this.refreshLives();
    playLose();
    if (this.ride.jams >= LIVES) {
      this.lose();
      return;
    }
    this.state.roadCap++;
    this.state.idle = 0;
    this.persist();
    this.refreshHud();
    this.say('Embouteillage ! Tu perds une vie, la route gagne une place.', 'bad');
    this.canvas.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }

  /** The level is saved back to its start at once: leaving the page does not dodge the restart. */
  private lose(): void {
    this.over = true;
    this.ride.jams = 0;
    this.ride.state = savedState(startState(this.level));
    saveBus(this.save);
    const again = el('button', { class: 'button', type: 'button' }, 'Recommencer le niveau');
    again.addEventListener('click', () => this.actions.restartRide());
    const other = el('button', { class: 'button button-secondary', type: 'button' }, 'Un autre niveau');
    other.addEventListener('click', () => this.actions.nextRide());
    this.depot.replaceChildren();
    this.endPanel.replaceChildren(
      el('p', { class: 'bus-end', text: 'Oh non, tout est bouché !' }),
      el('p', { class: 'bus-end-hint', text: `${LIVES} embouteillages : le niveau recommence à zéro.` }),
      el('div', { class: 'button-row' }, again, other, el('a', { class: 'button button-secondary', href: '#/bus' }, 'Menu')),
    );
    this.endPanel.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  private win(): void {
    this.over = true;
    playFanfare();
    // The last buses drive away with everyone.
    for (const bus of this.state.road) this.leave(bus.id, bus.color, bus.pos);
    this.state.road = [];
    this.confetti(performance.now());
    const stars = Math.max(0, LIVES - this.ride.jams);
    const { difficulty, challenge } = this.ride;
    this.save.ridesDone++;
    const won = BUS_SKINS.find((skin) => skin.unlock === this.save.ridesDone);
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveBus(this.save);
    const next = el('button', { class: 'button', type: 'button' }, 'Niveau suivant');
    next.addEventListener('click', () => this.actions.nextRide());
    this.depot.replaceChildren();
    this.endPanel.replaceChildren(
      el('p', { class: 'bus-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
      el('div', { class: 'bus-end-picture' }, this.pictureThumb(), el('p', { class: 'bus-end', text: `Tout le monde est parti ! C’était : ${this.level.picture.name}` })),
      levelReward(stars, difficulty, challenge),
      ...(won ? [this.skinWonNote(won.id, won.name)] : []),
      el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/bus' }, 'Menu')),
    );
    this.endPanel.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  /** A new bus look was just won: shown, and where to pick it. */
  private skinWonNote(skin: BusSkin, name: string): HTMLElement {
    const icon = el('span', { class: 'bus-skin-icon', 'aria-hidden': 'true' });
    icon.innerHTML = depotBusSvg('#3a86ff', 24, skin);
    return el('p', { class: 'bus-skin-won' }, icon, el('span', { text: `Nouveau bus gagné : ${name} ! Choisis-le dans le menu.` }));
  }

  /** The drawing the crowd was making, small, in the crowd's colours. */
  private pictureThumb(): HTMLCanvasElement {
    const picture = buildPicture(busModel(this.level.picture.modelId)!, 1);
    const pixel = Math.max(2, Math.floor(72 / picture.width));
    const canvas = el('canvas', { class: 'bus-thumb' });
    canvas.width = canvas.height = picture.width * pixel;
    const ctx = canvas.getContext('2d')!;
    picture.cells.forEach((color, cell) => {
      if (color < 0) return;
      ctx.fillStyle = picture.colors[color];
      ctx.fillRect((cell % picture.width) * pixel, Math.floor(cell / picture.width) * pixel, pixel, pixel);
    });
    return canvas;
  }

  /** People still waiting, for the menu. */
  static waitingIn(ride: CurrentRide): number {
    return [...ride.state.cells].filter((char) => char !== '.' && char !== '#').length;
  }
}
