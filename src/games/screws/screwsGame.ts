import { el, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playGambleLose, playLose, playPlip, playPop, playThunk } from '../casino/fx/sound';
import { SCREW_COLORS, lighter, plateShape, plateTint, screwHead } from './screwsArt';
import { SCREWS_HELP } from './screwsHelp';
import { BOARD_HEIGHT, BOARD_WIDTH, OPEN_BOXES, hangTurn, outcome, plateCovers, plateNow, screwStars, starPeaks, takeScrew, type ScrewEvent, type ScrewsState } from './screwsLogic';
import { replay, saveScrews, type CurrentBoard, type ScrewsSave } from './screwsSave';

// -----------------------------------------------
// ONE BOARD OF SCREWS
// -----------------------------------------------

const SVG = 'http://www.w3.org/2000/svg';
const VIEW_W = 320;
const BOX_X = [86, 234];
const BOX_Y = 44;
const SEAT_GAP = 36;
const RESERVE_Y = 112;
const RESERVE_GAP = 46;
const BOARD_X = (VIEW_W - BOARD_WIDTH) / 2;
const BOARD_Y = 146;
const VIEW_H = BOARD_Y + BOARD_HEIGHT + 8;

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOutBack = (t: number) => 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2;

function tween(ms: number, step: (eased: number, t: number) => void, ease = easeInOut): Promise<void> {
  const duration = REDUCED ? Math.min(ms, 60) : ms;
  return new Promise((done) => {
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      step(ease(t), t);
      if (t < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
}

const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, REDUCED ? 0 : ms));

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

interface ScrewNode {
  group: SVGGElement;
  head: SVGGElement;
  turn: number;
  /** Where it is drawn now, in the view's units. */
  x: number;
  y: number;
}

interface ScrewsActions {
  nextBoard(): void;
  retry(): void;
}

export class ScrewsGame {
  private readonly view = svg('svg', { class: 'screws-board', viewBox: `0 0 ${VIEW_W} ${VIEW_H}` });
  private readonly boxLayer = svg('g');
  private readonly reserveLayer = svg('g');
  private readonly boardLayer = svg('g', { transform: `translate(${BOARD_X} ${BOARD_Y})` });
  private readonly flyLayer = svg('g');
  private readonly plates: SVGGElement[] = [];
  /** How each plate is swung now (gravity), as an SVG transform: falling starts from it. */
  private readonly swings: string[] = [];
  private readonly screws: ScrewNode[] = [];
  private readonly boxes: (SVGGElement | null)[] = Array(OPEN_BOXES).fill(null);
  private readonly boxCount = el('span', { class: 'screws-pill' });
  private readonly reserveCount = el('span', { class: 'screws-pill screws-pill-reserve' });
  private readonly starCount = el('span', { class: 'screws-pill screws-pill-stars' });
  private readonly controls = el('div', { class: 'screws-controls' });
  private readonly state: ScrewsState;
  private busy = 0;
  private over = false;
  private alive = true;

  constructor(
    root: HTMLElement,
    private readonly save: ScrewsSave,
    private readonly board: CurrentBoard,
    private readonly actions: ScrewsActions,
  ) {
    this.state = replay(board);
    this.build();
    root.append(
      el(
        'div',
        { class: 'screws-screen screws-play' },
        topBar(`Niveau ${board.number} · ${board.challenge ? 'Défi du jour' : difficultyName(board.difficulty)}`, helpSlot(SCREWS_HELP)),
        el('div', { class: 'screws-hud' }, this.boxCount, this.reserveCount, this.starCount),
        el('div', { class: 'screws-stage' }, this.view),
        this.controls,
      ),
    );
    this.view.addEventListener('pointerdown', this.onPointerDown);
    this.view.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('resize', this.fit);
    this.fit();
    this.updateHud();
    armSoundUnlock();
    openHelpOnFirstVisit(SCREWS_HELP);
    const status = outcome(board.level, this.state);
    if (status !== 'playing') this.finish(status);
  }

  dispose(): void {
    this.alive = false;
    window.removeEventListener('resize', this.fit);
  }

  private readonly fit = (): void => {
    const room = Math.max(300, window.innerHeight - 56 - 46 - 24);
    const width = Math.min(window.innerWidth - 16, 470, (room * VIEW_W) / VIEW_H);
    this.view.setAttribute('width', String(Math.round(width)));
    this.view.setAttribute('height', String(Math.round((width * VIEW_H) / VIEW_W)));
  };

  // -----------------------------------------------
  // BUILDING
  // -----------------------------------------------

  private build(): void {
    const level = this.board.level;
    // What hangs or falls past the board hides behind its edge.
    const clip = svg('clipPath', { id: 'screws-board-clip' });
    clip.append(svg('rect', { x: -2, y: -6, width: BOARD_WIDTH + 4, height: BOARD_HEIGHT + 10, rx: 18 }));
    const defs = svg('defs');
    defs.append(clip);
    this.boardLayer.setAttribute('clip-path', 'url(#screws-board-clip)');
    this.view.append(
      defs,
      svg('rect', { class: 'screws-backdrop', x: BOARD_X - 2, y: BOARD_Y - 6, width: BOARD_WIDTH + 4, height: BOARD_HEIGHT + 10, rx: 18 }),
      this.boxLayer,
      this.reserveLayer,
      this.boardLayer,
      this.flyLayer,
    );

    // The reserve: a tray with a hole per seat.
    const trayWidth = level.reserve * RESERVE_GAP + 14;
    this.reserveLayer.append(svg('rect', { class: 'screws-tray', x: (VIEW_W - trayWidth) / 2, y: RESERVE_Y - 22, width: trayWidth, height: 44, rx: 22 }));
    for (let seat = 0; seat < level.reserve; seat++) {
      this.reserveLayer.append(svg('circle', { class: 'screws-tray-hole', cx: this.reserveX(seat), cy: RESERVE_Y, r: 13 }));
    }

    // Plates from the bottom up; each one's screws right above it, under the plates that cover them.
    level.plates.forEach((plate, p) => {
      const group = svg('g', { class: 'screws-plate' });
      const shape = svg('g', { transform: `translate(${plate.x} ${plate.y}) rotate(${plate.angle})` });
      shape.innerHTML = plateShape(plate);
      group.append(shape);
      for (const screw of level.screws) {
        if (screw.plate === p) group.append(svg('circle', { cx: screw.x, cy: screw.y, r: 12.5, fill: plateTint(plate).edge, 'fill-opacity': 0.5 }));
      }
      if (this.state.plateScrews[p] === 0) group.style.display = 'none';
      this.plates.push(group);
      this.swings.push('');
      if (this.state.plateScrews[p] === 1 && level.gravity) {
        const pivot = level.screws.findIndex((screw, i) => screw.plate === p && this.state.place[i] === 'board');
        if (pivot >= 0) this.swing(p, hangTurn(level, plate, level.screws[pivot].x, level.screws[pivot].y));
      }
      this.boardLayer.append(group, svg('g', { 'data-plate': p }));
    });

    level.screws.forEach((screw, i) => {
      const art = screwHead(screw.color);
      const group = svg('g', { class: 'screws-screw' });
      const head = svg('g');
      head.innerHTML = art.head;
      const shadow = svg('g');
      shadow.innerHTML = art.shadow;
      const shine = svg('g');
      shine.innerHTML = art.shine;
      group.append(shadow, head, shine);
      const node: ScrewNode = { group, head, turn: (i * 37) % 90, x: 0, y: 0 };
      this.screws.push(node);
      this.boardLayer.querySelector(`[data-plate="${screw.plate}"]`)!.append(group);
      this.place(node, screw.x, screw.y);
    });

    // Screws already out, from the saved taps.
    this.state.reserve.forEach((screw, seat) => {
      if (screw === null) return;
      this.reserveLayer.append(this.screws[screw].group);
      this.place(this.screws[screw], this.reserveX(seat), RESERVE_Y);
    });
    this.state.place.forEach((place, i) => {
      if (place === 'box' && !this.state.seats.some((seated) => seated.includes(i))) this.screws[i].group.remove();
    });
    this.state.open.forEach((box, slot) => {
      if (box < 0) return;
      const group = this.makeBox(slot, box);
      group.setAttribute('transform', `translate(${BOX_X[slot]} ${BOX_Y})`);
      this.state.seats[slot].forEach((screw, seat) => this.seat(screw, group, seat));
    });
  }

  /** Draws a plate turned around its last screw. */
  private swing(p: number, turn: number): void {
    const { screws } = this.board.level;
    const pivot = screws.findIndex((screw, i) => screw.plate === p && this.state.place[i] === 'board');
    if (pivot < 0) return;
    this.swings[p] = `rotate(${turn.toFixed(2)} ${screws[pivot].x.toFixed(1)} ${screws[pivot].y.toFixed(1)})`;
    this.plates[p].setAttribute('transform', this.swings[p]);
  }

  /** Gravity: the plate swings down around its last screw, overshoots a little and settles. */
  private swingDown(p: number, turn: number): Promise<void> {
    window.setTimeout(() => playThunk(), 60);
    return tween(900, (_, t) => this.swing(p, turn * (1 - Math.cos(t * Math.PI * 2.5) * (1 - t) ** 2)), (t) => t);
  }

  private reserveX(seat: number): number {
    return VIEW_W / 2 + (seat - (this.board.level.reserve - 1) / 2) * RESERVE_GAP;
  }

  private place(node: ScrewNode, x: number, y: number, scale = 1): void {
    node.x = x;
    node.y = y;
    node.group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${scale !== 1 ? ` scale(${scale.toFixed(3)})` : ''}`);
    node.head.setAttribute('transform', `rotate(${node.turn.toFixed(0)})`);
  }

  private makeBox(slot: number, box: number): SVGGElement {
    const color = SCREW_COLORS[this.board.level.boxes[box] % SCREW_COLORS.length];
    const group = svg('g', { class: 'screws-box' });
    group.append(
      svg('rect', { x: -64, y: -30, width: 128, height: 62, rx: 14, fill: lighter(color.face, 0.45), stroke: color.edge, 'stroke-width': 3 }),
      svg('rect', { x: -64, y: -30, width: 128, height: 15, rx: 7, fill: color.face }),
    );
    for (let seat = 0; seat < 3; seat++) {
      group.append(svg('circle', { cx: (seat - 1) * SEAT_GAP, cy: 8, r: 13, fill: color.edge, 'fill-opacity': 0.25 }));
    }
    this.boxLayer.append(group);
    this.boxes[slot] = group;
    return group;
  }

  private seat(screw: number, box: SVGGElement, seat: number): void {
    const node = this.screws[screw];
    box.append(node.group);
    this.place(node, (seat - 1) * SEAT_GAP, 8);
  }

  private updateHud(): void {
    const level = this.board.level;
    const used = this.state.reserve.filter((s) => s !== null).length;
    this.boxCount.textContent = `📦 ${this.state.boxesDone}/${level.boxes.length} boîtes`;
    this.reserveCount.textContent = `Réserve ${used}/${level.reserve}`;
    this.reserveCount.classList.toggle('is-tight', used >= level.reserve - 1);
    // The stars still in reach, from the fullest the reserve got so far.
    const [three, two] = starPeaks(level);
    const peak = this.state.peak;
    this.starCount.textContent = peak <= three ? `★★★ si réserve ≤ ${three}` : peak <= two ? `★★ si réserve ≤ ${two}` : '★';
  }

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.over || this.busy > 0 || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const rect = this.view.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW_W - BOARD_X;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW_H - BOARD_Y;
    const level = this.board.level;
    let best = -1;
    let bestDistance = 19;
    level.screws.forEach((screw, i) => {
      if (this.state.place[i] !== 'board') return;
      const distance = Math.hypot(screw.x - x, screw.y - y);
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    if (best < 0) return;
    event.preventDefault();
    const events = takeScrew(level, this.state, best);
    if (events.length === 0) {
      this.refuse(best);
      return;
    }
    this.board.taps.push(best);
    saveScrews(this.save);
    this.updateHud();
    const status = outcome(level, this.state);
    if (status !== 'playing') this.over = true;
    void this.show(events).then(() => {
      if (status !== 'playing' && this.alive) this.finish(status);
    });
  };

  /** A covered screw: it wiggles and the plate over it lights up. */
  private refuse(screw: number): void {
    playLose();
    const node = this.screws[screw];
    const base = node.turn;
    void tween(320, (_, t) => {
      node.turn = base + 16 * Math.sin(t * Math.PI * 5) * (1 - t);
      this.place(node, node.x, node.y);
    }, (t) => t).then(() => {
      node.turn = base;
    });
    const { plates, screws } = this.board.level;
    const { x, y, plate } = screws[screw];
    for (let above = plates.length - 1; above > plate; above--) {
      if (this.state.plateScrews[above] > 0 && plateCovers(plateNow(this.board.level, this.state, above), x, y)) {
        const group = this.plates[above];
        group.classList.remove('is-blocking');
        void group.getBoundingClientRect();
        group.classList.add('is-blocking');
        break;
      }
    }
  }

  // -----------------------------------------------
  // ANIMATION
  // -----------------------------------------------

  private async show(events: ScrewEvent[]): Promise<void> {
    const locks = events.some((e) => e.kind === 'boxLeaves');
    if (locks) this.busy++;
    let flights: Promise<void>[] = [];
    let pulled = 0;
    let closed = 0;
    for (const event of events) {
      if (!this.alive) return;
      switch (event.kind) {
        case 'toBox':
          playPop();
          flights.push(this.fly(event.screw, BOX_X[event.slot] + (event.seat - 1) * SEAT_GAP, BOX_Y + 8).then(() => this.seat(event.screw, this.boxes[event.slot]!, event.seat)));
          break;
        case 'toReserve':
          playPop();
          flights.push(this.fly(event.screw, this.reserveX(event.seat), RESERVE_Y).then(() => this.reserveLayer.append(this.screws[event.screw].group)));
          break;
        case 'plateFalls':
          void this.drop(event.plate);
          break;
        case 'plateSwings':
          void this.swingDown(event.plate, event.turn);
          break;
        case 'boxLeaves':
          await Promise.all(flights);
          flights = [];
          playPlip(2 + closed++ * 2);
          await this.leave(event.slot);
          break;
        case 'boxArrives':
          await this.arrive(event.slot, event.box);
          pulled = 0;
          break;
        case 'reserveToBox': {
          const delay = pulled++ * 90;
          flights.push(
            wait(delay)
              .then(() => this.fly(event.screw, BOX_X[event.slot] + (event.seat - 1) * SEAT_GAP, BOX_Y + 8))
              .then(() => this.seat(event.screw, this.boxes[event.slot]!, event.seat)),
          );
          break;
        }
      }
    }
    await Promise.all(flights);
    if (locks) this.busy--;
  }

  private fly(screw: number, toX: number, toY: number): Promise<void> {
    const node = this.screws[screw];
    // From wherever it is drawn now, in the view's units.
    const from = this.viewPoint(node.group);
    this.flyLayer.append(node.group);
    const startTurn = node.turn;
    this.place(node, from.x, from.y);
    return tween(400, (e) => {
      const arc = Math.sin(e * Math.PI);
      node.turn = startTurn - 540 * e;
      this.place(node, from.x + (toX - from.x) * e, from.y + (toY - from.y) * e - 44 * arc, 1 + 0.28 * arc);
    }).then(() => {
      node.turn = startTurn - 540;
    });
  }

  /** Where a screw's centre is, in the view's units, whatever group holds it. */
  private viewPoint(group: SVGGElement): { x: number; y: number } {
    const inView = this.view.getScreenCTM()!.inverse().multiply(group.getScreenCTM()!);
    return { x: inView.e, y: inView.f };
  }

  /** A plate without screws falls straight down, faster and faster, and leaves the board by its bottom edge. */
  private drop(plate: number): Promise<void> {
    const group = this.plates[plate];
    const centre = this.board.level.plates[plate];
    const side = centre.x < BOARD_WIDTH / 2 ? -1 : 1;
    // Far enough for the whole plate to be under the board, wherever it was.
    const fall = BOARD_HEIGHT + 300;
    window.setTimeout(playThunk, 120);
    return wait(140)
      .then(() =>
        tween(900, (_, t) => {
          group.setAttribute('transform', `translate(${side * 14 * t} ${fall * t * t}) rotate(${side * 22 * t} ${centre.x} ${centre.y}) ${this.swings[plate]}`);
        }, (t) => t),
      )
      .then(() => {
        group.style.display = 'none';
      });
  }

  private leave(slot: number): Promise<void> {
    const group = this.boxes[slot];
    if (!group) return Promise.resolve();
    this.boxes[slot] = null;
    return wait(120)
      .then(() =>
        tween(380, (e) => {
          group.setAttribute('transform', `translate(${BOX_X[slot]} ${BOX_Y - 130 * e}) rotate(${-8 * e})`);
          group.style.opacity = String(1 - e);
        }),
      )
      .then(() => group.remove());
  }

  private arrive(slot: number, box: number): Promise<void> {
    const group = this.makeBox(slot, box);
    return tween(460, (e) => group.setAttribute('transform', `translate(${BOX_X[slot]} ${-60 + (BOX_Y + 60) * e})`), easeOutBack);
  }

  // -----------------------------------------------
  // THE END
  // -----------------------------------------------

  private finish(status: 'won' | 'lost'): void {
    this.over = true;
    const difficulty = this.board.difficulty;
    if (status === 'lost') {
      playGambleLose();
      const retry = el('button', { class: 'button', type: 'button' }, 'Réessayer');
      retry.addEventListener('click', () => this.actions.retry());
      const other = el('button', { class: 'button button-secondary', type: 'button' }, 'Autre niveau');
      other.addEventListener('click', () => this.actions.nextBoard());
      this.controls.replaceChildren(
        el(
          'div',
          { class: 'screws-end-panel' },
          el('p', { class: 'screws-end', text: 'La réserve est pleine !' }),
          el('p', { class: 'screws-end-hint', text: 'Regarde sous les plaques avant de dévisser : une vis cachée peut libérer la bonne couleur.' }),
          el('div', { class: 'button-row' }, retry, other),
        ),
      );
      return;
    }
    const stars = screwStars(this.board.level, this.state.peak);
    this.save.boardsDone++;
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveScrews(this.save);
    this.view.classList.add('is-solved');
    playChime();
    window.setTimeout(playFanfare, 350);
    const next = el('button', { class: 'button', type: 'button' }, 'Niveau suivant');
    next.addEventListener('click', () => this.actions.nextBoard());
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'screws-end-panel' },
        el('p', { class: 'screws-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
        el('p', { class: 'screws-end', text: this.state.peak === 0 ? 'Tout est dévissé, sans toucher à la réserve !' : 'Tout est dévissé !' }),
        levelReward(stars, difficulty, this.board.challenge),
        el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/vis' }, 'Menu')),
      ),
    );
  }
}
