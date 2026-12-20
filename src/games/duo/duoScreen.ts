import './duo.css';
import { el, topBar } from '../../dom';
import { DIFFICULTY_NAMES, difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { showLoading } from '../../loading';
import { newSeed } from '../../random';
import { DuoGame } from './duoGame';
import { DUO_GEN, DUO_TIERS, generateDuo } from './duoLogic';
import { duoIcon, petName } from './duoArt';
import { loadDuo, saveDuo, type DuoMode, type DuoSave } from './duoSave';
import type { NextGrid, NextRequest } from './duoWorker';

const PLAY_ROUTE = '#/duo/jouer';

/** `#/duo` shows the menu, `#/duo/jouer` the grid in progress. */
export function renderDuo(root: HTMLElement, params: string[]): () => void {
  const save = loadDuo();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new DuoGame(root, save, current, { nextGrid: () => startGrid(save), restartGrid: () => navigate(PLAY_ROUTE) });
    prepareNext(save);
    return () => game.dispose();
  }
  renderMenu(root, save);
  prepareNext(save);
  return () => {};
}

// -----------------------------------------------
// THE NEXT GRID, MADE IN ADVANCE
// -----------------------------------------------
// An Expert grid is the hardest of many tries: a worker makes the next grid while the player
// plays or looks at the menu. If it is not ready (or workers are not there), it is made at once.

let live: DuoSave | null = null;
let worker: Worker | null = null;
let preparingFor: number | null = null;
let whenReady: (() => void) | null = null;
const WAIT_MS = 15000;

function prepareNext(save: DuoSave): void {
  live = save;
  if (preparingFor !== null || save.next?.difficulty === save.difficulty) return;
  try {
    worker ??= new Worker(new URL('./duoWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    return;
  }
  worker.onmessage = (event: MessageEvent<NextGrid>) => {
    preparingFor = null;
    if (!live) return;
    live.next = { difficulty: event.data.difficulty, puzzle: event.data.puzzle, gen: DUO_GEN };
    saveDuo(live);
    const go = whenReady;
    whenReady = null;
    if (go) go();
    else prepareNext(live);
  };
  worker.onerror = () => {
    preparingFor = null;
    const go = whenReady;
    whenReady = null;
    go?.();
  };
  preparingFor = save.difficulty;
  const request: NextRequest = { difficulty: save.difficulty, seed: newSeed() };
  worker.postMessage(request);
}

/** Said in the loading popup while a grid is being made. */
const WAIT_TEXT = 'Je prépare une grille bien rusée…';

/** The grid made in advance, else (`patient`) the one the worker is making, said in the loading popup, else one made at once. */
function startGrid(save: DuoSave, patient = true): void {
  const difficulty = save.difficulty;
  if (patient && save.next?.difficulty !== difficulty && preparingFor === difficulty) {
    if (whenReady) return;
    const go = () => {
      if (!location.hash.startsWith('#/duo')) return;
      startGrid(live ?? save, false);
    };
    const timer = window.setTimeout(() => {
      whenReady = null;
      go();
    }, WAIT_MS);
    showLoading(WAIT_TEXT, {
      // In its menu frame: the tokens take their size from it.
      icon: el('span', { class: 'duo-menu-icon' }, duoIcon()),
      onCancel: () => {
        window.clearTimeout(timer);
        whenReady = null;
      },
    });
    whenReady = () => {
      window.clearTimeout(timer);
      go();
    };
    return;
  }
  // Made at once, a grid takes under a tenth of a second on PC: no popup.
  playGrid(save, difficulty);
}

/** A grid of `difficulty`: the one made in advance when it fits, else one made at once. */
function playGrid(save: DuoSave, difficulty: Difficulty, challenge?: string): void {
  const puzzle = save.next?.difficulty === difficulty ? save.next.puzzle : generateDuo(DUO_TIERS[difficulty], newSeed());
  // Another difficulty's grid stays ready: the challenge does not throw away the player's next grid.
  if (save.next?.difficulty === difficulty) save.next = null;
  save.current = {
    number: save.gridsDone + 1,
    difficulty,
    size: puzzle.size,
    solution: puzzle.solution,
    givens: puzzle.givens,
    placed: puzzle.givens.map(() => false),
    mistakes: 0,
    challenge,
  };
  saveDuo(save);
  navigate(PLAY_ROUTE);
}

/**
 * Today's challenge already started is taken back where it was. The challenge grid is a Moyen
 * one, quick to make: no waiting for the worker.
 */
export function startDuoChallenge(day: string): void {
  const save = loadDuo();
  // A grid the worker finishes meanwhile lands in this save, not in an older copy that would undo the challenge.
  live = save;
  if (save.current?.challenge === day) {
    navigate(PLAY_ROUTE);
    return;
  }
  if (save.current && !confirm('Le défi remplace ta grille en cours. On y va ?')) return;
  playGrid(save, CHALLENGE_DIFFICULTY, day);
}

function renderMenu(root: HTMLElement, save: DuoSave): void {
  const pet = petName();
  const menu = el('main', { class: 'duo-menu' });
  const current = save.current;
  if (current) {
    const left = current.placed.filter((placed, cell) => !placed && !current.givens[cell]).length;
    menu.append(
      menuCard('Reprendre ma grille', `Grille n°${current.number} · ${difficultyName(current.difficulty)} · encore ${left} case${left > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)),
    );
  }
  const size = DUO_TIERS[save.difficulty].size;
  const newCard = menuCard(`Grille n°${save.gridsDone + 1}`, `${difficultyName(save.difficulty)} · ${size} × ${size} cases`, () => {
    if (save.current && !confirm('Abandonner la grille en cours ?')) return;
    startGrid(save);
  });
  menu.append(
    el('p', { class: 'duo-welcome', text: `Range Eloise et ${pet} dans la grille : jamais trois pareils à la suite, et autant de chacun dans chaque ligne et chaque colonne.` }),
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveDuo(save);
      root.replaceChildren();
      renderMenu(root, save);
      prepareNext(save);
    }),
    newCard,
    modePicker(save),
    records(save),
  );
  root.append(el('div', { class: 'duo-screen' }, topBar('Duo'), menu));
}

/** How tokens are put, kept in the save: touching the cell (default) or picking a pencil first. */
function modePicker(save: DuoSave): HTMLElement {
  const choices: [DuoMode, string][] = [
    ['tap', 'Toucher la case'],
    ['pencil', 'Choisir un crayon'],
  ];
  const hint = el('p', { class: 'duo-mode-hint' });
  const buttons = choices.map(([mode, label]) => {
    const button = el('button', { class: 'difficulty-button', type: 'button' }, label);
    button.addEventListener('click', () => {
      save.mode = mode;
      saveDuo(save);
      refresh();
    });
    return button;
  });
  const refresh = () => {
    choices.forEach(([mode], index) => {
      buttons[index].classList.toggle('is-active', mode === save.mode);
      buttons[index].setAttribute('aria-pressed', String(mode === save.mode));
    });
    hint.textContent =
      save.mode === 'tap'
        ? `1 toucher : Eloise, 2 touchers : ${petName()}, 3 touchers : vide. La case se valide toute seule après 1,5 s, ou quand tu touches ailleurs.`
        : 'Choisis Eloise ou ' + petName() + ' en bas, puis touche une case : elle est vérifiée aussitôt.';
  };
  refresh();
  return el(
    'section',
    { class: 'difficulty duo-mode' },
    el('h2', { text: 'Comment poser les jetons' }),
    el('div', { class: 'difficulty-picker duo-mode-picker', role: 'group', 'aria-label': 'Comment poser les jetons' }, ...buttons),
    hint,
  );
}

/** Best stars per difficulty and the grids finished. */
function records(save: DuoSave): HTMLElement {
  const list = el('ul', { class: 'duo-records-list' });
  DIFFICULTY_NAMES.forEach((name, index) => {
    const best = save.bestStars[index as Difficulty];
    const size = DUO_TIERS[index].size;
    list.append(
      el(
        'li',
        { class: index === save.difficulty ? 'is-current' : '' },
        el('span', { class: 'duo-records-name', text: `${name} · ${size}×${size}` }),
        el('span', { class: `duo-records-stars${best === 0 ? ' is-none' : ''}`, text: best === 0 ? '—' : '★'.repeat(best) + '☆'.repeat(3 - best) }),
      ),
    );
  });
  const done = save.gridsDone;
  return el(
    'section',
    { class: 'duo-records' },
    el('h2', { text: 'Mes records' }),
    list,
    el('p', { class: 'duo-records-done', text: done === 0 ? 'Aucune grille finie pour l’instant.' : `${done} grille${done > 1 ? 's' : ''} finie${done > 1 ? 's' : ''}` }),
  );
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'duo-menu-icon', 'aria-hidden': 'true' }, duoIcon());
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
