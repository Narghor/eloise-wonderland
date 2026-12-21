import './ducks.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { showLoading, whileLoading } from '../../loading';
import { newSeed } from '../../random';
import { DuckGame } from './duckGame';
import { DUCK_GEN, DUCK_TIERS, generateDucks, type DuckLevel } from './duckLogic';
import { duckIcon } from './duckArt';
import { GONE } from './duckSlide';
import { loadDucks, placesAfter, saveDucks, type DuckSave } from './duckSave';
import type { NextMeadow, NextRequest } from './duckWorker';

const PLAY_ROUTE = '#/canetons/jouer';

/** `#/canetons` shows the menu, `#/canetons/jouer` the meadow in progress. */
export function renderDucks(root: HTMLElement, params: string[]): () => void {
  const save = loadDucks();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new DuckGame(root, save, current, { nextMeadow: () => startMeadow(save) });
    prepareNext(save);
    return () => game.dispose();
  }
  renderMenu(root, save);
  prepareNext(save);
  return () => {};
}

// -----------------------------------------------
// THE NEXT MEADOW, MADE IN ADVANCE
// -----------------------------------------------
// A tricky meadow is picked among many tries: a worker does it while the player plays or looks at
// the menu. If it is not ready (or workers are not there), the meadow is made at once.

let live: DuckSave | null = null;
let worker: Worker | null = null;
let preparingFor: number | null = null;
let whenReady: (() => void) | null = null;
let waitTimer = 0;
// An Expert meadow takes about 15 s on a computer (its search stops starting new tries after 25 s),
// more on a phone: better wait than make one at once.
const WAIT_MS = 90000;

function prepareNext(save: DuckSave): void {
  live = save;
  if (preparingFor !== null || save.next?.difficulty === save.difficulty) return;
  try {
    worker ??= new Worker(new URL('./duckWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    return;
  }
  worker.onmessage = (event: MessageEvent<NextMeadow>) => {
    preparingFor = null;
    if (!live) return;
    live.next = { difficulty: event.data.difficulty, level: event.data.level, gen: DUCK_GEN };
    saveDucks(live);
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

/** Said in the loading popup while a meadow is being made. */
const WAIT_TEXT = 'Je prépare un pré bien rusé…';

/** The meadow made in advance, else (`patient`) the one the worker is making, said in the loading popup, else one made at once. */
function startMeadow(save: DuckSave, patient = true): void {
  const difficulty = save.difficulty;
  if (patient && save.next?.difficulty !== difficulty && preparingFor === difficulty) {
    if (whenReady) return;
    const go = () => {
      if (!location.hash.startsWith('#/canetons')) return;
      startMeadow(live ?? save, false);
    };
    showLoading(WAIT_TEXT, {
      icon: duckIcon(),
      onCancel: () => {
        window.clearTimeout(waitTimer);
        whenReady = null;
      },
    });
    waitTimer = window.setTimeout(() => {
      whenReady = null;
      go();
    }, WAIT_MS);
    whenReady = () => {
      window.clearTimeout(waitTimer);
      go();
    };
    return;
  }
  const ready = save.next?.difficulty === difficulty ? save.next.level : null;
  save.next = null;
  if (ready) beginMeadow(save, difficulty, ready);
  else whileLoading(WAIT_TEXT, () => beginMeadow(save, difficulty, generateDucks(DUCK_TIERS[difficulty], newSeed())), duckIcon());
}

function beginMeadow(save: DuckSave, difficulty: Difficulty, level: DuckLevel, challenge?: string): void {
  save.current = { number: save.meadowsDone + 1, difficulty, level, taps: [], takeBacks: 0, challenge };
  saveDucks(save);
  navigate(PLAY_ROUTE);
}

// -----------------------------------------------
// THE DAILY CHALLENGE
// -----------------------------------------------
// Its meadow is the one made in advance if that is at the challenge difficulty. Otherwise a worker
// of its own makes one (a few seconds, in the loading popup), or the page does at once without workers.

let challengeWorker: Worker | null = null;

export function startDuckChallenge(day: string): void {
  // Already being made: one tap is enough.
  if (challengeWorker) return;
  const save = loadDucks();
  if (save.current && !confirm('Le défi remplace ton pré en cours. On y va ?')) return;
  // A meadow still awaited from the menu must not replace the challenge when it comes.
  window.clearTimeout(waitTimer);
  whenReady = null;
  // The background worker now saves into this save, not into one the menu left behind.
  live = save;
  if (save.next?.difficulty === CHALLENGE_DIFFICULTY) {
    const level = save.next.level;
    save.next = null;
    beginMeadow(save, CHALLENGE_DIFFICULTY, level, day);
    return;
  }
  let close = () => {};
  // Gone elsewhere meanwhile, or cancelled: nothing to start.
  const cancel = () => {
    window.removeEventListener('hashchange', cancel);
    challengeWorker?.terminate();
    challengeWorker = null;
    close();
  };
  const begin = (level: DuckLevel) => {
    cancel();
    beginMeadow(live ?? save, CHALLENGE_DIFFICULTY, level, day);
  };
  const atOnce = () => whileLoading(WAIT_TEXT, () => begin(generateDucks(DUCK_TIERS[CHALLENGE_DIFFICULTY], newSeed())), duckIcon());
  try {
    challengeWorker = new Worker(new URL('./duckWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    atOnce();
    return;
  }
  challengeWorker.onmessage = (event: MessageEvent<NextMeadow>) => begin(event.data.level);
  challengeWorker.onerror = atOnce;
  window.addEventListener('hashchange', cancel);
  close = showLoading(WAIT_TEXT, { icon: duckIcon(), onCancel: cancel });
  const request: NextRequest = { difficulty: CHALLENGE_DIFFICULTY, seed: newSeed() };
  challengeWorker.postMessage(request);
}

function renderMenu(root: HTMLElement, save: DuckSave): void {
  const menu = el('main', { class: 'ducks-menu' });
  if (save.current) {
    const left = placesAfter(save.current.level, save.current.taps)?.filter((place) => place !== GONE).length ?? 0;
    menu.append(menuCard('Reprendre mon pré', `Pré n°${save.current.number} · encore ${left} famille${left > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = DUCK_TIERS[save.difficulty];
  const best = save.bestStars[save.difficulty];
  const newMeadow = menuCard(`Pré n°${save.meadowsDone + 1}`, `${difficultyName(save.difficulty)} · ${tier.cols} × ${tier.rows} cases, files jusqu’à ${tier.maxLen} canards`, () => {
    if (save.current && !confirm('Abandonner le pré en cours ?')) return;
    startMeadow(save);
  });
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveDucks(save);
      root.replaceChildren();
      renderMenu(root, save);
      prepareNext(save);
    }),
    newMeadow,
    el('p', {
      class: 'ducks-menu-note',
      text:
        save.meadowsDone === 0
          ? 'Emmène toutes les familles de canards à la mare. Attention : une famille bloquée avance jusqu’au canard devant elle et s’arrête là !'
          : `${save.meadowsDone} pré${save.meadowsDone > 1 ? 's' : ''} vidé${save.meadowsDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  root.append(el('div', { class: 'ducks-screen' }, topBar('Canetons pressés'), menu));
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'ducks-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = duckIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
