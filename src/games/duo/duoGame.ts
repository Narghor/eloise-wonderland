import { el, topBar } from '../../dom';
import { difficultyName } from '../../difficulty';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { levelReward } from '../../companion/reward';
import { armSoundUnlock, playChime, playFanfare, playLose, playPlip, playPop, playSeed } from '../casino/fx/sound';
import { EMPTY, lineCells, type Token } from './duoLogic';
import { findHint, type DuoHint } from './duoHint';
import { petName, shareTokenImages, token } from './duoArt';
import { duoHelp } from './duoHelp';
import { saveDuo, type CurrentDuo, type DuoMode, type DuoSave } from './duoSave';

// -----------------------------------------------
// ONE DUO GRID
// -----------------------------------------------

interface DuoActions {
  /** `onWait`: told when the grid is still being made in the background. */
  nextGrid(onWait?: () => void): void;
  /** Plays the same grid again from scratch. */
  restartGrid(): void;
}

/** The third mistake starts the grid over. */
export const LIVES = 3;

/** Zero mistakes is 3 stars, then one star less per mistake; a finished grid always has at least 1. */
export function starsForMistakes(mistakes: number): number {
  return Math.max(1, 3 - mistakes);
}

/** Toucher mode: a cell in progress checks itself after this long without a touch on it. */
export const PENDING_MS = 1500;

const CONFETTI_COLORS = ['#ff8fb8', '#ffd36b', '#8fd0ff', '#b99af0', '#7fdcae', '#ffae6b'];

export class DuoGame {
  private readonly size: number;
  private readonly screen = el('div', { class: 'duo-screen duo-play' });
  private readonly board = el('div', { class: 'duo-board', role: 'grid' });
  private readonly cells: HTMLElement[] = [];
  private readonly livesEl = el('span', { class: 'duo-lives', 'aria-label': 'Cœurs' });
  private readonly controls = el('div', { class: 'duo-controls' });
  private readonly pencils: HTMLButtonElement[] = [];
  /** Places one right token and says why, for a heart. */
  private readonly hintButton = el('button', { class: 'button button-secondary duo-hint-button', type: 'button' });
  /** What sits under the board while playing (legend or pencils, hint button); a hint's reason shows in its place. */
  private normalControls: HTMLElement[] = [];
  /** Cells lit by the hint on show, cleared at the next touch. */
  private hintCells: number[] = [];
  private readonly pet = petName();
  private pencil: Token = 0;
  /** Toucher mode: tap a cell to cycle it (empty, Eloise, companion), or crayons: pick a token, then tap. */
  private readonly mode: DuoMode;
  /** Toucher mode: the cell being changed, checked only once another cell is touched. Never saved. */
  private pending: { cell: number; kind: Token } | null = null;
  /** Checks the cell in progress PENDING_MS after its last touch. */
  private pendingTimer = 0;
  /** Won, or lost on the last heart: the board takes no more input. */
  private over = false;
  private timers: number[] = [];

  constructor(
    root: HTMLElement,
    private readonly save: DuoSave,
    private readonly duo: CurrentDuo,
    private readonly actions: DuoActions,
  ) {
    this.size = duo.size;
    this.mode = save.mode;
    shareTokenImages(this.screen);
    this.buildBoard();
    if (this.mode === 'pencil') this.buildPencils();
    else this.buildLegend();
    const help = duoHelp(this.pet);
    this.screen.append(
      topBar(`Grille n°${duo.number} · ${duo.challenge ? 'Défi du jour' : difficultyName(duo.difficulty)}`, helpSlot(help, this.livesEl)),
      el('div', { class: 'duo-board-wrap' }, el('div', { class: 'duo-frame' }, this.board)),
      this.controls,
    );
    // Sized before it shows: a board wider than the phone would widen the page it is measured on.
    this.fitBoard();
    root.append(this.screen);
    this.refreshLives();
    this.hintButton.addEventListener('click', () => this.useHint());
    this.board.addEventListener('pointerdown', this.onPointerDown);
    this.board.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('resize', this.fitBoard);
    window.addEventListener('keydown', this.onKey);
    // Captured before anything else: a touch anywhere but on the cell in progress checks it first,
    // then the touch does what it does (another cell, a button, the back link...).
    document.addEventListener('pointerdown', this.onAnyPointer, true);
    document.addEventListener('visibilitychange', this.onVisibility);
    armSoundUnlock();
    openHelpOnFirstVisit(help);
  }

  dispose(): void {
    window.removeEventListener('resize', this.fitBoard);
    window.removeEventListener('keydown', this.onKey);
    document.removeEventListener('pointerdown', this.onAnyPointer, true);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.clearTimeout(this.pendingTimer);
    for (const timer of this.timers) window.clearTimeout(timer);
  }

  private later(ms: number, action: () => void): void {
    this.timers.push(window.setTimeout(action, ms));
  }

  // -----------------------------------------------
  // BUILDING
  // -----------------------------------------------

  private buildBoard(): void {
    const n = this.size;
    this.board.style.setProperty('--size', String(n));
    this.board.classList.toggle('is-big', n >= 10);
    for (let cell = 0; cell < n * n; cell++) {
      const element = el('div', { class: 'duo-cell', role: 'gridcell' });
      if (this.duo.givens[cell]) element.classList.add('is-given');
      this.cells.push(element);
      this.board.append(element);
      this.paintCell(cell);
    }
  }

  private buildPencils(): void {
    const row = el('div', { class: 'duo-pencils', role: 'group', 'aria-label': 'Crayon' });
    for (const kind of [0, 1] as const) {
      const name = kind === 0 ? 'Eloise' : this.pet;
      const button = el(
        'button',
        { class: `duo-pencil ${kind === 0 ? 'is-eloise' : 'is-pet'}`, type: 'button', 'aria-label': `Crayon ${name}` },
        token(kind),
        el('span', { class: 'duo-pencil-name', text: name }),
      );
      button.addEventListener('click', () => this.selectPencil(kind));
      this.pencils.push(button);
      row.append(button);
    }
    this.normalControls = [row, el('p', { class: 'duo-pencil-hint' }), this.hintButton, el('p', { class: 'duo-hint-mouse', text: 'Clic droit : poser l’autre jeton · touches 1 et 2 : changer de crayon.' })];
    this.controls.replaceChildren(...this.normalControls);
    this.selectPencil(0);
  }

/** Toucher mode: no pencils, a small key of the two tokens instead. */
  private buildLegend(): void {
    const item = (kind: Token, text: string) => el('span', { class: 'duo-legend-item' }, token(kind), el('span', { text }));
    this.normalControls = [
      el('div', { class: 'duo-legend' }, item(0, '1 toucher : Eloise'), item(1, `2 touchers : ${this.pet}`)),
      el('p', { class: 'duo-pencil-hint', text: 'Un 3e toucher vide la case. Elle se valide toute seule après 1,5 s, ou quand tu touches ailleurs.' }),
      this.hintButton,
      el('p', { class: 'duo-hint-mouse', text: 'Clic droit : le même tour, dans l’autre sens.' }),
    ];
    this.controls.replaceChildren(...this.normalControls);
  }

  private selectPencil(kind: Token): void {
    this.pencil = kind;
    this.pencils.forEach((button, index) => {
      button.classList.toggle('is-active', index === kind);
      button.setAttribute('aria-pressed', String(index === kind));
    });
    const hint = this.controls.querySelector('.duo-pencil-hint');
    if (hint) hint.textContent = `Touche une case vide pour poser ${kind === 0 ? 'Eloise' : this.pet}.`;
  }

  /** The grid fills the phone's width; on PC it stays a comfortable size, centred. */
  private readonly fitBoard = (): void => {
    const n = this.size;
    const gap = n >= 10 ? 2 : 3;
    const frame = 2 * 8;
    const width = Math.min(document.documentElement.clientWidth, window.innerWidth) - 20;
    const height = Math.min(document.documentElement.clientHeight, window.innerHeight) - 60 - 170;
    const room = Math.min(width, 520) - frame;
    const cell = Math.floor(Math.max(22, Math.min(64, (room - gap * (n - 1)) / n, (height - frame - gap * (n - 1)) / n)));
    this.board.style.setProperty('--cell', `${cell}px`);
    this.board.style.setProperty('--gap', `${gap}px`);
  };

  // -----------------------------------------------
  // INPUT
  // -----------------------------------------------

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.over || (event.button !== 0 && event.button !== 2)) return;
    const cell = this.cells.indexOf((event.target as HTMLElement).closest('.duo-cell') as HTMLElement);
    if (cell < 0) return;
    event.preventDefault();
    this.closeHint();
    if (this.mode === 'tap') {
      this.tapCell(cell, event.button === 2 ? -1 : 1);
      return;
    }
    const kind = (event.button === 2 ? 1 - this.pencil : this.pencil) as Token;
    this.tryToken(cell, kind);
  };

  /**
   * Toucher mode. Touching another cell first checks the cell in progress (locked if right,
   * refused if wrong); then the touched cell turns: empty, Eloise, companion, empty again
   * (the other way round with a right click). The last empty cell ends the grid once it is right.
   */
  private tapCell(cell: number, direction: 1 | -1): void {
    if (this.pending && this.pending.cell !== cell) this.checkPending();
    if (this.over || this.filled(cell)) return;
    const cycle: (Token | null)[] = [null, 0, 1];
    const now = this.pending?.cell === cell ? this.pending.kind : null;
    const next = cycle[(cycle.indexOf(now) + (direction === 1 ? 1 : 2)) % 3];
    this.pending = next === null ? null : { cell, kind: next };
    this.paintCell(cell);
    playSeed(next === null ? 0 : next + 2);
    window.clearTimeout(this.pendingTimer);
    if (next === null) return;
    this.cells[cell].classList.add('just-placed');
    // The last empty cell ends the grid as soon as it is right; otherwise it waits like any other.
    const emptyLeft = this.cells.filter((_, c) => !this.filled(c)).length;
    if (emptyLeft === 1 && this.duo.solution[cell] === next) {
      this.checkPending();
      return;
    }
    this.startPendingTimer();
  }

  /** The cell in progress is checked now: locked if right, refused (and emptied) if wrong. */
  private checkPending(): void {
    window.clearTimeout(this.pendingTimer);
    const pending = this.pending;
    if (!pending || this.over) return;
    this.pending = null;
    this.paintCell(pending.cell);
    this.tryToken(pending.cell, pending.kind);
  }

  /** (Re)starts the 1.5 s count, and the ring that fills around the cell meanwhile. */
  private startPendingTimer(): void {
    window.clearTimeout(this.pendingTimer);
    if (!this.pending) return;
    const element = this.cells[this.pending.cell];
    element.classList.remove('is-counting');
    void element.offsetWidth;
    element.classList.add('is-counting');
    this.pendingTimer = window.setTimeout(() => this.checkPending(), PENDING_MS);
  }

  private readonly onAnyPointer = (event: PointerEvent): void => {
    if (!this.pending || this.over) return;
    if (this.cells[this.pending.cell].contains(event.target as Node)) return;
    this.checkPending();
  };

  /**
   * Hidden page (another tab, phone locked): the count stops, as she is not looking. Back on the
   * page, it starts again from a full 1.5 s, so a cell is never checked behind her back.
   */
  private readonly onVisibility = (): void => {
    if (!this.pending || this.over) return;
    if (document.hidden) {
      window.clearTimeout(this.pendingTimer);
      this.cells[this.pending.cell].classList.remove('is-counting');
    } else {
      this.startPendingTimer();
    }
  };

  private readonly onKey = (event: KeyboardEvent): void => {
    if (this.over || this.mode !== 'pencil') return;
    if (event.key === '1') this.selectPencil(0);
    else if (event.key === '2') this.selectPencil(1);
  };

  private filled(cell: number): boolean {
    return this.duo.givens[cell] || this.duo.placed[cell];
  }

  /** A right token stays and locks; a wrong one is refused and costs a heart. */
  private tryToken(cell: number, kind: Token): void {
    if (this.filled(cell)) return;
    if (this.duo.solution[cell] !== kind) {
      this.duo.mistakes++;
      saveDuo(this.save);
      this.refreshLives(true);
      this.refuse(cell, kind);
      playLose();
      if (this.duo.mistakes >= LIVES) this.lose();
      return;
    }
    this.duo.placed[cell] = true;
    saveDuo(this.save);
    this.paintCell(cell);
    this.cells[cell].classList.add('just-placed');
    playPop();
    const lines = this.linesDoneBy(cell);
    if (this.duo.placed.every((placed, c) => placed || this.duo.givens[c])) {
      this.win();
      return;
    }
    lines.forEach((line, index) => this.later(index * 120, () => this.glow(line, index)));
  }

  /** The row and the column of this cell that it just completed. */
  private linesDoneBy(cell: number): number[] {
    const n = this.size;
    const lines = [Math.floor(cell / n), n + (cell % n)];
    return lines.filter((line) => lineCells(n)[line].every((c) => this.filled(c)));
  }

  /** A full line lights up for a moment, cell after cell. */
  private glow(line: number, index: number): void {
    playPlip(3 + index * 2);
    lineCells(this.size)[line].forEach((cell, k) => {
      const element = this.cells[cell];
      element.classList.remove('is-glow');
      element.style.setProperty('--delay', `${k * 25}ms`);
      void element.offsetWidth;
      element.classList.add('is-glow');
      this.later(900 + k * 25, () => element.classList.remove('is-glow'));
    });
  }

  /** The refused token shows up, shakes and leaves; the cell flashes red. */
  private refuse(cell: number, kind: Token): void {
    const element = this.cells[cell];
    element.classList.remove('is-wrong');
    void element.offsetWidth;
    element.classList.add('is-wrong');
    const ghost = token(kind, 'duo-ghost');
    element.append(ghost);
    this.later(750, () => {
      ghost.remove();
      element.classList.remove('is-wrong');
    });
  }

  private paintCell(cell: number): void {
    const element = this.cells[cell];
    element.replaceChildren();
    element.classList.remove('just-placed');
    const shown = this.filled(cell);
    const pending = this.pending?.cell === cell ? this.pending : null;
    element.classList.toggle('is-filled', shown);
    element.classList.toggle('is-pending', !!pending);
    if (!pending) element.classList.remove('is-counting');
    if (shown) element.append(token(this.duo.solution[cell]));
    else if (pending) element.append(token(pending.kind));
  }

  /** One heart per life, the lost ones greyed; the one just lost pops. */
  private refreshLives(justLost = false): void {
    const left = Math.max(0, LIVES - this.duo.mistakes);
    this.livesEl.replaceChildren(
      ...Array.from({ length: LIVES }, (_, i) => el('span', { class: `duo-heart${i < left ? '' : ' is-gone'}${justLost && i === left ? ' is-lost' : ''}`, text: '♥' })),
    );
    this.livesEl.setAttribute('aria-label', `${left} cœur${left > 1 ? 's' : ''}`);
    // A hint costs a heart, never the last one: that would start the grid over.
    this.hintButton.disabled = left <= 1;
    this.hintButton.replaceChildren(left <= 1 ? 'Indice : il faut 2 ♥' : 'Indice', el('span', { class: 'duo-hint-cost', text: left <= 1 ? '' : '−1 ♥' }));
  }

  // -----------------------------------------------
  // HINT
  // -----------------------------------------------

  /**
   * Costs a heart (and so a star, like a mistake): one right token is placed, the simplest one to
   * find, and its reason shows under the board with the cells it rests on lit up.
   */
  private useHint(): void {
    this.checkPending();
    if (this.over || LIVES - this.duo.mistakes <= 1) return;
    this.closeHint();
    const n = this.size;
    const grid = this.duo.solution.map((value, cell) => (this.filled(cell) ? value : EMPTY));
    let hint = findHint(n, grid, ['Eloise', this.pet]);
    // Deductions are sound, so this never fires; if it did, the token is still the right one.
    if (!hint || this.duo.solution[hint.cell] !== hint.value) hint = this.plainHint(grid);
    if (!hint) return;
    this.duo.mistakes++;
    this.duo.placed[hint.cell] = true;
    saveDuo(this.save);
    this.refreshLives(true);
    this.paintCell(hint.cell);
    this.cells[hint.cell].classList.add('just-placed');
    playChime();
    if (this.duo.placed.every((placed, c) => placed || this.duo.givens[c])) {
      this.win();
      return;
    }
    this.showHint(hint);
    this.linesDoneBy(hint.cell).forEach((line, index) => this.later(600 + index * 120, () => this.glow(line, index)));
  }

  /** Last resort: an empty cell, with no reason to give. */
  private plainHint(grid: number[]): DuoHint | null {
    const cell = grid.findIndex((value) => value === EMPTY);
    if (cell < 0) return null;
    const value = this.duo.solution[cell];
    return { cell, value, technique: 0, line: Math.floor(cell / this.size), marks: [], text: `Celle-là, je te la donne : c’est ${value === 0 ? 'Eloise' : this.pet}.` };
  }

  private showHint(hint: DuoHint): void {
    const lineCellsOf = lineCells(this.size)[hint.line];
    for (const cell of lineCellsOf) this.cells[cell].classList.add('is-hint-line');
    for (const cell of hint.marks) this.cells[cell].classList.add('is-hint-mark');
    this.cells[hint.cell].classList.add('is-hint-cell');
    this.hintCells = [...new Set([...lineCellsOf, ...hint.marks, hint.cell])];
    const done = el('button', { class: 'button', type: 'button' }, 'Compris !');
    done.addEventListener('click', () => this.closeHint());
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'duo-hint-panel', role: 'status' },
        el('p', { class: 'duo-hint-title' }, token(hint.value), el('span', { text: 'Pourquoi ici ?' })),
        el('p', { class: 'duo-hint-text', text: hint.text }),
        done,
      ),
    );
  }

  /** The reason goes away (at the next touch on the board, or "Compris !"). */
  private closeHint(): void {
    if (this.hintCells.length === 0) return;
    for (const cell of this.hintCells) this.cells[cell].classList.remove('is-hint-line', 'is-hint-mark', 'is-hint-cell');
    this.hintCells = [];
    if (!this.over) this.controls.replaceChildren(...this.normalControls);
  }

  // -----------------------------------------------
  // ENDINGS
  // -----------------------------------------------

  /** The grid is saved back to its start at once: leaving the page does not dodge the restart. */
  private lose(): void {
    this.closeHint();
    this.over = true;
    this.pending = null;
    window.clearTimeout(this.pendingTimer);
    this.board.classList.add('is-lost');
    this.duo.placed.fill(false);
    this.duo.mistakes = 0;
    saveDuo(this.save);
    const again = el('button', { class: 'button', type: 'button' }, 'Recommencer la grille');
    again.addEventListener('click', () => this.actions.restartGrid());
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'duo-end-panel' },
        el('p', { class: 'duo-end', text: 'Oh non, trois erreurs !' }),
        el('p', { class: 'duo-end-hint', text: 'La grille recommence à zéro. Prends ton temps : tout se trouve par la logique.' }),
        el('div', { class: 'button-row' }, again, el('a', { class: 'button button-secondary', href: '#/duo' }, 'Menu')),
      ),
    );
  }

  private win(): void {
    this.closeHint();
    this.over = true;
    const stars = starsForMistakes(this.duo.mistakes);
    const difficulty = this.duo.difficulty;
    this.save.gridsDone++;
    this.save.bestStars[difficulty] = Math.max(this.save.bestStars[difficulty], stars);
    this.save.current = null;
    saveDuo(this.save);
    this.board.classList.add('is-solved');
    // A wave runs over the tokens, from the top left corner.
    this.cells.forEach((element, cell) => element.style.setProperty('--wave', `${(Math.floor(cell / this.size) + (cell % this.size)) * 40}ms`));
    this.confetti();
    playChime();
    this.later(350, playFanfare);
    const next = el('button', { class: 'button', type: 'button' }, 'Grille suivante');
    next.addEventListener('click', () =>
      this.actions.nextGrid(() => {
        next.disabled = true;
        next.textContent = 'Je prépare la grille…';
      }),
    );
    this.controls.replaceChildren(
      el(
        'div',
        { class: 'duo-end-panel' },
        el('p', { class: 'duo-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
        el('p', { class: 'duo-end', text: this.duo.mistakes === 0 ? `Bravo, Eloise et ${this.pet} sont bien rangés, sans une erreur !` : `Bravo, Eloise et ${this.pet} sont bien rangés !` }),
        levelReward(stars, difficulty, this.duo.challenge),
        el('div', { class: 'button-row' }, next, el('a', { class: 'button button-secondary', href: '#/duo' }, 'Menu')),
      ),
    );
  }

  /** Light paper confetti and little stars falling over the grid, then gone. */
  private confetti(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = el('div', { class: 'duo-confetti', 'aria-hidden': 'true' });
    for (let i = 0; i < 42; i++) {
      const star = i % 6 === 0;
      const piece = el('span', { class: star ? 'duo-confetti-star' : 'duo-confetti-paper', text: star ? '★' : '' });
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty('--color', CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 80}px`);
      piece.style.setProperty('--spin', `${(Math.random() - 0.5) * 720}deg`);
      piece.style.animationDelay = `${Math.random() * 600}ms`;
      piece.style.animationDuration = `${1800 + Math.random() * 1200}ms`;
      layer.append(piece);
    }
    this.screen.append(layer);
    this.later(3800, () => layer.remove());
  }
}
