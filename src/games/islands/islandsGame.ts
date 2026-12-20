import { el, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playPlip, playRespinMiss, playSeed, playThunk } from '../casino/fx/sound';
import { GRASS, GRASS_EDGE, SAND, SAND_EDGE, SEA, WOOD, WOOD_DARK, WRONG, wavesPattern } from './islandsArt';
import { ISLANDS_HELP } from './islandsHelp';
import { linkKey, linksCross, linksOf, type Link } from './islandsLogic';
import { ISLANDS_LIVES, saveIslands, starsFor, type CurrentArchipelago, type IslandsSave } from './islandsSave';

// -----------------------------------------------
// ONE ARCHIPELAGO
// -----------------------------------------------

const SVG = 'http://www.w3.org/2000/svg';

interface IslandsActions {
  nextArchipelago(): void;
}

interface Press {
  pointer: number;
  island: number;
  x: number;
  y: number;
}

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

export class IslandsGame {
  private readonly board = svg('svg', { class: 'islands-board' });
  private readonly sea = svg('g');
  private readonly bridgeLayer = svg('g');
  private readonly flashLayer = svg('g');
  private readonly ghostLayer = svg('g');
  private readonly islandLayer = svg('g');
  private readonly links: Link[];
  private readonly around: (number | null)[][];
  private readonly answer = new Map<string, number>();
  private readonly placed = new Map<string, number>();
  private readonly lives = el('span', { class: 'islands-pill islands-lives' });
  private readonly progress = el('span', { class: 'islands-pill' });
  private readonly note = el('p', { class: 'islands-note' });
  private readonly controls = el('div', { class: 'islands-controls' });
  private islandNodes: SVGGElement[] = [];
  private size = 360;
  private cell = 40;
  private margin = 6;
  private radius = 15;
  private press: Press | null = null;
  private selected: number | null = null;
  private wasDone: boolean[] = [];
  private over = false;
  private noteTimer = 0;

  constructor(
    root: HTMLElement,
    private readonly save: IslandsSave,
    private readonly current: CurrentArchipelago,
    private readonly actions: IslandsActions,
  ) {
    ({ links: this.links, around: this.around } = linksOf(current.level));
    for (const [a, b, n] of current.level.answer) this.answer.set(linkKey(a, b), n);
    for (const [a, b, n] of current.bridges) this.placed.set(linkKey(a, b), n);
    const defs = svg('defs');
    defs.innerHTML = wavesPattern('islands-waves');
    this.board.append(defs, this.sea, this.bridgeLayer, this.flashLayer, this.ghostLayer, this.islandLayer);

    root.append(
      el(
        'div',
        { class: 'islands-screen islands-play' },
        topBar(`Archipel n°${current.number} · ${current.challenge ? 'Défi du jour' : difficultyName(current.difficulty)}`, helpSlot(ISLANDS_HELP)),
        el('div', { class: 'islands-hud' }, this.lives, this.progress),
        el('div', { class: 'islands-stage' }, this.board),
        this.note,
        this.controls,
      ),
    );
    this.board.addEventListener('pointerdown', this.onPointerDown);
    this.board.addEventListener('pointermove', this.onPointerMove);
    this.board.addEventListener('pointerup', this.onPointerUp);
    this.board.addEventListener('pointercancel', this.onPointerCancel);
    this.board.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('resize', this.onResize);
    this.fit();
    this.wasDone = this.current.level.islands.map((_, i) => this.isDone(i));
    this.render();
    armSoundUnlock();
    openHelpOnFirstVisit(ISLANDS_HELP);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    window.clearTimeout(this.noteTimer);
  }

  // -----------------------------------------------
  // LAYOUT
  // -----------------------------------------------

  private readonly onResize = (): void => {
    this.fit();
    this.render();
  };

  private fit(): void {
    const grid = this.current.level.size;
    const room = Math.min(window.innerWidth - 16, 540, Math.max(280, window.innerHeight - 56 - 50 - 90));
    // A margin of sea all around, so the islands of the edge do not touch the frame.
    this.cell = Math.floor(room / (grid + 0.3));
    this.margin = Math.round(this.cell * 0.15);
    this.size = this.cell * grid + 2 * this.margin;
    this.radius = Math.min(21, this.cell * 0.37);
    this.board.setAttribute('width', String(this.size));
    this.board.setAttribute('height', String(this.size));
    this.board.setAttribute('viewBox', `0 0 ${this.size} ${this.size}`);
    this.sea.replaceChildren(
      svg('rect', { width: this.size, height: this.size, rx: 20, fill: SEA }),
      svg('rect', { width: this.size, height: this.size, rx: 20, fill: 'url(#islands-waves)' }),
    );
    this.buildIslands();
  }

  private at(island: number): { x: number; y: number } {
    const { r, c } = this.current.level.islands[island];
    return { x: this.margin + (c + 0.5) * this.cell, y: this.margin + (r + 0.5) * this.cell };
  }

  private buildIslands(): void {
    this.islandLayer.replaceChildren();
    this.islandNodes = this.current.level.islands.map((island, i) => {
      const { x, y } = this.at(i);
      const group = svg('g', { class: 'islands-island', transform: `translate(${x} ${y})` });
      const body = svg('g', { class: 'islands-island-body' });
      body.style.setProperty('--delay', `${(i % 14) * 40}ms`);
      body.append(
        svg('ellipse', { class: 'islands-island-shadow', cx: 0, cy: this.radius * 0.28, rx: this.radius + 1, ry: this.radius * 0.75 }),
        svg('circle', { class: 'islands-island-ring', r: this.radius + 4.5 }),
        svg('circle', { class: 'islands-island-disc', r: this.radius }),
      );
      const label = svg('text', { class: 'islands-island-number', y: this.radius * 0.38, 'font-size': (this.radius * 1.12).toFixed(1) });
      label.textContent = String(island.need);
      body.append(label);
      group.append(body);
      this.islandLayer.append(group);
      return group;
    });
  }

  // -----------------------------------------------
  // STATE
  // -----------------------------------------------

  private bridgesOf(island: number): number {
    let total = 0;
    for (const link of this.links) if (link.a === island || link.b === island) total += this.placed.get(linkKey(link.a, link.b)) ?? 0;
    return total;
  }

  private isDone(island: number): boolean {
    return this.bridgesOf(island) === this.current.level.islands[island].need;
  }

  private store(): void {
    this.current.bridges = [...this.placed].map(([key, n]) => {
      const [a, b] = key.split('-').map(Number);
      return [a, b, n];
    });
    saveIslands(this.save);
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  private drawBridge(layer: SVGGElement, link: Link, count: number, wrong = false): void {
    const a = this.at(link.a);
    const b = this.at(link.b);
    const gap = this.cell * 0.12;
    const offsets = count === 2 ? [-gap, gap] : [0];
    const width = Math.max(4, this.cell * (count === 2 ? 0.13 : 0.18));
    for (const offset of offsets) {
      const dx = link.horizontal ? 0 : offset;
      const dy = link.horizontal ? offset : 0;
      const line = { x1: a.x + dx, y1: a.y + dy, x2: b.x + dx, y2: b.y + dy };
      layer.append(
        svg('line', { ...line, stroke: wrong ? WRONG : WOOD_DARK, 'stroke-width': width + 2.5 }),
        svg('line', { ...line, stroke: wrong ? '#f7a8b8' : WOOD, 'stroke-width': width, 'stroke-dasharray': `${(width * 0.42).toFixed(1)} ${(width * 0.24).toFixed(1)}` }),
      );
    }
  }

  private render(): void {
    this.bridgeLayer.replaceChildren();
    for (const link of this.links) {
      const count = this.placed.get(linkKey(link.a, link.b)) ?? 0;
      if (count > 0) this.drawBridge(this.bridgeLayer, link, count);
    }
    let done = 0;
    this.current.level.islands.forEach((island, i) => {
      const have = this.bridgesOf(i);
      const finished = have === island.need;
      if (finished) done++;
      const node = this.islandNodes[i];
      node.classList.toggle('is-done', finished);
      node.classList.toggle('is-selected', this.selected === i);
      const disc = node.querySelector('.islands-island-disc')!;
      disc.setAttribute('fill', finished ? GRASS : SAND);
      disc.setAttribute('stroke', finished ? GRASS_EDGE : SAND_EDGE);
    });
    const left = ISLANDS_LIVES - this.current.mistakes;
    this.lives.textContent = '❤️'.repeat(left) + '🤍'.repeat(ISLANDS_LIVES - left);
    this.lives.setAttribute('aria-label', `${left} cœur${left > 1 ? 's' : ''}`);
    this.progress.textContent = `🏝️ ${done}/${this.current.level.islands.length} îles`;
  }

  private say(text: string): void {
    window.clearTimeout(this.noteTimer);
    this.note.textContent = text;
    this.note.classList.add('is-shown');
    this.noteTimer = window.setTimeout(() => this.note.classList.remove('is-shown'), 2600);
  }

  private flash(link: Link, count: number): void {
    const group = svg('g', { class: 'islands-flash' });
    this.drawBridge(group, link, count, true);
    this.flashLayer.append(group);
    window.setTimeout(() => group.remove(), 650);
  }

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private pointerAt(event: PointerEvent): { x: number; y: number } {
    const rect = this.board.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * this.size, y: ((event.clientY - rect.top) / rect.height) * this.size };
  }

  private islandAt(point: { x: number; y: number }): number | null {
    let best: number | null = null;
    let bestDistance = Math.max(this.radius * 1.4, this.cell * 0.5);
    this.current.level.islands.forEach((_, i) => {
      const { x, y } = this.at(i);
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  }

  /** The neighbour a drag points to: right, down, left or up. */
  private aimed(island: number, dx: number, dy: number): number | null {
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    return this.around[island][direction];
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.over || this.press || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = this.pointerAt(event);
    const island = this.islandAt(point);
    if (island === null) {
      if (this.selected !== null) {
        this.selected = null;
        this.render();
      }
      return;
    }
    event.preventDefault();
    this.board.setPointerCapture(event.pointerId);
    this.press = { pointer: event.pointerId, island, ...point };
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const press = this.press;
    if (!press || event.pointerId !== press.pointer) return;
    const point = this.pointerAt(event);
    const dx = point.x - press.x;
    const dy = point.y - press.y;
    this.ghostLayer.replaceChildren();
    if (Math.hypot(dx, dy) < this.cell * 0.35) return;
    const target = this.aimed(press.island, dx, dy);
    if (target === null) return;
    const a = this.at(press.island);
    const b = this.at(target);
    this.ghostLayer.append(svg('line', { class: 'islands-ghost', x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const press = this.press;
    if (!press || event.pointerId !== press.pointer) return;
    this.press = null;
    this.ghostLayer.replaceChildren();
    const point = this.pointerAt(event);
    const dx = point.x - press.x;
    const dy = point.y - press.y;
    if (Math.hypot(dx, dy) >= this.cell * 0.35) {
      this.selected = null;
      const target = this.aimed(press.island, dx, dy);
      if (target !== null) this.addBridge(press.island, target);
      else this.render();
      return;
    }
    // A tap: choose an island, then touch its neighbour.
    const chosen = this.selected;
    if (chosen !== null && chosen !== press.island && this.around[chosen].includes(press.island)) {
      this.selected = null;
      this.addBridge(chosen, press.island);
      return;
    }
    this.selected = chosen === press.island ? null : press.island;
    if (this.selected !== null) playSeed(1);
    this.render();
  };

  private readonly onPointerCancel = (): void => {
    this.press = null;
    this.ghostLayer.replaceChildren();
  };

  // -----------------------------------------------
  // RULES
  // -----------------------------------------------

  private addBridge(a: number, b: number): void {
    const key = linkKey(a, b);
    const link = this.links.find((one) => linkKey(one.a, one.b) === key)!;
    const count = this.placed.get(key) ?? 0;
    if (count >= 2) {
      this.say('Jamais plus de 2 ponts entre deux îles.');
      this.render();
      return;
    }
    const islands = this.current.level.islands;
    const blocking = this.links.find((other) => (this.placed.get(linkKey(other.a, other.b)) ?? 0) > 0 && linksCross(islands, link, other));
    if (count === 0 && blocking) {
      // Breaking a rule anyone can see is not a mistake: the bridge just does not go.
      this.flash(link, 1);
      this.say('Les ponts ne se croisent jamais.');
      playSeed(0);
      this.render();
      return;
    }
    if (count + 1 > (this.answer.get(key) ?? 0)) {
      this.mistake(link, count + 1);
      return;
    }
    this.placed.set(key, count + 1);
    playThunk();
    this.store();
    this.render();
    this.cheerFinishedIslands();
    if (this.finished()) this.win();
  }

  private cheerFinishedIslands(): void {
    let step = 0;
    this.current.level.islands.forEach((_, i) => {
      const done = this.isDone(i);
      if (done && !this.wasDone[i]) {
        const node = this.islandNodes[i];
        node.classList.remove('just-done');
        void node.getBoundingClientRect();
        node.classList.add('just-done');
        window.setTimeout(() => playPlip(4 + step), 90 + step * 90);
        step++;
      }
      this.wasDone[i] = done;
    });
  }

  private mistake(link: Link, count: number): void {
    this.flash(link, count);
    playRespinMiss();
    this.current.mistakes++;
    this.lives.classList.remove('is-hurt');
    void this.lives.getBoundingClientRect();
    this.lives.classList.add('is-hurt');
    if (this.current.mistakes >= ISLANDS_LIVES) {
      this.current.mistakes = 0;
      this.current.resets++;
      this.placed.clear();
      this.wasDone = this.current.level.islands.map(() => false);
      this.say('3 erreurs : l’archipel repart de zéro.');
      this.store();
      window.setTimeout(() => this.render(), 450);
      return;
    }
    this.say(this.current.mistakes === 1 ? 'Ce pont ne fait pas partie de la solution.' : 'Encore une erreur et l’archipel repart de zéro !');
    this.store();
    this.render();
  }

  private finished(): boolean {
    for (const [key, n] of this.answer) if ((this.placed.get(key) ?? 0) !== n) return false;
    return true;
  }

  // -----------------------------------------------
  // THE END
  // -----------------------------------------------

  private win(): void {
    this.over = true;
    const stars = starsFor(this.current.mistakes, this.current.resets);
    const difficulty = this.current.difficulty;
    this.save.archipelagosDone++;
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveIslands(this.save);
    this.board.classList.add('is-solved');
    playChime();
    window.setTimeout(playFanfare, 350);

    const next = el('button', { class: 'button', type: 'button' }, 'Archipel suivant');
    next.addEventListener('click', () => this.actions.nextArchipelago());
    const said = this.current.resets > 0 ? 'Tout l’archipel est relié, après un nouveau départ !' : this.current.mistakes === 0 ? 'Tout l’archipel est relié, sans une erreur !' : 'Tout l’archipel est relié !';
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'islands-end-panel' },
        el('p', { class: 'islands-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
        el('p', { class: 'islands-end', text: said }),
        levelReward(stars, difficulty, this.current.challenge),
        el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/archipel' }, 'Menu')),
      ),
    );
  }
}
