import { el, freeCanvas, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playFanfare, playPlip, playQuack, playSeed, playSplash, playThunk } from '../casino/fx/sound';
import { RIBBONS, drawChevron, drawDuck, drawFlower, drawLilyPad } from './duckArt';
import { DUCK_HELP } from './duckHelp';
import { DX, DY, directionOf, type DuckLevel } from './duckLogic';
import { GONE, occupancyOf, solve, tracksOf, walkOf, type Track } from './duckSlide';
import { placesAfter, saveDucks, starsFor, type CurrentMeadow, type DuckSave } from './duckSave';

// -----------------------------------------------
// ONE MEADOW OF DUCK FAMILIES
// -----------------------------------------------

interface DuckActions {
  nextMeadow(): void;
}

/** Cells walked per second. */
const SPEED = 7.5;
/** Seconds to get up to speed. */
const RAMP = 0.15;
/** Water around the meadow, in cells. */
const SHORE = 0.9;
/** Search effort spent checking, after each tap, that the meadow can still be emptied. */
const STUCK_BUDGET = 3000;

interface Point {
  x: number;
  y: number;
}

/** A family on the move: leaving for the pond, walking up to the duck in front, or nudging it. */
interface Walk {
  kind: 'leave' | 'walk' | 'nudge';
  start: number;
  /** Where along its track the family starts. */
  from: number;
  /** Cells walked: to its new place, or until everyone is out of sight. */
  distance: number;
  /** Cells from the mother to the edge of the meadow, plus half a cell: where she reaches the water. */
  edge: number;
  /** Ducks already in the water (they splash once). */
  splashed: number;
  /** The family walked up to, nudged once on arrival. */
  target: number;
  bumped: boolean;
}

/** Splashes, little stars and confetti, in grid units. */
interface Spark {
  kind: 'ring' | 'star' | 'paper';
  x: number;
  y: number;
  vx: number;
  vy: number;
  start: number;
  life: number;
  color: string;
  spin: number;
  size: number;
}

const SPARK_COLORS = ['#ff7eb0', '#ffd84a', '#5eb8ff', '#3ccf9a', '#a77bff', '#ff9f43'];

export class DuckGame {
  private readonly level: DuckLevel;
  private readonly tracks: Track[];
  private readonly canvas = el('canvas', { class: 'ducks-canvas' });
  private readonly ctx: CanvasRenderingContext2D;
  private background = document.createElement('canvas');
  private readonly counter = el('span', { class: 'ducks-counter' });
  private readonly starsEl = el('span', { class: 'ducks-hud-stars' });
  private readonly message = el('p', { class: 'ducks-message' });
  private readonly controls = el('div', { class: 'ducks-controls' });
  private readonly undoButton = el('button', { class: 'button button-secondary', type: 'button' }, '↶ Annuler');
  private readonly restartButton = el('button', { class: 'button button-secondary', type: 'button' }, 'Recommencer');
  /** Per family: its path, from its last duckling to far past the edge, in cell centres. */
  private readonly trails: Point[][];
  private readonly ribbons: string[];
  private readonly holes: number[];
  private places: number[];
  private readonly walks = new Map<number, Walk>();
  private readonly shakes = new Map<number, { start: number; dir: number }>();
  private sparks: Spark[] = [];
  private cell = 40;
  private dpr = 1;
  private looping = false;
  private over = false;
  private stuck = false;
  /** The win waits for the last family to reach the pond. */
  private ending = false;
  private messageTimer = 0;

  constructor(
    root: HTMLElement,
    private readonly save: DuckSave,
    private readonly meadow: CurrentMeadow,
    private readonly actions: DuckActions,
  ) {
    this.level = meadow.level;
    this.tracks = tracksOf(this.level.families, this.level.cols, this.level.rows);
    this.places = placesAfter(this.level, meadow.taps) ?? this.level.families.map(() => 0);
    this.ctx = this.canvas.getContext('2d')!;
    this.trails = this.level.families.map((family) => this.trailOf(family));
    this.ribbons = this.colourFamilies();
    const taken = new Set(this.level.families.flat());
    this.holes = [...Array(this.level.cols * this.level.rows).keys()].filter((cell) => !taken.has(cell));

    this.undoButton.addEventListener('click', () => this.undo());
    this.restartButton.addEventListener('click', () => this.restart());
    this.controls.append(el('div', { class: 'button-row' }, this.undoButton, this.restartButton));
    root.append(
      el(
        'div',
        { class: 'ducks-screen ducks-play' },
        topBar(`Pré n°${meadow.number} · ${difficultyName(meadow.difficulty)}`, helpSlot(DUCK_HELP)),
        el('div', { class: 'ducks-hud' }, this.counter, this.starsEl),
        el('div', { class: 'ducks-stage' }, this.canvas),
        this.message,
        this.controls,
      ),
    );
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('resize', this.onResize);
    this.fit();
    this.checkStuck();
    this.refreshHud();
    this.draw(performance.now());
    armSoundUnlock();
    openHelpOnFirstVisit(DUCK_HELP);
  }

  dispose(): void {
    this.looping = false;
    window.removeEventListener('resize', this.onResize);
    window.clearTimeout(this.messageTimer);
    freeCanvas(this.background);
  }

  // -----------------------------------------------
  // FAMILIES
  // -----------------------------------------------

  private trailOf(family: number[]): Point[] {
    const { cols, rows } = this.level;
    const points = [...family].reverse().map((cell) => ({ x: (cell % cols) + 0.5, y: Math.floor(cell / cols) + 0.5 }));
    const dir = directionOf(family, cols);
    const head = points[points.length - 1];
    for (let i = 1; i <= cols + rows + family.length + 6; i++) points.push({ x: head.x + DX[dir] * i, y: head.y + DY[dir] * i });
    return points;
  }

  /** Neighbouring families never share a colour. */
  private colourFamilies(): string[] {
    const { cols, rows, families } = this.level;
    const owner = occupancyOf(this.tracks, families.map(() => 0), cols * rows);
    const colours: number[] = [];
    families.forEach((family, f) => {
      const near = new Set<number>();
      for (const cell of family) {
        const col = cell % cols;
        const row = Math.floor(cell / cols);
        for (let d = 0; d < 4; d++) {
          const c = col + DX[d];
          const r = row + DY[d];
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          const other = owner[r * cols + c];
          if (other >= 0 && other < f) near.add(colours[other]);
        }
      }
      let pick = (f * 3) % RIBBONS.length;
      for (let i = 0; i < RIBBONS.length && near.has(pick); i++) pick = (pick + 1) % RIBBONS.length;
      colours.push(pick);
    });
    return colours.map((index) => RIBBONS[index]);
  }

  /** A point `p` cells along a family's trail (negative: behind its last duckling). */
  private along(f: number, p: number): Point {
    const trail = this.trails[f];
    if (p <= 0) {
      const a = trail[0];
      const b = trail[1];
      return { x: a.x + (a.x - b.x) * -p, y: a.y + (a.y - b.y) * -p };
    }
    const i = Math.min(Math.floor(p), trail.length - 2);
    const t = p - i;
    return { x: trail[i].x + (trail[i + 1].x - trail[i].x) * t, y: trail[i].y + (trail[i + 1].y - trail[i].y) * t };
  }

  /** How far along its trail a family stands right now, walks included. */
  private placeNow(f: number, now: number): number {
    const walk = this.walks.get(f);
    if (!walk) return this.places[f] === GONE ? 0 : this.places[f];
    const t = (now - walk.start) / 1000;
    if (walk.kind === 'leave') return walk.from + run(t);
    if (walk.kind === 'nudge') return walk.from + 0.22 * Math.sin(Math.PI * Math.min(1, t / 0.22));
    const duration = walk.distance / SPEED + RAMP;
    return walk.from + walk.distance * easeOut(Math.min(1, t / duration));
  }

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.over || (event.button !== 0 && event.pointerType === 'mouse')) return;
    const rect = this.canvas.getBoundingClientRect();
    const col = Math.floor((event.clientX - rect.left) / this.cell - SHORE);
    const row = Math.floor((event.clientY - rect.top) / this.cell - SHORE);
    if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) return;
    const occ = occupancyOf(this.tracks, this.places, this.level.cols * this.level.rows);
    const f = occ[row * this.level.cols + col];
    if (f < 0 || this.walks.has(f)) return;
    event.preventDefault();
    this.tap(f, occ);
  };

  private tap(f: number, occ: Int16Array): void {
    const now = performance.now();
    const from = this.places[f];
    const { steps, leaves, blocker } = walkOf(this.tracks, occ, this.places, f);
    const family = this.level.families[f];
    const headIndex = from + family.length - 1;
    // In-meadow cells in front of the mother, plus half a cell: where she reaches the water.
    const edge = this.tracks[f].cells.length - 1 - headIndex + 0.5;
    if (!leaves && steps === 0) {
      // Nose to nose already: a little nudge, nothing changes.
      this.walks.set(f, { kind: 'nudge', start: now, from, distance: 0, edge: Infinity, splashed: 0, target: blocker, bumped: false });
      this.shake(blocker, f, now);
      playThunk();
      this.startLoop();
      return;
    }
    this.meadow.taps.push(f);
    if (leaves) {
      this.places[f] = GONE;
      const distance = edge + family.length + SHORE + 1;
      this.walks.set(f, { kind: 'leave', start: now, from, distance, edge, splashed: 0, target: -1, bumped: false });
      playQuack();
    } else {
      this.places[f] = from + steps;
      this.walks.set(f, { kind: 'walk', start: now, from, distance: steps, edge: Infinity, splashed: 0, target: blocker, bumped: false });
      playSeed(steps);
    }
    if (this.places.every((place) => place === GONE)) this.win();
    else {
      saveDucks(this.save);
      this.checkStuck();
    }
    this.refreshHud();
    this.startLoop();
  }

  /** Takes the last tap back. */
  private undo(): void {
    if (this.over || this.meadow.taps.length === 0) return;
    this.meadow.taps.pop();
    this.meadow.takeBacks++;
    this.resetTo(this.meadow.taps);
    this.say('Retour en arrière !');
  }

  private restart(): void {
    if (this.over || this.meadow.taps.length === 0) return;
    if (!this.stuck && !confirm('Remettre toutes les familles à leur place de départ ?')) return;
    this.meadow.taps = [];
    this.meadow.takeBacks++;
    this.resetTo([]);
    this.say('Tout le monde reprend sa place.');
  }

  private resetTo(taps: number[]): void {
    this.places = placesAfter(this.level, taps) ?? this.level.families.map(() => 0);
    this.walks.clear();
    this.shakes.clear();
    saveDucks(this.save);
    this.checkStuck();
    this.refreshHud();
    this.draw(performance.now());
  }

  private shake(f: number, from: number, now: number): void {
    if (f < 0) return;
    this.shakes.set(f, { start: now, dir: directionOf(this.level.families[from], this.level.cols) });
  }

  // -----------------------------------------------
  // STUCK, WON
  // -----------------------------------------------

  /** Tells when the meadow can no longer be emptied (when the search is sure of it). */
  private checkStuck(): void {
    const result = solve(this.tracks, this.places, this.level.cols * this.level.rows, STUCK_BUDGET);
    this.stuck = !result.taps && result.complete;
    if (this.stuck) {
      window.clearTimeout(this.messageTimer);
      this.message.textContent = 'Oh oh… plus aucun moyen de vider le pré. Annule un coup ou recommence !';
      this.message.classList.add('is-shown', 'is-bad');
    } else if (this.message.classList.contains('is-bad')) {
      this.message.classList.remove('is-shown', 'is-bad');
    }
    this.undoButton.classList.toggle('is-calling', this.stuck);
  }

  private win(): void {
    this.over = true;
    this.ending = true;
    const stars = starsFor(this.meadow.takeBacks);
    const difficulty = this.meadow.difficulty;
    this.save.meadowsDone++;
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveDucks(this.save);
  }

  /** Once every family has reached the pond. */
  private showWin(now: number): void {
    this.ending = false;
    const stars = starsFor(this.meadow.takeBacks);
    playFanfare();
    this.confetti(now);
    const next = el('button', { class: 'button', type: 'button' }, 'Pré suivant');
    next.addEventListener('click', () => this.actions.nextMeadow());
    const backs = this.meadow.takeBacks;
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'ducks-end-panel' },
        el('p', { class: 'ducks-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
        el('p', { class: 'ducks-end', text: 'Toutes les familles sont à la mare !' }),
        el('p', { class: 'ducks-end-hint', text: backs === 0 ? 'Sans un seul retour en arrière, bravo !' : `${backs} retour${backs > 1 ? 's' : ''} en arrière.` }),
        levelReward(stars, this.meadow.difficulty),
        el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/canetons' }, 'Menu')),
      ),
    );
    this.controls.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // -----------------------------------------------
  // HUD
  // -----------------------------------------------

  private refreshHud(): void {
    const left = this.places.filter((place) => place !== GONE).length;
    this.counter.textContent = left === 0 ? '🦆 Toutes à la mare !' : `🦆 ${left} famille${left > 1 ? 's' : ''}`;
    const stars = starsFor(this.meadow.takeBacks);
    this.starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.starsEl.setAttribute('aria-label', `${stars} étoile${stars > 1 ? 's' : ''} possibles`);
    this.undoButton.disabled = this.over || this.meadow.taps.length === 0;
    this.restartButton.disabled = this.over || this.meadow.taps.length === 0;
  }

  private say(text: string): void {
    if (this.stuck) return;
    this.message.textContent = text;
    this.message.classList.add('is-shown');
    this.message.classList.remove('is-bad');
    window.clearTimeout(this.messageTimer);
    this.messageTimer = window.setTimeout(() => this.message.classList.remove('is-shown'), 1500);
  }

  // -----------------------------------------------
  // LAYOUT AND BACKGROUND
  // -----------------------------------------------

  private readonly onResize = (): void => {
    this.fit();
    this.draw(performance.now());
  };

  private fit(): void {
    const { cols, rows } = this.level;
    const stageW = Math.min(window.innerWidth - 16, 600);
    const stageH = Math.max(300, window.innerHeight - 56 - 40 - 110);
    this.cell = Math.floor(Math.max(18, Math.min(stageW / (cols + 2 * SHORE), stageH / (rows + 2 * SHORE), 64)));
    const width = Math.round((cols + 2 * SHORE) * this.cell);
    const height = Math.round((rows + 2 * SHORE) * this.cell);
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.paintBackground(width, height);
  }

  private paintBackground(width: number, height: number): void {
    freeCanvas(this.background);
    this.background = document.createElement('canvas');
    this.background.width = this.canvas.width;
    this.background.height = this.canvas.height;
    const ctx = this.background.getContext('2d')!;
    ctx.scale(this.dpr, this.dpr);
    const { cols, rows } = this.level;
    const c = this.cell;
    const random = seeded(this.meadow.number * 977 + cols * 31 + rows);

    // The pond all around.
    const water = ctx.createLinearGradient(0, 0, 0, height);
    water.addColorStop(0, '#8fdcf7');
    water.addColorStop(1, '#5fc3ea');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.2, c * 0.04);
    ctx.lineCap = 'round';
    for (let i = 0; i < (cols + rows) * 1.6; i++) {
      const x = random() * width;
      const y = random() * height;
      const w = c * (0.25 + random() * 0.3);
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w / 2, y - c * 0.1, x, y);
      ctx.quadraticCurveTo(x + w / 2, y + c * 0.1, x + w, y);
      ctx.stroke();
    }
    // Lily pads, here and there on the water.
    const pads = Math.round((cols + rows) / 3);
    for (let i = 0; i < pads; i++) {
      const side = Math.floor(random() * 4);
      const t = random();
      const inset = SHORE * c * (0.3 + random() * 0.3);
      const x = side === 1 ? width - inset : side === 3 ? inset : SHORE * c + t * cols * c;
      const y = side === 0 ? inset : side === 2 ? height - inset : SHORE * c + t * rows * c;
      drawLilyPad(ctx, x, y, c * (0.22 + random() * 0.12), random() * 6.3, random() < 0.35);
    }

    // The meadow, with a soft bank of earth and a checker of two greens.
    const x0 = SHORE * c;
    const y0 = SHORE * c;
    const radius = c * 0.45;
    ctx.fillStyle = '#c9a26b';
    ctx.beginPath();
    ctx.roundRect(x0 - c * 0.12, y0 - c * 0.06, cols * c + c * 0.24, rows * c + c * 0.24, radius * 1.2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y0, cols * c, rows * c, radius);
    ctx.clip();
    ctx.fillStyle = '#a5e07f';
    ctx.fillRect(x0, y0, cols * c, rows * c);
    ctx.fillStyle = '#97d672';
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) if ((row + col) % 2 === 0) ctx.fillRect(x0 + col * c, y0 + row * c, c, c);
    }
    // Blades of grass.
    ctx.strokeStyle = 'rgba(70, 140, 50, 0.35)';
    ctx.lineWidth = Math.max(1, c * 0.03);
    for (let i = 0; i < cols * rows * 1.2; i++) {
      const x = x0 + random() * cols * c;
      const y = y0 + random() * rows * c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - c * 0.04, y - c * 0.1);
      ctx.moveTo(x, y);
      ctx.lineTo(x + c * 0.05, y - c * 0.09);
      ctx.stroke();
    }
    ctx.restore();
    // Flowers where nobody ever stands.
    for (const cell of this.holes) {
      const col = cell % cols;
      const row = Math.floor(cell / cols);
      drawFlower(ctx, x0 + (col + 0.35) * c, y0 + (row + 0.4) * c, c, cell);
      drawFlower(ctx, x0 + (col + 0.68) * c, y0 + (row + 0.66) * c, c * 0.8, cell + 1);
    }
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  private startLoop(): void {
    if (this.looping) return;
    this.looping = true;
    requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    if (!this.looping) return;
    this.step(now);
    this.draw(now);
    if (this.walks.size === 0 && this.ending) this.showWin(now);
    if (this.walks.size === 0 && this.shakes.size === 0 && this.sparks.length === 0) {
      this.looping = false;
      return;
    }
    requestAnimationFrame(this.frame);
  };

  /** Walks end, ducks splash into the pond, walkers bump into the duck in front. */
  private step(now: number): void {
    for (const [f, walk] of this.walks) {
      const t = (now - walk.start) / 1000;
      const at = this.placeNow(f, now);
      const length = this.level.families[f].length;
      if (walk.kind === 'leave') {
        // Duck k (0 = the mother) reaches the water when the family has walked k + edge.
        while (walk.splashed < length && at - walk.from >= walk.splashed + walk.edge) {
          const k = walk.splashed;
          const point = this.along(f, length - 1 - k + at);
          this.sparks.push({ kind: 'ring', x: point.x, y: point.y, vx: 0, vy: 0, start: now, life: 650, color: '#ffffff', spin: 0, size: k === 0 ? 0.55 : 0.4 });
          if (k === 0) playSplash();
          else playPlip(k);
          walk.splashed++;
        }
        if (at - walk.from >= walk.distance) this.walks.delete(f);
      } else if (walk.kind === 'walk') {
        const duration = walk.distance / SPEED + RAMP;
        if (t >= duration) {
          if (!walk.bumped) {
            walk.bumped = true;
            const head = this.along(f, length - 1 + at);
            const dir = directionOf(this.level.families[f], this.level.cols);
            this.sparks.push({ kind: 'star', x: head.x + DX[dir] * 0.4, y: head.y + DY[dir] * 0.4, vx: 0, vy: -0.8, start: now, life: 420, color: '#ffd84a', spin: 3, size: 0.18 });
            this.shake(walk.target, f, now);
          }
          this.walks.delete(f);
        }
      } else if (t >= 0.22) this.walks.delete(f);
    }
    for (const [f, shake] of this.shakes) if (now - shake.start > 320) this.shakes.delete(f);
    this.sparks = this.sparks.filter((spark) => now - spark.start < spark.life);
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    const c = this.cell;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.background, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const toPx = (p: Point): Point => ({ x: (p.x + SHORE) * c, y: (p.y + SHORE) * c });

    const shown = this.level.families.map((_, f) => f).filter((f) => this.places[f] !== GONE || this.walks.has(f));
    const place = new Map<number, { s: number; shift: Point }>();
    for (const f of shown) {
      const shake = this.shakes.get(f);
      let shift = { x: 0, y: 0 };
      if (shake) {
        const t = (now - shake.start) / 320;
        const amount = Math.sin(t * Math.PI * 4) * (1 - t) * 0.09;
        shift = { x: DX[shake.dir] * amount, y: DY[shake.dir] * amount };
      }
      place.set(f, { s: this.placeNow(f, now), shift });
    }

    // Each family's path on the grass, in its colour; the water hides what has left the meadow.
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(SHORE * c, SHORE * c, this.level.cols * c, this.level.rows * c, c * 0.45);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = c * 0.62;
    ctx.globalAlpha = 0.6;
    for (const f of shown) {
      const { s, shift } = place.get(f)!;
      const length = this.level.families[f].length;
      ctx.strokeStyle = this.ribbons[f];
      ctx.beginPath();
      const first = toPx(this.along(f, s));
      ctx.moveTo(first.x + shift.x * c, first.y + shift.y * c);
      for (let p = Math.floor(s) + 1; p < s + length - 1; p++) {
        const point = toPx(this.along(f, p));
        ctx.lineTo(point.x + shift.x * c, point.y + shift.y * c);
      }
      const last = toPx(this.along(f, s + length - 1));
      ctx.lineTo(last.x + shift.x * c, last.y + shift.y * c);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The arrow in front of each mother still in the meadow.
    for (const f of shown) {
      if (this.walks.get(f)?.kind === 'leave') continue;
      const family = this.level.families[f];
      const { s, shift } = place.get(f)!;
      const dir = directionOf(family, this.level.cols);
      const head = toPx(this.along(f, family.length - 1 + s + 0.62));
      drawChevron(ctx, head.x + shift.x * c, head.y + shift.y * c, Math.atan2(DY[dir], DX[dir]), c, this.ribbons[f]);
    }
    ctx.restore();

    // Ducks: the last duckling first, so the mother is drawn on top.
    for (const f of shown) {
      const { s, shift } = place.get(f)!;
      const walking = this.walks.has(f) && this.walks.get(f)!.kind !== 'nudge';
      const length = this.level.families[f].length;
      for (let k = length - 1; k >= 0; k--) {
        const p = length - 1 - k + s;
        const at = this.along(f, p);
        const ahead = this.along(f, p + 0.3);
        const behind = this.along(f, p - 0.3);
        const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
        const inWater = at.x < 0 || at.y < 0 || at.x > this.level.cols || at.y > this.level.rows;
        const sway = walking && !inWater ? Math.sin(now / 55 + k * 1.7) * 0.2 : 0;
        const px = toPx(at);
        drawDuck(ctx, px.x + shift.x * c, px.y + shift.y * c, angle, c, { mother: k === 0, ribbon: this.ribbons[f], swim: inWater ? 1 : 0, sway });
      }
    }

    for (const spark of this.sparks) this.drawSpark(spark, now);
  }

  private drawSpark(spark: Spark, now: number): void {
    const t = (now - spark.start) / spark.life;
    if (t < 0) return;
    const ctx = this.ctx;
    const c = this.cell;
    const seconds = (now - spark.start) / 1000;
    const x = (spark.x + SHORE + spark.vx * seconds) * c;
    const y = (spark.y + SHORE + spark.vy * seconds + (spark.kind === 'paper' ? 0.5 * seconds * seconds : 0)) * c;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    if (spark.kind === 'ring') {
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = Math.max(1.5, c * 0.06);
      for (const grow of [1, 0.6]) {
        ctx.beginPath();
        ctx.ellipse(x, y, c * spark.size * (0.6 + t * 1.2 * grow), c * spark.size * (0.45 + t * 0.9 * grow), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (spark.kind === 'star') {
      ctx.translate(x, y);
      ctx.rotate(spark.spin * seconds);
      ctx.fillStyle = spark.color;
      ctx.strokeStyle = '#c98a00';
      ctx.lineWidth = 1;
      star(ctx, c * spark.size);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.translate(x, y);
      ctx.rotate(spark.spin * seconds);
      ctx.fillStyle = spark.color;
      ctx.fillRect(-c * spark.size * 0.5, -c * spark.size * 0.25, c * spark.size, c * spark.size * 0.5);
    }
    ctx.restore();
  }

  private confetti(now: number): void {
    const { cols, rows } = this.level;
    for (let i = 0; i < 80; i++) {
      this.sparks.push({
        kind: 'paper',
        x: -SHORE + Math.random() * (cols + 2 * SHORE),
        y: -SHORE - Math.random() * rows * 0.4,
        vx: (Math.random() - 0.5) * 2,
        vy: 1.5 + Math.random() * 2.5,
        start: now + Math.random() * 500,
        life: 2200 + Math.random() * 900,
        color: SPARK_COLORS[i % SPARK_COLORS.length],
        spin: (Math.random() - 0.5) * 8,
        size: 0.3 + Math.random() * 0.2,
      });
    }
    this.startLoop();
  }
}

/** Distance walked after `t` seconds: a quick start, then a steady pace. */
function run(t: number): number {
  if (t <= 0) return 0;
  if (t < RAMP) return (SPEED * t * t) / (2 * RAMP);
  return SPEED * (t - RAMP / 2);
}

function easeOut(t: number): number {
  return 1 - (1 - t) ** 2;
}

function star(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  ctx.closePath();
}

/** A small seeded random for the scenery, so it stays the same when the screen is redrawn. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
