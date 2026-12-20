import { el, topBar } from '../../dom';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { coinsReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playPlip, playPluck, playSeed } from '../casino/fx/sound';
import { CELL_FACE, CELL_HEART, CELL_LIT, CELL_RIM, TILE_COLORS } from './hiveArt';
import { HIVE_HELP } from './hiveHelp';
import { DROPS_FROM_PILES, NEW_COLOR_EVERY, canSet, coinsFor, colorsAt, hiveFull, neighbours, setPile, settingDifficulty, settingsKey, topRun, wouldJoin, type HiveEvent, type HiveState } from './hiveLogic';
import { replayHive, saveHive, type CurrentHive, type HiveSave } from './hiveSave';
import { settingsName } from './hiveScreen';

// -----------------------------------------------
// ONE HIVE
// -----------------------------------------------
// The rules run first (hiveLogic.ts); the screen then plays what happened, tile by tile, on its own
// copy of the piles. Nothing is drawn while nothing moves.

const W = 340;
const SQ = Math.sqrt(3);
const SQUASH = 0.86;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (value: number) => (REDUCED ? Math.min(value, 40) : value);
const wait = (value: number) => new Promise<void>((done) => window.setTimeout(done, ms(value)));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

interface HiveActions {
  /** A new hive with the same settings. */
  again(): void;
}

interface Point {
  x: number;
  y: number;
}

interface Flight {
  color: number;
  from: Point;
  to: Point;
  start: number;
  duration: number;
  done: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  start: number;
}

interface Drag {
  pointer: number;
  offer: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
}

export class HiveGame {
  private readonly canvas = el('canvas', { class: 'hive-canvas' });
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly scorePill = el('span', { class: 'hive-pill' });
  private readonly coinsPill = el('span', { class: 'hive-pill hive-pill-coins' });
  private readonly colorsPill = el('span', { class: 'hive-pill hive-pill-colors' });
  private readonly controls = el('div', { class: 'hive-controls' });
  private readonly stage = el('div', { class: 'hive-stage' }, this.canvas);
  private readonly state: HiveState;
  private readonly around: number[][];
  /** What the screen shows: it catches up with the rules while things move. */
  private readonly shown: number[][];
  private tray: (number[] | null)[];
  private flights: Flight[] = [];
  private pops: { x: number; y: number; color: number; start: number }[] = [];
  private sparks: Spark[] = [];
  private drag: Drag | null = null;
  private selected: number | null = null;
  private hover: number | null = null;
  private busy = false;
  private over = false;
  private alive = true;
  private raf = 0;
  private readonly resizer = new ResizeObserver(() => this.resize());

  // Layout, in logical units (W wide).
  private hs = 30;
  private th = 5;
  private height = 480;
  private centres: Point[] = [];
  private drawOrder: number[] = [];
  private trayY = 0;
  private trayTop = 0;
  private trayScale = 1;
  private trayX: number[] = [];

  constructor(
    root: HTMLElement,
    private readonly save: HiveSave,
    private readonly current: CurrentHive,
    private readonly actions: HiveActions,
  ) {
    this.state = replayHive(current);
    this.around = neighbours(current.level);
    this.shown = this.state.piles.map((pile) => [...pile]);
    this.tray = this.state.offered.map((pile) => (pile ? [...pile] : null));
    this.layout();
    root.append(
      el(
        'div',
        { class: 'hive-screen hive-play' },
        topBar(`La Ruche · ${settingsName(current.settings)}`, helpSlot(HIVE_HELP)),
        el('div', { class: 'hive-hud' }, this.scorePill, this.coinsPill, this.colorsPill),
        this.stage,
        this.controls,
      ),
    );
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.resizer.observe(this.stage);
    this.resize();
    this.updateHud();
    armSoundUnlock();
    openHelpOnFirstVisit(HIVE_HELP);
    if (hiveFull(this.state)) this.finish();
  }

  dispose(): void {
    this.alive = false;
    this.resizer.disconnect();
    cancelAnimationFrame(this.raf);
  }

  // -----------------------------------------------
  // LAYOUT
  // -----------------------------------------------

  private layout(): void {
    const cells = this.current.level.cells;
    const radius = Math.max(...cells.map((c) => Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r))));
    this.hs = Math.min(36, (W - 20) / ((2 * radius + 1) * SQ));
    this.th = this.hs * 0.17;
    const rowStep = 1.5 * this.hs * SQUASH;
    const top = this.hs * 0.9 + 11 * this.th + 4;
    this.centres = cells.map((c) => ({ x: W / 2 + this.hs * SQ * (c.q + c.r / 2), y: top + (c.r + radius) * rowStep }));
    this.drawOrder = cells.map((_, i) => i).sort((a, b) => this.centres[a].y - this.centres[b].y || this.centres[a].x - this.centres[b].x);
    const boardBottom = top + 2 * radius * rowStep + this.hs;
    this.trayScale = Math.max(1, 30 / this.hs);
    const trayHs = this.hs * this.trayScale;
    this.trayTop = boardBottom + 10;
    this.trayY = this.trayTop + 6 * this.th * this.trayScale + trayHs * 0.9 + 10;
    this.height = Math.round(this.trayY + trayHs + 14);
    this.trayX = [W / 2 - trayHs * 2.4, W / 2, W / 2 + trayHs * 2.4];
  }

  private resize(): void {
    if (!this.alive) return;
    const room = Math.max(320, window.innerHeight - 56 - 46 - 16);
    const width = Math.min(this.stage.clientWidth || W, 480, (room * W) / this.height);
    if (width <= 0) return;
    const ratio = window.devicePixelRatio || 1;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${(width * this.height) / W}px`;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(((width * this.height) / W) * ratio);
    this.ctx.setTransform(this.canvas.width / W, 0, 0, this.canvas.width / W, 0, 0);
    this.kick();
  }

  private pileTop(cell: number, height: number): Point {
    const c = this.centres[cell];
    return { x: c.x, y: c.y - height * this.th };
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  private kick(): void {
    if (!this.raf && this.alive) this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    if (!this.alive) return;
    this.draw(now);
    if (this.flights.length || this.pops.length || this.sparks.length || this.drag) this.kick();
  };

  private hexPath(x: number, y: number, radius: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 180) * (60 * k - 90);
      const px = x + radius * Math.cos(a);
      const py = y + radius * Math.sin(a) * SQUASH;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  private drawTile(x: number, y: number, color: number, scale = 1, alpha = 1): void {
    const ctx = this.ctx;
    const tint = TILE_COLORS[color % TILE_COLORS.length];
    const radius = this.hs * 0.86 * scale;
    ctx.globalAlpha = alpha;
    this.hexPath(x, y + this.th * 0.7 * scale, radius);
    ctx.fillStyle = tint.side;
    ctx.fill();
    this.hexPath(x, y, radius);
    ctx.fillStyle = tint.top;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drawPile(x: number, y: number, pile: number[], scale = 1): void {
    for (let k = 0; k < pile.length; k++) this.drawTile(x, y - k * this.th * scale, pile[k], scale);
    if (pile.length === 0) return;
    const ctx = this.ctx;
    const ty = y - (pile.length - 1) * this.th * scale;
    ctx.font = `800 ${Math.round(this.hs * 0.46 * scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillText(String(topRun(pile)), x, ty + 1.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(topRun(pile)), x, ty);
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, this.height);
    const ground = ctx.createLinearGradient(0, 0, 0, this.height);
    ground.addColorStop(0, '#fff6dc');
    ground.addColorStop(1, '#ffeccc');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, W, this.height);

    // Which neighbours a held pile would join, over the cell it hovers.
    const held = this.heldPile();
    const joining = held && this.hover !== null ? new Set(wouldJoin(this.state, this.around, held, this.hover)) : new Set<number>();

    this.centres.forEach((c, cell) => {
      this.hexPath(c.x, c.y + 3, this.hs * 0.97);
      ctx.fillStyle = CELL_RIM;
      ctx.fill();
      const lit = this.hover === cell;
      this.hexPath(c.x, c.y, this.hs * 0.95);
      ctx.fillStyle = lit ? CELL_LIT : CELL_FACE;
      ctx.fill();
      this.hexPath(c.x, c.y, this.hs * 0.68);
      ctx.fillStyle = lit ? '#fff8de' : CELL_HEART;
      ctx.fill();
    });

    // Back rows first: a pile hides the cells behind it, never the ones in front.
    this.drawOrder.forEach((cell) => {
      const c = this.centres[cell];
      const pile = this.shown[cell];
      if (pile.length === 0) return;
      if (joining.has(cell)) {
        const top = this.pileTop(cell, pile.length - 1);
        const pulse = 0.6 + 0.4 * Math.sin(now / 140);
        this.hexPath(top.x, top.y, this.hs * 1.02);
        ctx.strokeStyle = `rgba(201, 79, 125, ${pulse})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      this.drawPile(c.x, c.y, pile);
    });

    // A ghost of the held pile on the cell it would land on.
    if (held && this.hover !== null) {
      const c = this.centres[this.hover];
      ctx.globalAlpha = 0.45;
      this.drawPile(c.x, c.y, held);
      ctx.globalAlpha = 1;
    }

    this.pops = this.pops.filter((pop) => {
      const t = (now - pop.start) / ms(260);
      if (t >= 1) return false;
      this.drawTile(pop.x, pop.y - 18 * t, pop.color, 1 + 0.35 * t, 1 - t);
      return true;
    });

    this.flights = this.flights.filter((flight) => {
      const t = Math.min(1, (now - flight.start) / flight.duration);
      const e = easeInOut(t);
      const x = flight.from.x + (flight.to.x - flight.from.x) * e;
      const y = flight.from.y + (flight.to.y - flight.from.y) * e - this.hs * 1.4 * Math.sin(Math.PI * e);
      this.drawTile(x, y, flight.color);
      if (t >= 1) {
        flight.done();
        return false;
      }
      return true;
    });

    // The tray of offered piles.
    const trayHs = this.hs * this.trayScale;
    ctx.fillStyle = '#f6dca4';
    this.roundRect(14, this.trayTop, W - 28, this.height - this.trayTop - 6, 22);
    ctx.fill();
    this.trayX.forEach((x, offer) => {
      this.hexPath(x, this.trayY + 3, trayHs * 0.9);
      ctx.fillStyle = '#e8c06a';
      ctx.fill();
      if (this.selected === offer) {
        this.hexPath(x, this.trayY + 3, trayHs * 1.08);
        ctx.strokeStyle = '#c94f7d';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const pile = this.tray[offer];
      if (pile && !(this.drag?.moved && this.drag.offer === offer)) this.drawPile(x, this.trayY, pile, this.trayScale);
    });
    if (this.drag?.moved && this.tray[this.drag.offer]) this.drawPile(this.drag.x, this.drag.y - this.liftOf(), this.tray[this.drag.offer]!);

    this.sparks = this.sparks.filter((spark) => {
      const t = (now - spark.start) / ms(650);
      if (t >= 1) return false;
      if (t < 0) return true;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x + spark.vx * t * 44, spark.y + spark.vy * t * 44 + 30 * t * t, 3 * (1 - t) + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private updateHud(): void {
    this.showScore(this.state.cleared);
    // The colours of the next piles to come, and how many piles before one more.
    const drawn = this.state.drawn;
    const colors = colorsAt(this.current.level, drawn);
    const next = colorsAt(this.current.level, drawn + NEW_COLOR_EVERY) > colors ? NEW_COLOR_EVERY - (drawn % NEW_COLOR_EVERY) : 0;
    this.colorsPill.textContent = `🎨 ${colors}` + (next > 0 ? ` · +1 dans ${next}` : '');
  }

  /** The score as the tiles fly away, the record, and the coins it is worth so far. */
  private showScore(score: number): void {
    const record = this.save.records[settingsKey(this.current.settings)] ?? 0;
    this.scorePill.textContent = `🐝 ${score}` + (record > 0 ? ` · record ${Math.max(record, score)}` : '');
    this.coinsPill.textContent = `🪙 ${coinsFor(this.current.settings, score)}`;
  }

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private heldPile(): number[] | null {
    if (this.drag?.moved) return this.tray[this.drag.offer];
    return null;
  }

  /** A dragged pile floats above the finger. */
  private liftOf(): number {
    return this.hs * 1.3;
  }

  private pointAt(event: PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) * W) / rect.width, y: ((event.clientY - rect.top) * this.height) / rect.height };
  }

  private cellAt(point: Point): number | null {
    let best: number | null = null;
    let bestDistance = this.hs * 0.95;
    this.centres.forEach((c, cell) => {
      const distance = Math.hypot(point.x - c.x, (point.y - c.y) / SQUASH);
      if (distance < bestDistance) {
        best = cell;
        bestDistance = distance;
      }
    });
    return best;
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.busy || this.over || this.drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = this.pointAt(event);
    const trayHs = this.hs * this.trayScale;
    const offer = this.trayX.findIndex((x, i) => this.tray[i] && Math.abs(point.x - x) < trayHs * 1.15 && point.y > this.trayTop && point.y < this.trayY + trayHs);
    if (offer >= 0) {
      event.preventDefault();
      this.canvas.setPointerCapture(event.pointerId);
      this.drag = { pointer: event.pointerId, offer, x: point.x, y: point.y, startX: point.x, startY: point.y, moved: false };
      this.kick();
      return;
    }
    const cell = this.cellAt(point);
    if (cell !== null && this.selected !== null && canSet(this.state, cell)) this.place(this.selected, cell);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const point = this.pointAt(event);
    drag.x = point.x;
    drag.y = point.y;
    if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 8) drag.moved = true;
    if (drag.moved) {
      const cell = this.cellAt({ x: point.x, y: point.y - this.liftOf() });
      this.hover = cell !== null && canSet(this.state, cell) ? cell : null;
    }
    this.kick();
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const target = this.hover;
    this.drag = null;
    this.hover = null;
    if (drag.moved) {
      if (target !== null) this.place(drag.offer, target);
    } else {
      this.selected = this.selected === drag.offer ? null : drag.offer;
      if (this.selected !== null) playSeed(1);
    }
    this.kick();
  };

  private readonly onPointerCancel = (): void => {
    this.drag = null;
    this.hover = null;
    this.kick();
  };

  // -----------------------------------------------
  // MOVES
  // -----------------------------------------------

  private place(offer: number, cell: number): void {
    const pile = this.state.offered[offer];
    if (!pile || !canSet(this.state, cell) || this.busy || this.over) return;
    const events = setPile(this.current.level, this.state, this.around, offer, cell);
    this.current.moves.push([offer, cell]);
    saveHive(this.save);
    this.selected = null;
    this.shown[cell] = [...pile];
    this.tray[offer] = null;
    this.current.score = this.state.cleared;
    saveHive(this.save);
    playSeed(3);
    this.busy = true;
    const full = hiveFull(this.state);
    if (full) this.over = true;
    void this.play(events).then(() => {
      if (!this.alive) return;
      this.busy = false;
      this.tray = this.state.offered.map((p) => (p ? [...p] : null));
      this.updateHud();
      this.kick();
      if (full) this.finish();
    });
  }

  private async play(events: HiveEvent[]): Promise<void> {
    let step = 0;
    let cleared = this.state.cleared - events.reduce((sum, e) => sum + (e.kind === 'clear' ? e.count : 0), 0);
    for (const event of events) {
      if (!this.alive) return;
      if (event.kind === 'move') {
        const landings: Promise<void>[] = [];
        const base = this.shown[event.to].length;
        for (let k = 0; k < event.count; k++) {
          const color = this.shown[event.from].pop()!;
          const from = this.pileTop(event.from, this.shown[event.from].length);
          const to = this.pileTop(event.to, base + k);
          playPluck(step++);
          landings.push(
            new Promise<void>((done) => {
              this.flights.push({ color, from, to, start: performance.now(), duration: ms(240), done });
              this.kick();
            }).then(() => {
              this.shown[event.to].push(color);
            }),
          );
          await wait(50);
        }
        await Promise.all(landings);
      } else if (event.kind === 'clear') {
        playChime();
        const pile = this.shown[event.cell];
        for (let k = 0; k < event.count; k++) {
          pile.pop();
          const at = this.pileTop(event.cell, pile.length);
          this.pops.push({ x: at.x, y: at.y, color: event.color, start: performance.now() });
          for (let s = 0; s < 3; s++) {
            const angle = Math.random() * Math.PI * 2;
            this.sparks.push({ x: at.x, y: at.y, vx: Math.cos(angle), vy: Math.sin(angle) - 0.6, color: TILE_COLORS[event.color % TILE_COLORS.length].top, start: performance.now() });
          }
          cleared++;
          this.showScore(cleared);
          if (k % 3 === 0) playPlip(4 + k / 3);
          this.kick();
          await wait(36);
        }
      }
    }
  }

  // -----------------------------------------------
  // THE END
  // -----------------------------------------------

  private finish(): void {
    this.over = true;
    const settings = this.current.settings;
    const score = this.state.cleared;
    const key = settingsKey(settings);
    const record = this.save.records[key] ?? 0;
    const isRecord = score > record;
    if (isRecord) this.save.records[key] = score;
    // Paid once: the hive leaves the save before the coins are given.
    this.save.current = null;
    saveHive(this.save);
    const reward = coinsReward(coinsFor(settings, score), settingDifficulty(settings), this.state.moves >= DROPS_FROM_PILES);
    playChime();
    if (isRecord && score > 0) {
      window.setTimeout(playFanfare, 350);
      for (let s = 0; s < 60; s++) {
        const angle = Math.random() * Math.PI * 2;
        const c = this.centres[Math.floor(Math.random() * this.centres.length)];
        this.sparks.push({ x: c.x, y: c.y, vx: Math.cos(angle) * 1.5, vy: Math.sin(angle) - 1, color: TILE_COLORS[s % TILE_COLORS.length].top, start: performance.now() + s * 12 });
      }
      this.kick();
    }
    const again = el('button', { class: 'button', type: 'button' }, 'Rejouer');
    again.addEventListener('click', () => this.actions.again());
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'hive-end-panel' },
        el('p', { class: 'hive-end', text: 'La ruche est pleine !' }),
        el('p', { class: 'hive-score', text: `${score} tuile${score > 1 ? 's' : ''} envolée${score > 1 ? 's' : ''}` }),
        el('p', {
          class: 'hive-end-hint',
          text: isRecord && record > 0 ? `Nouveau record ! L’ancien était de ${record}.` : isRecord ? 'Ton premier record ici !' : `Ton record ici : ${record}.`,
        }),
        reward,
        el('div', { class: 'button-row' }, again, el('a', { class: 'button button-secondary', href: '#/ruche' }, 'Menu')),
      ),
    );
  }
}

