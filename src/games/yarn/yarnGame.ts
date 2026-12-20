import { el, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playPluck, playPop, playSeed } from '../casino/fx/sound';
import { ballSvg, blanketPattern, darker, paletteOf } from './yarnArt';
import { YARN_HELP } from './yarnHelp';
import { tangles, type Point } from './yarnLogic';
import { clock, saveYarn, starLimits, starsFor, type CurrentBasket, type YarnSave } from './yarnSave';

// -----------------------------------------------
// ONE BASKET OF TANGLED YARN
// -----------------------------------------------

const SVG = 'http://www.w3.org/2000/svg';
const MAX_UNDO = 300;
/** The clock is saved this often while it runs, in ms. */
const SAVE_CLOCK_MS = 5000;
const CONFETTI = ['#ff8fb1', '#ffc857', '#6cc4ff', '#b18cff', '#5fd3a4', '#ff7b7b'];

interface YarnActions {
  nextBasket(): void;
}

interface Drag {
  pointer: number;
  ball: number;
  /** From the finger to the ball's centre, in pixels: the ball does not jump under the finger. */
  offset: Point;
  from: Point;
}

interface Strand {
  group: SVGGElement;
  paths: SVGPathElement[];
}

interface Paper {
  node: SVGRectElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  delay: number;
}

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

export class YarnGame {
  private readonly board = svg('svg', { class: 'yarn-board' });
  private readonly strandLayer = svg('g', { class: 'yarn-strands' });
  private readonly knotLayer = svg('g', { class: 'yarn-knots' });
  private readonly ballLayer = svg('g', { class: 'yarn-balls' });
  private readonly paperLayer = svg('g', { class: 'yarn-confetti' });
  private readonly blanket = svg('rect', { fill: 'url(#yarn-blanket)' });
  private readonly strands: Strand[] = [];
  private readonly balls: SVGGElement[] = [];
  private readonly knots: SVGCircleElement[] = [];
  private readonly colors: string[];
  private readonly knotCount = el('span', { class: 'yarn-pill' });
  private readonly timeEl = el('span', { class: 'yarn-pill yarn-pill-time' });
  private readonly controls = el('div', { class: 'yarn-controls' });
  private readonly undoButton = el('button', { class: 'button button-secondary', type: 'button' }, '↶ Annuler');
  private readonly undoStack: { ball: number; from: Point }[] = [];
  /** When the clock was last started (performance.now()), or null while it is stopped. */
  private since: number | null = null;
  private ticker = 0;
  private savedClockAt = 0;
  private width = 360;
  private height = 480;
  private radius = 18;
  private drag: Drag | null = null;
  private pending = false;
  private caught: boolean[] = [];
  private lastKnots = Infinity;
  private soundAt = 0;
  private soundStep = 0;
  private over = false;
  private looping = false;
  private cheerStart = 0;
  private papers: Paper[] = [];

  constructor(
    root: HTMLElement,
    private readonly save: YarnSave,
    private readonly basket: CurrentBasket,
    private readonly actions: YarnActions,
  ) {
    const palette = paletteOf(basket.level.palette);
    this.colors = basket.level.start.map((_, ball) => palette[ball % palette.length]);
    const defs = svg('defs');
    defs.innerHTML = blanketPattern('yarn-blanket');
    this.board.append(defs, this.blanket, this.strandLayer, this.knotLayer, this.ballLayer, this.paperLayer);
    this.buildStrands();
    this.buildControls();

    root.append(
      el(
        'div',
        { class: 'yarn-screen yarn-play' },
        topBar(`Panier n°${basket.number} · ${basket.challenge ? 'Défi du jour' : difficultyName(basket.difficulty)}`, helpSlot(YARN_HELP)),
        el('div', { class: 'yarn-hud' }, this.knotCount, this.timeEl),
        el('div', { class: 'yarn-stage' }, this.board),
        this.controls,
      ),
    );
    this.board.addEventListener('pointerdown', this.onPointerDown);
    this.board.addEventListener('pointermove', this.onPointerMove);
    this.board.addEventListener('pointerup', this.onPointerUp);
    this.board.addEventListener('pointercancel', this.onPointerUp);
    this.board.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.fit();
    this.render();
    // A basket taken up again: the clock goes on at once.
    if (basket.seconds > 0) this.startClock();
    armSoundUnlock();
    openHelpOnFirstVisit(YARN_HELP);
  }

  dispose(): void {
    this.looping = false;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (!this.over) {
      this.stopClock();
      saveYarn(this.save);
    }
  }

  // -----------------------------------------------
  // THE CLOCK
  // -----------------------------------------------
  // It starts with the first ball touched and only runs while the basket is on screen.

  private secondsNow(): number {
    return this.basket.seconds + (this.since === null ? 0 : (performance.now() - this.since) / 1000);
  }

  private startClock(): void {
    if (this.over || this.since !== null || document.hidden) return;
    this.since = performance.now();
    this.savedClockAt = this.since;
    this.ticker = window.setInterval(() => {
      this.refreshClock();
      if (performance.now() - this.savedClockAt > SAVE_CLOCK_MS) {
        this.bankClock();
        saveYarn(this.save);
      }
    }, 250);
  }

  /** Puts the time run so far into the save, the clock still running. */
  private bankClock(): void {
    if (this.since === null) return;
    const now = performance.now();
    this.basket.seconds += (now - this.since) / 1000;
    this.since = now;
    this.savedClockAt = now;
  }

  private stopClock(): void {
    if (this.since === null) return;
    this.basket.seconds = this.secondsNow();
    this.since = null;
    window.clearInterval(this.ticker);
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      if (this.since === null) return;
      this.stopClock();
      saveYarn(this.save);
    } else if (this.basket.seconds > 0) this.startClock();
  };

  private refreshClock(): void {
    const seconds = this.secondsNow();
    const [three, two] = starLimits(this.colors.length);
    const goal = seconds <= three ? ` · ★★★ jusqu’à ${clock(three)}` : seconds <= two ? ` · ★★ jusqu’à ${clock(two)}` : '';
    this.timeEl.textContent = `⏱ ${clock(seconds)}${goal}`;
  }

  // -----------------------------------------------
  // BUILDING
  // -----------------------------------------------

  private buildStrands(): void {
    // A strand is spun from the yarn of its first ball.
    for (const [a] of this.basket.level.edges) {
      const group = svg('g', { class: 'yarn-strand' });
      const paths = ['yarn-strand-edge', 'yarn-strand-main', 'yarn-strand-twist'].map((name) => svg('path', { class: name }));
      paths[0].setAttribute('stroke', darker(this.colors[a], 0.45));
      paths[1].setAttribute('stroke', this.colors[a]);
      group.append(...paths);
      this.strandLayer.append(group);
      this.strands.push({ group, paths });
    }
  }

  private buildBalls(): void {
    this.ballLayer.replaceChildren();
    this.balls.length = 0;
    this.colors.forEach((color, ball) => {
      const group = svg('g', { class: 'yarn-ball' });
      const body = svg('g', { class: 'yarn-ball-body' });
      body.innerHTML = ballSvg(this.radius, color);
      body.style.setProperty('--delay', `${(ball % 12) * 45}ms`);
      group.append(body);
      this.ballLayer.append(group);
      this.balls.push(group);
    });
  }

  private buildControls(): void {
    this.undoButton.addEventListener('click', () => this.undo());
    const restart = el('button', { class: 'button button-secondary', type: 'button' }, 'Tout remettre');
    restart.addEventListener('click', () => {
      if (this.over || !confirm('Remettre toutes les pelotes à leur place de départ ?')) return;
      this.basket.balls = this.basket.level.start.map((point) => ({ ...point }));
      this.undoStack.length = 0;
      saveYarn(this.save);
      this.render();
    });
    this.controls.replaceChildren(el('div', { class: 'button-row' }, this.undoButton, restart));
  }

  private readonly onResize = (): void => {
    this.fit();
    this.render();
  };

  private fit(): void {
    this.width = Math.round(Math.min(window.innerWidth - 16, 560));
    this.height = Math.round(Math.max(300, Math.min(window.innerHeight - 56 - 44 - 70, this.width * 1.4)));
    const count = this.colors.length;
    this.radius = Math.round(Math.max(12, Math.min(22, Math.min(this.width, this.height) / (Math.sqrt(count) * 4))));
    this.board.setAttribute('width', String(this.width));
    this.board.setAttribute('height', String(this.height));
    this.board.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);
    this.blanket.setAttribute('width', String(this.width));
    this.blanket.setAttribute('height', String(this.height));
    this.blanket.setAttribute('rx', '22');
    this.board.style.setProperty('--strand', `${Math.max(4, this.radius * 0.36)}px`);
    this.buildBalls();
  }

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private pointerAt(event: PointerEvent): Point {
    const rect = this.board.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * this.width, y: ((event.clientY - rect.top) / rect.height) * this.height };
  }

  private px(ball: number): Point {
    const point = this.basket.balls[ball];
    const margin = this.radius + 3;
    return { x: margin + point.x * (this.width - 2 * margin), y: margin + point.y * (this.height - 2 * margin) };
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.over || this.drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const at = this.pointerAt(event);
    let best = -1;
    let bestDistance = Math.max(this.radius * 1.6, 26);
    this.basket.balls.forEach((_, ball) => {
      const p = this.px(ball);
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < bestDistance) {
        best = ball;
        bestDistance = distance;
      }
    });
    if (best < 0) return;
    event.preventDefault();
    this.board.setPointerCapture(event.pointerId);
    const p = this.px(best);
    this.drag = { pointer: event.pointerId, ball: best, offset: { x: p.x - at.x, y: p.y - at.y }, from: { ...this.basket.balls[best] } };
    // The lifted ball goes over the others.
    this.ballLayer.append(this.balls[best]);
    this.balls[best].classList.add('is-lifted');
    this.startClock();
    playPop();
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const at = this.pointerAt(event);
    const margin = this.radius + 3;
    const x = (at.x + drag.offset.x - margin) / (this.width - 2 * margin);
    const y = (at.y + drag.offset.y - margin) / (this.height - 2 * margin);
    this.basket.balls[drag.ball] = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
    if (!this.pending) {
      this.pending = true;
      requestAnimationFrame(() => {
        this.pending = false;
        this.render();
      });
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    this.drag = null;
    this.balls[drag.ball].classList.remove('is-lifted');
    const to = this.basket.balls[drag.ball];
    const moved = Math.hypot((to.x - drag.from.x) * this.width, (to.y - drag.from.y) * this.height) > 4;
    if (moved) {
      this.undoStack.push({ ball: drag.ball, from: drag.from });
      if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
      playSeed(2);
    } else {
      this.basket.balls[drag.ball] = drag.from;
    }
    const knots = this.render();
    if (moved && knots === 0) this.win();
    else {
      this.bankClock();
      saveYarn(this.save);
    }
  };

  private undo(): void {
    const last = this.undoStack.pop();
    if (!last || this.over) return;
    this.basket.balls[last.ball] = last.from;
    saveYarn(this.save);
    this.render();
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  /** Draws everything where it is now; returns the knots left. */
  private render(wobble = 0, now = 0): number {
    const points = this.basket.balls.map((_, ball) => this.px(ball));
    const { crossings, caught, worried } = tangles(points, this.basket.level.edges, this.radius * 0.8);

    this.basket.level.edges.forEach(([a, b], i) => {
      const pa = points[a];
      const pb = points[b];
      let d = `M${pa.x.toFixed(1)} ${pa.y.toFixed(1)} L${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`;
      if (wobble > 0) {
        // Plucked strings: each one shakes a little across its length.
        const length = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1;
        const shake = wobble * Math.sin(now / 28 + i * 1.7) * Math.min(1, length / 120);
        const cx = (pa.x + pb.x) / 2 + (-(pb.y - pa.y) / length) * shake;
        const cy = (pa.y + pb.y) / 2 + ((pb.x - pa.x) / length) * shake;
        d = `M${pa.x.toFixed(1)} ${pa.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`;
      }
      const strand = this.strands[i];
      for (const path of strand.paths) path.setAttribute('d', d);
      strand.group.classList.toggle('is-caught', caught[i]);
      if (this.caught[i] && !caught[i]) {
        // Freed just now: a quick shine along the strand.
        strand.group.classList.remove('just-freed');
        void strand.group.getBoundingClientRect();
        strand.group.classList.add('just-freed');
      }
    });
    this.caught = caught;

    while (this.knots.length < crossings.length) {
      const knot = svg('circle', { class: 'yarn-knot' });
      this.knotLayer.append(knot);
      this.knots.push(knot);
    }
    this.knots.forEach((knot, i) => {
      const at = crossings[i];
      knot.style.display = at ? '' : 'none';
      if (!at) return;
      knot.setAttribute('cx', at.x.toFixed(1));
      knot.setAttribute('cy', at.y.toFixed(1));
      knot.setAttribute('r', String(Math.max(3, this.radius * 0.2)));
    });

    points.forEach((p, ball) => {
      this.balls[ball].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      this.balls[ball].classList.toggle('is-worried', worried[ball]);
    });

    // A rising pluck each time a knot comes undone while dragging.
    const knots = crossings.length;
    const time = performance.now();
    if (this.drag && knots < this.lastKnots && time - this.soundAt > 90) {
      if (time - this.soundAt > 1500) this.soundStep = 0;
      playPluck(this.soundStep++);
      this.soundAt = time;
    }
    this.lastKnots = knots;
    this.knotCount.textContent = knots === 0 ? '✨ Démêlé !' : `🧶 ${knots} nœud${knots > 1 ? 's' : ''}`;
    this.knotCount.classList.toggle('is-done', knots === 0);
    this.refreshClock();
    this.undoButton.disabled = this.undoStack.length === 0 || this.over;
    return knots;
  }

  // -----------------------------------------------
  // THE END
  // -----------------------------------------------

  private win(): void {
    this.stopClock();
    this.over = true;
    const balls = this.colors.length;
    const stars = starsFor(this.basket.seconds, balls);
    const { difficulty, challenge } = this.basket;
    this.save.basketsDone++;
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveYarn(this.save);
    this.undoButton.disabled = true;

    this.board.classList.add('is-solved');
    playChime();
    window.setTimeout(playFanfare, 350);
    this.cheerStart = performance.now();
    this.throwConfetti();
    this.looping = true;
    requestAnimationFrame(this.frame);

    const next = el('button', { class: 'button', type: 'button' }, 'Panier suivant');
    next.addEventListener('click', () => this.actions.nextBasket());
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'yarn-end-panel' },
        el('p', { class: 'yarn-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
        el('p', { class: 'yarn-end', text: `Tout est démêlé en ${clock(this.basket.seconds)} !` }),
        levelReward(stars, difficulty, challenge),
        el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/pelotes' }, 'Menu')),
      ),
    );
  }

  private throwConfetti(): void {
    for (let i = 0; i < 70; i++) {
      const node = svg('rect', { width: 8, height: 4, rx: 1, fill: CONFETTI[i % CONFETTI.length] });
      this.paperLayer.append(node);
      this.papers.push({
        node,
        x: Math.random() * this.width,
        y: -10 - Math.random() * this.height * 0.3,
        vx: (Math.random() - 0.5) * 60,
        vy: 60 + Math.random() * 90,
        spin: (Math.random() - 0.5) * 600,
        delay: Math.random() * 500,
      });
    }
  }

  private readonly frame = (now: number): void => {
    if (!this.looping) return;
    const t = (now - this.cheerStart) / 1000;
    // The strands tighten with a twang that fades away.
    const wobble = t < 1.2 ? this.radius * 0.7 * Math.exp(-3.2 * t) : 0;
    this.render(wobble, now);
    for (const paper of this.papers) {
      const s = Math.max(0, t - paper.delay / 1000);
      const x = paper.x + paper.vx * s;
      const y = paper.y + paper.vy * s + 40 * s * s;
      paper.node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(paper.spin * s).toFixed(0)})`);
      paper.node.setAttribute('opacity', String(Math.max(0, 1 - s / 3)));
    }
    if (t > 3.6) {
      this.looping = false;
      this.paperLayer.replaceChildren();
      this.papers = [];
      this.render();
      return;
    }
    requestAnimationFrame(this.frame);
  };
}
